from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import models, schemas, auth
from ..database import get_db
from ..nlp.scorer import extract_required_skills_from_jd

router = APIRouter(prefix="/api/jobs", tags=["Jobs"])


def _to_job_out(job: models.Job) -> schemas.JobOut:
    out = schemas.JobOut.model_validate(job)
    out.resume_count = len(job.resumes)
    return out


@router.post("", response_model=schemas.JobOut, status_code=201)
def create_job(
    payload: schemas.JobCreate,
    db: Session = Depends(get_db),
    current_user: models.HRUser = Depends(auth.get_current_user),
):
    # NLP pipeline: derive the required-skill set straight from the JD text.
    required_skills = extract_required_skills_from_jd(payload.description)

    job = models.Job(
        owner_id=current_user.id,
        title=payload.title,
        department=payload.department,
        location=payload.location,
        employment_type=payload.employment_type or "Full-time",
        min_experience=payload.min_experience or 0,
        description=payload.description,
        required_skills=required_skills,
    )
    db.add(job)
    db.commit()
    db.refresh(job)
    return _to_job_out(job)


@router.get("", response_model=list[schemas.JobOut])
def list_jobs(
    db: Session = Depends(get_db),
    current_user: models.HRUser = Depends(auth.get_current_user),
):
    jobs = (
        db.query(models.Job)
        .filter(models.Job.owner_id == current_user.id)
        .order_by(models.Job.created_at.desc())
        .all()
    )
    return [_to_job_out(j) for j in jobs]


def _get_owned_job(job_id: int, db: Session, current_user: models.HRUser) -> models.Job:
    job = db.query(models.Job).filter(models.Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found.")
    if job.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="You do not have access to this job.")
    return job


@router.get("/{job_id}", response_model=schemas.JobOut)
def get_job(
    job_id: int,
    db: Session = Depends(get_db),
    current_user: models.HRUser = Depends(auth.get_current_user),
):
    job = _get_owned_job(job_id, db, current_user)
    return _to_job_out(job)


@router.put("/{job_id}", response_model=schemas.JobOut)
def update_job(
    job_id: int,
    payload: schemas.JobUpdate,
    db: Session = Depends(get_db),
    current_user: models.HRUser = Depends(auth.get_current_user),
):
    job = _get_owned_job(job_id, db, current_user)
    data = payload.model_dump(exclude_unset=True)

    if "description" in data and data["description"]:
        job.required_skills = extract_required_skills_from_jd(data["description"])

    for field, value in data.items():
        setattr(job, field, value)

    db.commit()
    db.refresh(job)
    return _to_job_out(job)


@router.delete("/{job_id}", status_code=204)
def delete_job(
    job_id: int,
    db: Session = Depends(get_db),
    current_user: models.HRUser = Depends(auth.get_current_user),
):
    job = _get_owned_job(job_id, db, current_user)
    db.delete(job)
    db.commit()
    return None
