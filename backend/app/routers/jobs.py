from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.auth import get_optional_user, require_roles
from app.database import get_db
from app.models import Application, Candidate, Job, User
from app.schemas import ApplicationOut, JobOut
from app.utils import compute_skill_match, is_candidate_profile_complete

router = APIRouter(prefix="/jobs", tags=["Jobs"])


def enrich_job(
    job: Job,
    candidate: Optional[Candidate] = None,
    applied_job_ids: Optional[set] = None,
) -> JobOut:
    out = JobOut.model_validate(job)
    if candidate:
        out.match_percentage = compute_skill_match(candidate.skills, job.required_skills)
        out.has_applied = job.job_id in (applied_job_ids or set())
    return out


@router.get("", response_model=List[JobOut])
def list_jobs(
    q: Optional[str] = Query(None),
    location: Optional[str] = Query(None),
    role: Optional[str] = Query(None),
    experience: Optional[str] = Query(None),
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    query = db.query(Job).filter(Job.status == "Active")

    if q and q.strip():
        term = f"%{q.strip()}%"
        query = query.filter(
            or_(
                Job.title.ilike(term),
                Job.company.ilike(term),
                Job.description.ilike(term),
                Job.required_skills.ilike(term),
                Job.role_category.ilike(term),
            )
        )
    if location and location.strip():
        query = query.filter(Job.location.ilike(f"%{location.strip()}%"))
    if role and role.strip():
        query = query.filter(Job.role_category.ilike(f"%{role.strip()}%"))
    if experience and experience.strip():
        query = query.filter(Job.experience.ilike(f"%{experience.strip()}%"))

    jobs = query.order_by(Job.created_at.desc()).all()

    candidate = None
    applied_job_ids = set()
    if current_user and current_user.role == "candidate":
        candidate = db.query(Candidate).filter(Candidate.user_id == current_user.user_id).first()
        if candidate:
            applied_job_ids = {
                row[0]
                for row in db.query(Application.job_id)
                .filter(Application.candidate_id == candidate.candidate_id)
                .all()
            }

    enriched = [enrich_job(j, candidate, applied_job_ids) for j in jobs]
    if candidate:
        enriched.sort(
            key=lambda item: (item.match_percentage if item.match_percentage is not None else -1),
            reverse=True,
        )
    return enriched


@router.get("/{job_id}", response_model=JobOut)
def get_job(
    job_id: int,
    current_user: Optional[User] = Depends(get_optional_user),
    db: Session = Depends(get_db),
):
    job = db.query(Job).filter(Job.job_id == job_id).first()
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")

    candidate = None
    applied_job_ids = set()
    if current_user and current_user.role == "candidate":
        candidate = db.query(Candidate).filter(Candidate.user_id == current_user.user_id).first()
        if candidate:
            exists = (
                db.query(Application)
                .filter(Application.job_id == job_id, Application.candidate_id == candidate.candidate_id)
                .first()
            )
            if exists:
                applied_job_ids.add(job_id)

    return enrich_job(job, candidate, applied_job_ids)


@router.post("/{job_id}/apply", response_model=ApplicationOut, status_code=status.HTTP_201_CREATED)
def apply_to_job(
    job_id: int,
    current_user: User = Depends(require_roles("candidate")),
    db: Session = Depends(get_db),
):
    job = db.query(Job).filter(Job.job_id == job_id).first()
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")
    if job.status != "Active":
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="This job is no longer accepting applications")

    candidate = db.query(Candidate).filter(Candidate.user_id == current_user.user_id).first()
    if not is_candidate_profile_complete(candidate):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please complete your candidate profile (phone, location, education, skills, experience) before applying",
        )

    existing = (
        db.query(Application)
        .filter(Application.job_id == job_id, Application.candidate_id == candidate.candidate_id)
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You have already applied to this job",
        )

    application = Application(
        job_id=job_id,
        candidate_id=candidate.candidate_id,
        status="Applied",
    )
    db.add(application)
    db.commit()
    db.refresh(application)

    return ApplicationOut(
        application_id=application.application_id,
        job_id=application.job_id,
        candidate_id=application.candidate_id,
        status=application.status,
        applied_at=application.applied_at,
        created_at=application.created_at,
        job=JobOut.model_validate(job),
    )
