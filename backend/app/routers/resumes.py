import csv
import io
import os

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from .. import models, schemas, auth
from ..database import get_db
from ..config import settings
from ..utils.file_utils import validate_and_save
from ..nlp.extractor import analyze_resume
from ..nlp.scorer import compute_final_score, derive_status
from .jobs import _get_owned_job

router = APIRouter(prefix="/api", tags=["Resumes & Screening"])


def _screen_one_resume(job: models.Job, resume: models.Resume, db: Session):
    """Run the full NLP + scoring pipeline for one resume against its job
    and persist a ScreeningResult row."""
    result = compute_final_score(
        jd_text=job.description,
        required_skills=job.required_skills,
        resume_text=resume.raw_text,
        resume_skills=resume.extracted_skills,
        min_experience=job.min_experience,
        candidate_years=resume.years_experience,
        education_level=resume.education_level,
    )
    status_label = derive_status(
        result["final_score"], settings.SHORTLIST_THRESHOLD, settings.REVIEW_THRESHOLD
    )

    screening = models.ScreeningResult(
        resume_id=resume.id,
        final_score=result["final_score"],
        semantic_score=result["semantic_score"],
        skill_match_score=result["skill_match_score"],
        experience_score=result["experience_score"],
        education_score=result["education_score"],
        matched_skills=result["matched_skills"],
        missing_skills=result["missing_skills"],
        status=status_label,
    )
    db.add(screening)
    return screening


@router.post("/jobs/{job_id}/resumes", response_model=list[schemas.ResumeOut], status_code=201)
async def upload_resumes(
    job_id: int,
    files: list[UploadFile] = File(...),
    db: Session = Depends(get_db),
    current_user: models.HRUser = Depends(auth.get_current_user),
):
    """Bulk resume upload. Each file is parsed, NLP-analysed, scored against
    the job description, and automatically screened into a status bucket."""
    job = _get_owned_job(job_id, db, current_user)

    if not files:
        raise HTTPException(status_code=400, detail="No files were provided.")

    created = []
    errors = []

    for file in files:
        try:
            contents = await file.read()
            stored_path = validate_and_save(file, contents)

            analysis = analyze_resume(stored_path)

            resume = models.Resume(
                job_id=job.id,
                candidate_name=analysis["candidate_name"],
                candidate_email=analysis["candidate_email"],
                candidate_phone=analysis["candidate_phone"],
                original_filename=file.filename,
                stored_path=stored_path,
                raw_text=analysis["raw_text"],
                years_experience=analysis["years_experience"],
                education_level=analysis["education_level"],
                extracted_skills=analysis["extracted_skills"],
            )
            db.add(resume)
            db.flush()  # assign resume.id without committing yet

            _screen_one_resume(job, resume, db)
            db.commit()
            db.refresh(resume)
            created.append(resume)
        except HTTPException as e:
            errors.append({"filename": file.filename, "error": e.detail})
        except Exception as e:  # pragma: no cover
            db.rollback()
            errors.append({"filename": file.filename, "error": str(e)})

    if not created and errors:
        raise HTTPException(status_code=400, detail={"message": "All uploads failed.", "errors": errors})

    return created


@router.get("/jobs/{job_id}/resumes", response_model=list[schemas.ResumeOut])
def list_ranked_resumes(
    job_id: int,
    status_filter: str | None = Query(default=None, alias="status"),
    min_score: float | None = Query(default=None),
    search: str | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user: models.HRUser = Depends(auth.get_current_user),
):
    """Return resumes for a job, ranked by final_score descending -
    this is the core automated ranking system output."""
    job = _get_owned_job(job_id, db, current_user)

    query = db.query(models.Resume).filter(models.Resume.job_id == job.id)
    resumes = query.all()

    def matches(r: models.Resume) -> bool:
        if status_filter and (not r.screening or r.screening.status.value != status_filter):
            return False
        if min_score is not None and (not r.screening or r.screening.final_score < min_score):
            return False
        if search:
            haystack = f"{r.candidate_name or ''} {r.candidate_email or ''}".lower()
            if search.lower() not in haystack:
                return False
        return True

    filtered = [r for r in resumes if matches(r)]
    filtered.sort(key=lambda r: (r.screening.final_score if r.screening else 0), reverse=True)
    return filtered


@router.get("/resumes/{resume_id}", response_model=schemas.ResumeOut)
def get_resume(
    resume_id: int,
    db: Session = Depends(get_db),
    current_user: models.HRUser = Depends(auth.get_current_user),
):
    resume = db.query(models.Resume).filter(models.Resume.id == resume_id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found.")
    _get_owned_job(resume.job_id, db, current_user)
    return resume


@router.delete("/resumes/{resume_id}", status_code=204)
def delete_resume(
    resume_id: int,
    db: Session = Depends(get_db),
    current_user: models.HRUser = Depends(auth.get_current_user),
):
    resume = db.query(models.Resume).filter(models.Resume.id == resume_id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found.")
    _get_owned_job(resume.job_id, db, current_user)

    if resume.stored_path and os.path.exists(resume.stored_path):
        try:
            os.remove(resume.stored_path)
        except OSError:
            pass

    db.delete(resume)
    db.commit()
    return None


@router.get("/jobs/{job_id}/resumes/export")
def export_ranked_csv(
    job_id: int,
    status_filter: str | None = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
    current_user: models.HRUser = Depends(auth.get_current_user),
):
    """Export the ranked candidate list for a job as a downloadable CSV."""
    job = _get_owned_job(job_id, db, current_user)
    resumes = db.query(models.Resume).filter(models.Resume.job_id == job.id).all()
    resumes.sort(key=lambda r: (r.screening.final_score if r.screening else 0), reverse=True)

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "Rank", "Candidate Name", "Email", "Phone", "Final Score",
        "Semantic Score", "Skill Match %", "Experience Score", "Education Score",
        "Years Experience", "Education Level", "Status", "Matched Skills",
        "Missing Skills", "Resume File",
    ])
    rank = 0
    for r in resumes:
        if status_filter and (not r.screening or r.screening.status.value != status_filter):
            continue
        rank += 1
        s = r.screening
        writer.writerow([
            rank, r.candidate_name or "N/A", r.candidate_email or "N/A",
            r.candidate_phone or "N/A",
            s.final_score if s else 0, s.semantic_score if s else 0,
            s.skill_match_score if s else 0, s.experience_score if s else 0,
            s.education_score if s else 0, r.years_experience,
            r.education_level or "N/A", s.status.value if s else "N/A",
            "; ".join(s.matched_skills) if s else "",
            "; ".join(s.missing_skills) if s else "",
            r.original_filename,
        ])

    output.seek(0)
    filename = f"ranked_candidates_job_{job.id}.csv"
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )
