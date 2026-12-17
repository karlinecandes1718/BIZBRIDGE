import base64
from datetime import datetime, timedelta, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from fastapi.responses import HTMLResponse
from sqlalchemy import func, or_
from sqlalchemy.orm import Session, joinedload

from app.auth import require_roles
from app.database import get_db
from app.models import Application, Candidate, Job, Merchant, Notification, Receipt, Transaction, User
from app.routers.helpers import to_job_out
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
from app.ws import ws_manager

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
        job=to_job_out(app.job) if app.job else None,
        candidate_name=cand_user.full_name if cand_user else None,
        candidate_email=cand_user.email if cand_user else None,
        candidate_phone=cand.phone if cand else None,
        candidate_location=cand.location if cand else None,
        candidate_education=cand.education if cand else None,
        candidate_skills=cand.skills if cand else None,
        candidate_experience_level=cand.experience_level if cand else None,
        candidate_looking_for=cand.looking_for if cand else None,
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
        utr_number=tx.utr_number,
        payer_name=tx.payer_name,
        payer_upi_id=tx.payer_upi_id,
        payment_method=tx.payment_method,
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
        if (
            tx.created_at.replace(tzinfo=timezone.utc)
            if tx.created_at.tzinfo is None
            else tx.created_at.astimezone(timezone.utc)
        ).date()
        == today_date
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

    seven_day_totals: List[DailyTotalOut] = []
    for offset in range(6, -1, -1):
        d = today_date - timedelta(days=offset)
        day_tx = [
            tx
            for tx in successful_tx
            if (
                tx.created_at.replace(tzinfo=timezone.utc)
                if tx.created_at.tzinfo is None
                else tx.created_at.astimezone(timezone.utc)
            ).date()
            == d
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
        upi_id=merchant.upi_id,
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
        recent_transactions=[to_transaction_out(tx, merchant) for tx in all_tx[:8]],
        recent_applications=[to_application_out(app) for app in recent_apps],
        seven_day_totals=seven_day_totals,
    )


@router.get("/transactions", response_model=List[TransactionOut])
def get_merchant_transactions(
    q: Optional[str] = Query(None),
    status_filter: Optional[str] = Query(None, alias="status"),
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
    if status_filter and status_filter.strip().lower() != "all":
        query = query.filter(Transaction.status == status_filter.strip())
    if q and q.strip():
        term = f"%{q.strip()}%"
        query = query.filter(
            or_(
                Transaction.payment_reference.ilike(term),
                Transaction.utr_number.ilike(term),
                Transaction.payer_name.ilike(term),
                Transaction.payer_upi_id.ilike(term),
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


@router.get("/qr/poster", response_class=HTMLResponse)
def get_merchant_qr_poster(
    current_user: User = Depends(require_roles("merchant")),
    db: Session = Depends(get_db),
):
    merchant = get_merchant_or_404(current_user, db)
    png_b64 = base64.b64encode(generate_qr_png(merchant.payment_code)).decode("ascii")
    html = f"""<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>{merchant.business_name} - Scan to Pay</title>
  <style>
    body {{ font-family: system-ui, -apple-system, sans-serif; background: #f8fafc; display: flex; justify-content: center; padding: 32px; }}
    .poster {{ background: white; border: 3px solid #0f172a; border-radius: 24px; max-width: 420px; width: 100%; overflow: hidden; text-align: center; box-shadow: 0 20px 40px rgba(15,23,42,0.12); }}
    .head {{ background: linear-gradient(135deg, #0d9488, #4f46e5); color: white; padding: 24px; }}
    .head h1 {{ margin: 6px 0 4px; font-size: 26px; }}
    .head p {{ margin: 0; font-size: 13px; opacity: 0.9; }}
    .body {{ padding: 28px; }}
    .qr {{ border: 2px solid #e2e8f0; border-radius: 16px; padding: 12px; display: inline-block; }}
    .code {{ margin-top: 16px; font-family: monospace; font-size: 24px; font-weight: 800; background: #f1f5f9; padding: 8px 18px; border-radius: 12px; display: inline-block; }}
    .upi {{ margin-top: 8px; font-size: 13px; color: #475569; }}
    .btn {{ margin-top: 20px; padding: 10px 20px; background: #0f172a; color: white; border: none; border-radius: 10px; font-weight: 600; cursor: pointer; }}
    @media print {{ .btn {{ display: none; }} body {{ background: white; padding: 0; }} }}
  </style>
</head>
<body>
  <div class="poster">
    <div class="head">
      <div style="font-size:11px;letter-spacing:2px;font-weight:700;text-transform:uppercase;">BizBridge Pay</div>
      <h1>{merchant.business_name}</h1>
      <p>{merchant.category} &bull; {merchant.address}</p>
    </div>
    <div class="body">
      <div style="font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:#334155;margin-bottom:14px;">Scan to Pay</div>
      <div class="qr"><img src="data:image/png;base64,{png_b64}" width="220" height="220" alt="QR Code" /></div>
      <div><span class="code">{merchant.payment_code}</span></div>
      <div class="upi">UPI ID: <strong>{merchant.upi_id}</strong></div>
      <button class="btn" onclick="window.print()">Print Poster</button>
    </div>
  </div>
</body>
</html>"""
    return HTMLResponse(content=html)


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
    return [to_job_out(j, application_count=app_counts.get(j.job_id, 0)) for j in jobs]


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
        job_type=payload.job_type.value,
        salary_min=payload.salary_min,
        salary_max=payload.salary_max,
        salary_period=payload.salary_period.value,
        duration_months=payload.duration_months if payload.job_type.value == "Internship" else None,
        fresher_friendly=payload.fresher_friendly,
        experience=payload.experience.strip(),
        required_skills=payload.required_skills.strip(),
        status="Active",
    )
    db.add(job)
    db.commit()
    db.refresh(job)
    return to_job_out(job, application_count=0)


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
        if val is None:
            continue
        if hasattr(val, "value"):
            val = val.value
        setattr(job, field, val.strip() if isinstance(val, str) else val)

    if job.salary_max < job.salary_min:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="salary_max must be >= salary_min")
    if job.job_type == "Internship" and not job.duration_months:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Internship requires duration_months")
    if job.job_type != "Internship":
        job.duration_months = None

    db.commit()
    db.refresh(job)
    cnt = db.query(func.count(Application.application_id)).filter(Application.job_id == job.job_id).scalar() or 0
    return to_job_out(job, application_count=cnt)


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
    cnt = db.query(func.count(Application.application_id)).filter(Application.job_id == job.job_id).scalar() or 0
    return to_job_out(job, application_count=cnt)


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
async def update_application_status(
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

    notif_msg = f"Your application for {app.job.title} at {app.job.company} is now '{app.status}'."
    notif = None
    if app.candidate:
        notif = Notification(
            user_id=app.candidate.user_id,
            type="application_status",
            message=notif_msg,
            is_read=False,
        )
        db.add(notif)

    db.commit()
    db.refresh(app)
    if notif:
        db.refresh(notif)
        await ws_manager.send_to_user(
            app.candidate.user_id,
            {
                "type": "application_status",
                "notification_id": notif.notification_id,
                "application_id": app.application_id,
                "job_title": app.job.title,
                "company": app.job.company,
                "status": app.status,
                "message": notif_msg,
                "time": notif.created_at.isoformat(),
            },
        )

    return to_application_out(app)
