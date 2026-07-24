from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from .. import models, schemas, auth
from ..database import get_db
from .jobs import _get_owned_job

router = APIRouter(prefix="/api", tags=["Resumes & Screening"])


@router.patch("/resumes/{resume_id}/status", response_model=schemas.ResumeOut)
def update_screening_status(
    resume_id: int,
    payload: schemas.StatusUpdate,
    db: Session = Depends(get_db),
    current_user: models.HRUser = Depends(auth.get_current_user),
):
    """Allow an HR reviewer to manually override the automated screening
    decision (e.g. promote a borderline candidate, or reject a false
    positive). The override is flagged so it's distinguishable from the
    automated result in the UI/audit trail."""
    resume = db.query(models.Resume).filter(models.Resume.id == resume_id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found.")
    _get_owned_job(resume.job_id, db, current_user)

    if not resume.screening:
        raise HTTPException(status_code=400, detail="This resume has not been screened yet.")

    resume.screening.status = payload.status
    resume.screening.hr_override = 1
    if payload.hr_notes is not None:
        resume.screening.hr_notes = payload.hr_notes

    db.commit()
    db.refresh(resume)
    return resume


@router.get("/dashboard/stats", response_model=schemas.DashboardStats)
def dashboard_stats(
    db: Session = Depends(get_db),
    current_user: models.HRUser = Depends(auth.get_current_user),
):
    jobs = db.query(models.Job).filter(models.Job.owner_id == current_user.id).all()
    job_ids = [j.id for j in jobs]

    resumes = (
        db.query(models.Resume).filter(models.Resume.job_id.in_(job_ids)).all()
        if job_ids else []
    )

    scores = [r.screening.final_score for r in resumes if r.screening]
    shortlisted = sum(1 for r in resumes if r.screening and r.screening.status.value == "Shortlisted")
    under_review = sum(1 for r in resumes if r.screening and r.screening.status.value == "Under Review")
    rejected = sum(1 for r in resumes if r.screening and r.screening.status.value == "Rejected")

    return schemas.DashboardStats(
        total_jobs=len(jobs),
        active_jobs=sum(1 for j in jobs if j.is_active == 1),
        total_resumes=len(resumes),
        shortlisted=shortlisted,
        under_review=under_review,
        rejected=rejected,
        avg_score=round(sum(scores) / len(scores), 2) if scores else 0.0,
    )
