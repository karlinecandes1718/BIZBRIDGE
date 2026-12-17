import re
from datetime import datetime, timezone
from decimal import Decimal
from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import Job, Merchant, Receipt, Transaction, User
from app.routers.helpers import to_job_out
from app.schemas import MerchantLookupOut, PaymentCreate, ReceiptOut
from app.utils import (
    generate_payment_reference,
    generate_receipt_number,
    generate_utr_number,
    luhn_valid,
    parse_payment_identifier,
)
from app.ws import ws_manager

router = APIRouter(tags=["Payments"])


def get_active_merchant_by_identifier(identifier: str, db: Session) -> Merchant:
    parsed = parse_payment_identifier(identifier)
    merchant = (
        db.query(Merchant)
        .join(User, Merchant.user_id == User.user_id)
        .filter(
            or_(
                func.upper(Merchant.payment_code) == parsed.upper(),
                func.lower(Merchant.upi_id) == parsed.lower(),
            )
        )
        .first()
    )
    if not merchant:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No merchant found for '{parsed}'",
        )
    if merchant.user and not merchant.user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="This merchant account is currently suspended")
    return merchant


def build_receipt_out(
    tx: Transaction,
    merchant: Merchant,
    db: Session,
    receipt: Receipt = None,
    failure_reason: str = None,
) -> ReceiptOut:
    active_jobs = (
        db.query(Job)
        .filter(Job.merchant_id == merchant.merchant_id, Job.status == "Active")
        .order_by(Job.created_at.desc())
        .all()
    )
    return ReceiptOut(
        receipt_id=receipt.receipt_id if receipt else None,
        transaction_id=tx.transaction_id,
        receipt_number=receipt.receipt_number if receipt else None,
        generated_at=receipt.generated_at if receipt else tx.created_at,
        amount=float(tx.amount),
        status=tx.status,
        failure_reason=failure_reason,
        payment_reference=tx.payment_reference,
        utr_number=tx.utr_number,
        payer_name=tx.payer_name,
        payer_upi_id=tx.payer_upi_id,
        payment_method=tx.payment_method,
        merchant=MerchantLookupOut(
            merchant_id=merchant.merchant_id,
            business_name=merchant.business_name,
            owner_name=merchant.owner_name,
            category=merchant.category,
            address=merchant.address,
            payment_code=merchant.payment_code,
            upi_id=merchant.upi_id,
            active_jobs_count=len(active_jobs),
        ),
        active_jobs=[to_job_out(j) for j in active_jobs],
    )


@router.get("/pay/demo-merchants", response_model=List[MerchantLookupOut])
def list_demo_merchants(db: Session = Depends(get_db)):
    merchants = (
        db.query(Merchant)
        .join(User, Merchant.user_id == User.user_id)
        .filter(User.is_active.is_(True))
        .order_by(Merchant.merchant_id.asc())
        .all()
    )
    results = []
    for m in merchants:
        cnt = db.query(func.count(Job.job_id)).filter(Job.merchant_id == m.merchant_id, Job.status == "Active").scalar() or 0
        results.append(
            MerchantLookupOut(
                merchant_id=m.merchant_id,
                business_name=m.business_name,
                owner_name=m.owner_name,
                category=m.category,
                address=m.address,
                payment_code=m.payment_code,
                upi_id=m.upi_id,
                active_jobs_count=cnt,
            )
        )
    return results


@router.get("/pay/lookup/{code}", response_model=MerchantLookupOut)
def lookup_merchant(code: str, db: Session = Depends(get_db)):
    merchant = get_active_merchant_by_identifier(code, db)
    active_jobs_count = (
        db.query(func.count(Job.job_id))
        .filter(Job.merchant_id == merchant.merchant_id, Job.status == "Active")
        .scalar()
        or 0
    )
    return MerchantLookupOut(
        merchant_id=merchant.merchant_id,
        business_name=merchant.business_name,
        owner_name=merchant.owner_name,
        category=merchant.category,
        address=merchant.address,
        payment_code=merchant.payment_code,
        upi_id=merchant.upi_id,
        active_jobs_count=active_jobs_count,
    )


@router.post("/pay/{code}", response_model=ReceiptOut, status_code=status.HTTP_201_CREATED)
async def process_payment(code: str, payload: PaymentCreate, db: Session = Depends(get_db)):
    merchant = get_active_merchant_by_identifier(code, db)

    idem_key = payload.idempotency_key.strip()
    existing = db.query(Transaction).filter(Transaction.idempotency_key == idem_key).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Duplicate payment submission blocked. This payment was already processed.",
        )

    card_digits = re.sub(r"\D", "", payload.card_number or "")
    if payload.payment_method.value == "Card":
        if not luhn_valid(card_digits):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Invalid card number. Please check the 16-digit card number.",
            )

    # Simulated failure rules: amount ending in .99 OR card 4000 0000 0000 0002
    amount_quantized = Decimal(str(payload.amount)).quantize(Decimal("0.01"))
    ends_in_99 = str(amount_quantized).endswith(".99")
    is_fail_card = payload.payment_method.value == "Card" and card_digits == "4000000000000002"
    should_fail = ends_in_99 or is_fail_card

    payer_name = (payload.payer_name or "Customer").strip() or "Customer"
    payer_upi = (payload.payer_upi_id or "").strip() or (
        f"{re.sub(r'[^a-z0-9]', '', payer_name.lower())[:12] or 'user'}@upi"
        if payload.payment_method.value == "UPI"
        else f"Card •••• {card_digits[-4:] if len(card_digits) >= 4 else '0000'}"
    )
    utr = generate_utr_number()

    tx = Transaction(
        merchant_id=merchant.merchant_id,
        amount=amount_quantized,
        status="Failed" if should_fail else "Successful",
        payment_reference=generate_payment_reference(),
        utr_number=utr,
        payer_name=payer_name,
        payer_upi_id=payer_upi,
        payment_method=payload.payment_method.value,
        idempotency_key=idem_key,
    )
    db.add(tx)
    try:
        db.flush()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Duplicate payment submission blocked. This payment was already processed.",
        )

    if should_fail:
        db.commit()
        db.refresh(tx)
        reason = (
            "Card declined by issuer (simulated failure for test card)."
            if is_fail_card
            else "UPI payment declined by bank (simulated failure for .99 amount)."
        )
        return build_receipt_out(tx, merchant, db, receipt=None, failure_reason=reason)

    receipt = Receipt(
        transaction_id=tx.transaction_id,
        receipt_number=generate_receipt_number(),
    )
    db.add(receipt)
    db.commit()
    db.refresh(tx)
    db.refresh(receipt)

    # Compute updated today's totals for merchant live counter
    today_date = datetime.now(timezone.utc).date()
    all_successful = (
        db.query(Transaction)
        .filter(Transaction.merchant_id == merchant.merchant_id, Transaction.status == "Successful")
        .all()
    )
    today_txs = [
        t
        for t in all_successful
        if (
            t.created_at.replace(tzinfo=timezone.utc)
            if t.created_at.tzinfo is None
            else t.created_at.astimezone(timezone.utc)
        ).date()
        == today_date
    ]
    today_total = round(sum(float(t.amount) for t in today_txs), 2)
    today_count = len(today_txs)

    await ws_manager.send_to_merchant(
        merchant.merchant_id,
        {
            "type": "payment_received",
            "transaction_id": tx.transaction_id,
            "amount": float(tx.amount),
            "payer_name": tx.payer_name,
            "payer_upi_id": tx.payer_upi_id,
            "payment_method": tx.payment_method,
            "utr": tx.utr_number,
            "receipt_number": receipt.receipt_number,
            "payment_reference": tx.payment_reference,
            "time": tx.created_at.isoformat(),
            "today_total": today_total,
            "today_count": today_count,
        },
    )

    return build_receipt_out(tx, merchant, db, receipt=receipt)


@router.get("/receipts/{receipt_number}", response_model=ReceiptOut)
def get_receipt(receipt_number: str, db: Session = Depends(get_db)):
    receipt = (
        db.query(Receipt)
        .options(joinedload(Receipt.transaction).joinedload(Transaction.merchant))
        .filter(func.upper(Receipt.receipt_number) == receipt_number.strip().upper())
        .first()
    )
    if not receipt or not receipt.transaction or not receipt.transaction.merchant:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Receipt not found")

    tx = receipt.transaction
    merchant = tx.merchant
    return build_receipt_out(tx, merchant, db, receipt=receipt)
