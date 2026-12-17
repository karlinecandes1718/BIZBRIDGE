import uuid
from typing import List

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy.orm import Session, joinedload

from app.auth import require_roles
from app.config import UPLOAD_DIR
from app.database import get_db
from app.models import Application, Candidate, User
from app.routers.helpers import to_job_out
from app.schemas import ApplicationOut, CandidateOut, CandidateProfileUpdate
from app.utils import is_candidate_profile_complete

router = APIRouter(prefix="/candidate", tags=["Candidate"])

MAX_RESUME_BYTES = 2 * 1024 * 1024


def get_or_404_candidate(user: User, db: Session) -> Candidate:
    candidate = db.query(Candidate).filter(Candidate.user_id == user.user_id).first()
    if not candidate:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Candidate profile not found")
    return candidate


def _candidate_out(c: Candidate) -> CandidateOut:
    return CandidateOut(
        candidate_id=c.candidate_id,
        user_id=c.user_id,
        phone=c.phone,
        location=c.location,
        education=c.education,
        skills=c.skills,
        experience_level=c.experience_level,
        looking_for=c.looking_for,
        resume_path=c.resume_path,
        is_profile_complete=is_candidate_profile_complete(c),
        created_at=c.created_at,
    )


@router.get("/profile", response_model=CandidateOut)
def get_profile(
    current_user: User = Depends(require_roles("candidate")),
    db: Session = Depends(get_db),
):
    candidate = get_or_404_candidate(current_user, db)
    return _candidate_out(candidate)


@router.put("/profile", response_model=CandidateOut)
def update_profile(
    payload: CandidateProfileUpdate,
    current_user: User = Depends(require_roles("candidate")),
    db: Session = Depends(get_db),
):
    candidate = get_or_404_candidate(current_user, db)
    if payload.full_name:
        current_user.full_name = payload.full_name.strip()
    candidate.phone = payload.phone.strip()
    candidate.location = payload.location.strip()
    candidate.education = payload.education.strip()
    candidate.skills = payload.skills.strip()
    candidate.experience_level = payload.experience_level.value
    candidate.looking_for = payload.looking_for.value
    db.commit()
    db.refresh(candidate)
    return _candidate_out(candidate)


@router.post("/resume", response_model=CandidateOut)
async def upload_resume(
    file: UploadFile = File(...),
    current_user: User = Depends(require_roles("candidate")),
    db: Session = Depends(get_db),
):
    candidate = get_or_404_candidate(current_user, db)
    if file.content_type not in ("application/pdf", "application/x-pdf") and not (
        file.filename and file.filename.lower().endswith(".pdf")
    ):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Only PDF files are allowed")

    contents = await file.read()
    if len(contents) > MAX_RESUME_BYTES:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Resume file must be 2 MB or smaller")

    filename = f"resume_{candidate.candidate_id}_{uuid.uuid4().hex[:8]}.pdf"
    dest = UPLOAD_DIR / filename
    dest.write_bytes(contents)
    candidate.resume_path = f"/uploads/{filename}"
    db.commit()
    db.refresh(candidate)
    return _candidate_out(candidate)


@router.get("/applications", response_model=List[ApplicationOut])
def get_my_applications(
    current_user: User = Depends(require_roles("candidate")),
    db: Session = Depends(get_db),
):
    candidate = get_or_404_candidate(current_user, db)
    apps = (
        db.query(Application)
        .options(joinedload(Application.job))
        .filter(Application.candidate_id == candidate.candidate_id)
        .order_by(Application.applied_at.desc())
        .all()
    )
    results = []
    for app in apps:
        results.append(
            ApplicationOut(
                application_id=app.application_id,
                job_id=app.job_id,
                candidate_id=app.candidate_id,
                status=app.status,
                applied_at=app.applied_at,
                created_at=app.created_at,
                job=to_job_out(app.job) if app.job else None,
            )
        )
    return results
