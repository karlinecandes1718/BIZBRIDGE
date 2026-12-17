from datetime import datetime, timedelta, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import func, or_
from sqlalchemy.orm import Session, joinedload

from app.auth import require_roles
from app.database import get_db
from app.models import Application, Candidate, Job, Merchant, Receipt, Transaction, User
from app.schemas import (
    ApplicationOut,
    ApplicationStatusUpdate,
    DailyTotalOut,
    JobCreate,
    JobOut,
    JobStatusUpdate,
    JobUpdate,
    MerchantDashboardOut,
    MerchantOut,
    TransactionOut,
)
from app.utils import generate_qr_png, generate_qr_text

router = APIRouter(prefix="/merchant", tags=["Merchant"])


def get_merchant_or_404(user: User, db: Session) -> Merchant:
    merchant = db.query(Merchant).filter(Merchant.user_id == user.user_id).first()
    if not merchant:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Merchant profile not found")
    return merchant


def to_application_out(app: Application) -> ApplicationOut:
    cand = app.candidate
    cand_user = cand.user if cand else None
    return ApplicationOut(
        application_id=app.application_id,
        job_id=app.job_id,
        candidate_id=app.candidate_id,
        status=app.status,
        applied_at=app.applied_at,
        created_at=app.created_at,
        job=JobOut.model_validate(app.job) if app.job else None,
        candidate_name=cand_user.full_name if cand_user else None,
        candidate_email=cand_user.email if cand_user else None,
        candidate_phone=cand.phone if cand else None,
        candidate_location=cand.location if cand else None,
        candidate_education=cand.education if cand else None,
        candidate_skills=cand.skills if cand else None,
        candidate_experience=cand.experience if cand else None,
        candidate_resume_path=cand.resume_path if cand else None,
    )


def to_transaction_out(tx: Transaction, merchant: Merchant) -> TransactionOut:
    return TransactionOut(
        transaction_id=tx.transaction_id,
        merchant_id=tx.merchant_id,
        business_name=merchant.business_name,
        payment_code=merchant.payment_code,
        amount=float(tx.amount),
        status=tx.status,
        payment_reference=tx.payment_reference,
        customer_ref=tx.customer_ref,
        receipt_number=tx.receipt.receipt_number if tx.receipt else None,
        created_at=tx.created_at,
    )


@router.get("/dashboard", response_model=MerchantDashboardOut)
def get_dashboard(
    current_user: User = Depends(require_roles("merchant")),
    db: Session = Depends(get_db),
):
    merchant = get_merchant_or_404(current_user, db)
    now_utc = datetime.now(timezone.utc)
    today_date = now_utc.date()

    all_tx = (
        db.query(Transaction)
        .options(joinedload(Transaction.receipt))
        .filter(Transaction.merchant_id == merchant.merchant_id)
        .order_by(Transaction.created_at.desc())
        .all()
    )

    successful_tx = [tx for tx in all_tx if tx.status == "Successful"]
    today_tx = [
        tx
        for tx in successful_tx
        if (tx.created_at.replace(tzinfo=timezone.utc) if tx.created_at.tzinfo is None else tx.created_at.astimezone(timezone.utc)).date() == today_date
    ]

    today_count = len(today_tx)
    today_total = round(sum(float(tx.amount) for tx in today_tx), 2)
    total_sum = round(sum(float(tx.amount) for tx in successful_tx), 2)

    active_jobs_count = (
        db.query(func.count(Job.job_id))
        .filter(Job.merchant_id == merchant.merchant_id, Job.status == "Active")
        .scalar()
        or 0
    )

    merchant_job_ids = [
        row[0] for row in db.query(Job.job_id).filter(Job.merchant_id == merchant.merchant_id).all()
    ]
    total_applications_count = 0
    recent_apps: List[Application] = []
    if merchant_job_ids:
        total_applications_count = (
            db.query(func.count(Application.application_id))
            .filter(Application.job_id.in_(merchant_job_ids))
            .scalar()
            or 0
        )
        recent_apps = (
            db.query(Application)
            .options(joinedload(Application.job), joinedload(Application.candidate).joinedload(Candidate.user))
            .filter(Application.job_id.in_(merchant_job_ids))
            .order_by(Application.applied_at.desc())
            .limit(5)
            .all()
        )

    # 7-day daily totals for bar chart
    seven_day_totals: List[DailyTotalOut] = []
    for offset in range(6, -1, -1):
        d = today_date - timedelta(days=offset)
        day_tx = [
            tx
            for tx in successful_tx
            if (tx.created_at.replace(tzinfo=timezone.utc) if tx.created_at.tzinfo is None else tx.created_at.astimezone(timezone.utc)).date() == d
        ]
        seven_day_totals.append(
            DailyTotalOut(
                date=d.isoformat(),
                label=d.strftime("%a %d"),
                total=round(sum(float(tx.amount) for tx in day_tx), 2),
                count=len(day_tx),
            )
        )

    merchant_out = MerchantOut(
        merchant_id=merchant.merchant_id,
        user_id=merchant.user_id,
        business_name=merchant.business_name,
        owner_name=merchant.owner_name,
        phone=merchant.phone,
        address=merchant.address,
        category=merchant.category,
        payment_code=merchant.payment_code,
        qr_text=generate_qr_text(merchant.payment_code),
        created_at=merchant.created_at,
    )

    return MerchantDashboardOut(
        merchant=merchant_out,
        today_payments_count=today_count,
        today_payments_total=today_total,
        total_payments_sum=total_sum,
        active_jobs_count=active_jobs_count,
        total_applications_count=total_applications_count,
        recent_transactions=[to_transaction_out(tx, merchant) for tx in all_tx[:5]],
        recent_applications=[to_application_out(app) for app in recent_apps],
        seven_day_totals=seven_day_totals,
    )


@router.get("/transactions", response_model=List[TransactionOut])
def get_merchant_transactions(
    q: Optional[str] = Query(None),
    current_user: User = Depends(require_roles("merchant")),
    db: Session = Depends(get_db),
):
    merchant = get_merchant_or_404(current_user, db)
    query = (
        db.query(Transaction)
        .options(joinedload(Transaction.receipt))
        .outerjoin(Receipt, Transaction.transaction_id == Receipt.transaction_id)
        .filter(Transaction.merchant_id == merchant.merchant_id)
    )
    if q and q.strip():
        term = f"%{q.strip()}%"
        query = query.filter(
            or_(
                Transaction.payment_reference.ilike(term),
                Transaction.customer_ref.ilike(term),
                Receipt.receipt_number.ilike(term),
            )
        )
    txs = query.order_by(Transaction.created_at.desc()).all()
    return [to_transaction_out(tx, merchant) for tx in txs]


@router.get("/qr")
def get_merchant_qr(
    current_user: User = Depends(require_roles("merchant")),
    db: Session = Depends(get_db),
):
    merchant = get_merchant_or_404(current_user, db)
    png_bytes = generate_qr_png(merchant.payment_code)
    return Response(
        content=png_bytes,
        media_type="image/png",
        headers={"Content-Disposition": f'inline; filename="bizbridge-{merchant.payment_code}.png"'},
    )


# ---- Merchant Job Management ----
@router.get("/jobs", response_model=List[JobOut])
def list_merchant_jobs(
    current_user: User = Depends(require_roles("merchant")),
    db: Session = Depends(get_db),
):
    merchant = get_merchant_or_404(current_user, db)
    jobs = (
        db.query(Job)
        .filter(Job.merchant_id == merchant.merchant_id)
        .order_by(Job.created_at.desc())
        .all()
    )
    app_counts = dict(
        db.query(Application.job_id, func.count(Application.application_id))
        .join(Job, Application.job_id == Job.job_id)
        .filter(Job.merchant_id == merchant.merchant_id)
        .group_by(Application.job_id)
        .all()
    )
    results = []
    for j in jobs:
        out = JobOut.model_validate(j)
        out.application_count = app_counts.get(j.job_id, 0)
        results.append(out)
    return results


@router.post("/jobs", response_model=JobOut, status_code=status.HTTP_201_CREATED)
def create_job(
    payload: JobCreate,
    current_user: User = Depends(require_roles("merchant")),
    db: Session = Depends(get_db),
):
    merchant = get_merchant_or_404(current_user, db)
    job = Job(
        merchant_id=merchant.merchant_id,
        title=payload.title.strip(),
        role_category=payload.role_category.strip(),
        description=payload.description.strip(),
        company=merchant.business_name,
        location=payload.location.strip(),
        salary=payload.salary.strip(),
        experience=payload.experience.strip(),
        required_skills=payload.required_skills.strip(),
        employment_type=payload.employment_type.strip(),
        status="Active",
    )
    db.add(job)
    db.commit()
    db.refresh(job)
    out = JobOut.model_validate(job)
    out.application_count = 0
    return out


@router.put("/jobs/{job_id}", response_model=JobOut)
def update_job(
    job_id: int,
    payload: JobUpdate,
    current_user: User = Depends(require_roles("merchant")),
    db: Session = Depends(get_db),
):
    merchant = get_merchant_or_404(current_user, db)
    job = db.query(Job).filter(Job.job_id == job_id).first()
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")
    if job.merchant_id != merchant.merchant_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You do not own this job posting")

    update_data = payload.model_dump(exclude_unset=True)
    for field, val in update_data.items():
        if val is not None:
            setattr(job, field, val.strip() if isinstance(val, str) else val)

    db.commit()
    db.refresh(job)
    out = JobOut.model_validate(job)
    out.application_count = db.query(func.count(Application.application_id)).filter(Application.job_id == job.job_id).scalar() or 0
    return out


@router.patch("/jobs/{job_id}/status", response_model=JobOut)
def update_job_status(
    job_id: int,
    payload: JobStatusUpdate,
    current_user: User = Depends(require_roles("merchant")),
    db: Session = Depends(get_db),
):
    merchant = get_merchant_or_404(current_user, db)
    job = db.query(Job).filter(Job.job_id == job_id).first()
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")
    if job.merchant_id != merchant.merchant_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You do not own this job posting")

    job.status = payload.status.value
    db.commit()
    db.refresh(job)
    out = JobOut.model_validate(job)
    out.application_count = db.query(func.count(Application.application_id)).filter(Application.job_id == job.job_id).scalar() or 0
    return out


@router.delete("/jobs/{job_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_job(
    job_id: int,
    current_user: User = Depends(require_roles("merchant")),
    db: Session = Depends(get_db),
):
    merchant = get_merchant_or_404(current_user, db)
    job = db.query(Job).filter(Job.job_id == job_id).first()
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found")
    if job.merchant_id != merchant.merchant_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You do not own this job posting")

    db.delete(job)
    db.commit()


# ---- Merchant Application Management ----
@router.get("/applications", response_model=List[ApplicationOut])
def list_merchant_applications(
    current_user: User = Depends(require_roles("merchant")),
    db: Session = Depends(get_db),
):
    merchant = get_merchant_or_404(current_user, db)
    apps = (
        db.query(Application)
        .join(Job, Application.job_id == Job.job_id)
        .options(
            joinedload(Application.job),
            joinedload(Application.candidate).joinedload(Candidate.user),
        )
        .filter(Job.merchant_id == merchant.merchant_id)
        .order_by(Application.applied_at.desc())
        .all()
    )
    return [to_application_out(app) for app in apps]


@router.patch("/applications/{application_id}/status", response_model=ApplicationOut)
def update_application_status(
    application_id: int,
    payload: ApplicationStatusUpdate,
    current_user: User = Depends(require_roles("merchant")),
    db: Session = Depends(get_db),
):
    merchant = get_merchant_or_404(current_user, db)
    app = (
        db.query(Application)
        .options(
            joinedload(Application.job),
            joinedload(Application.candidate).joinedload(Candidate.user),
        )
        .filter(Application.application_id == application_id)
        .first()
    )
    if not app:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")
    if not app.job or app.job.merchant_id != merchant.merchant_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You do not own the job for this application")

    app.status = payload.status.value
    db.commit()
    db.refresh(app)
    return to_application_out(app)
