from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session, joinedload

from app.auth import require_roles
from app.database import get_db
from app.models import Application, Candidate, Job, Merchant, Transaction, User
from app.routers.helpers import to_job_out
from app.schemas import (
    AdminStatsOut,
    AdminUserOut,
    ApplicationOut,
    JobOut,
    TransactionOut,
    UserActiveUpdate,
)

router = APIRouter(prefix="/admin", tags=["Admin"])


@router.get("/stats", response_model=AdminStatsOut)
def get_admin_stats(
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    total_users = db.query(func.count(User.user_id)).scalar() or 0
    total_merchants = db.query(func.count(Merchant.merchant_id)).scalar() or 0
    total_candidates = db.query(func.count(Candidate.candidate_id)).scalar() or 0
    active_jobs = db.query(func.count(Job.job_id)).filter(Job.status == "Active").scalar() or 0
    total_jobs = db.query(func.count(Job.job_id)).scalar() or 0
    total_applications = db.query(func.count(Application.application_id)).scalar() or 0
    total_transactions = db.query(func.count(Transaction.transaction_id)).scalar() or 0
    total_volume = (
        db.query(func.coalesce(func.sum(Transaction.amount), 0))
        .filter(Transaction.status == "Successful")
        .scalar()
        or 0
    )
    return AdminStatsOut(
        total_users=total_users,
        total_merchants=total_merchants,
        total_candidates=total_candidates,
        active_jobs=active_jobs,
        total_jobs=total_jobs,
        total_applications=total_applications,
        total_transactions=total_transactions,
        total_payment_volume=round(float(total_volume), 2),
    )


@router.get("/users", response_model=List[AdminUserOut])
def list_users(
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    users = db.query(User).options(joinedload(User.merchant)).order_by(User.created_at.desc()).all()
    return [
        AdminUserOut(
            user_id=u.user_id,
            full_name=u.full_name,
            email=u.email,
            role=u.role,
            is_active=u.is_active,
            created_at=u.created_at,
            business_name=u.merchant.business_name if u.merchant else None,
            payment_code=u.merchant.payment_code if u.merchant else None,
        )
        for u in users
    ]


@router.patch("/users/{user_id}/active", response_model=AdminUserOut)
def set_user_active(
    user_id: int,
    payload: UserActiveUpdate,
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    user = db.query(User).options(joinedload(User.merchant)).filter(User.user_id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    if user.user_id == current_user.user_id and not payload.is_active:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="You cannot suspend your own admin account")

    user.is_active = payload.is_active
    db.commit()
    db.refresh(user)
    return AdminUserOut(
        user_id=user.user_id,
        full_name=user.full_name,
        email=user.email,
        role=user.role,
        is_active=user.is_active,
        created_at=user.created_at,
        business_name=user.merchant.business_name if user.merchant else None,
        payment_code=user.merchant.payment_code if user.merchant else None,
    )


@router.get("/jobs", response_model=List[JobOut])
def list_all_jobs(
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    jobs = db.query(Job).order_by(Job.created_at.desc()).all()
    counts = dict(
        db.query(Application.job_id, func.count(Application.application_id))
        .group_by(Application.job_id)
        .all()
    )
    return [to_job_out(j, application_count=counts.get(j.job_id, 0)) for j in jobs]


@router.delete("/jobs/{job_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_job(
    job_id: int,
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    job = db.query(Job).filter(Job.job_id == job_id).first()
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")
    db.delete(job)
    db.commit()


@router.get("/applications", response_model=List[ApplicationOut])
def list_all_applications(
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    apps = (
        db.query(Application)
        .options(
            joinedload(Application.job),
            joinedload(Application.candidate).joinedload(Candidate.user),
        )
        .order_by(Application.applied_at.desc())
        .all()
    )
    return [
        ApplicationOut(
            application_id=a.application_id,
            job_id=a.job_id,
            candidate_id=a.candidate_id,
            status=a.status,
            applied_at=a.applied_at,
            created_at=a.created_at,
            job=to_job_out(a.job) if a.job else None,
            candidate_name=a.candidate.user.full_name if a.candidate and a.candidate.user else None,
            candidate_email=a.candidate.user.email if a.candidate and a.candidate.user else None,
            candidate_phone=a.candidate.phone if a.candidate else None,
            candidate_location=a.candidate.location if a.candidate else None,
            candidate_education=a.candidate.education if a.candidate else None,
            candidate_skills=a.candidate.skills if a.candidate else None,
            candidate_experience_level=a.candidate.experience_level if a.candidate else None,
        )
        for a in apps
    ]


@router.get("/transactions", response_model=List[TransactionOut])
def list_all_transactions(
    current_user: User = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    txs = (
        db.query(Transaction)
        .options(joinedload(Transaction.merchant), joinedload(Transaction.receipt))
        .order_by(Transaction.created_at.desc())
        .all()
    )
    return [
        TransactionOut(
            transaction_id=tx.transaction_id,
            merchant_id=tx.merchant_id,
            business_name=tx.merchant.business_name if tx.merchant else None,
            payment_code=tx.merchant.payment_code if tx.merchant else None,
            amount=float(tx.amount),
            status=tx.status,
            payment_reference=tx.payment_reference,
            utr_number=tx.utr_number,
            payer_name=tx.payer_name,
            payer_upi_id=tx.payer_upi_id,
            payment_method=tx.payment_method,
            receipt_number=tx.receipt.receipt_number if tx.receipt else None,
            created_at=tx.created_at,
        )
        for tx in txs
    ]
