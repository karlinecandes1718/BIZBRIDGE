from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import Job, Merchant, Receipt, Transaction, User
from app.schemas import JobOut, MerchantLookupOut, PaymentCreate, ReceiptOut
from app.utils import generate_payment_reference, generate_receipt_number, parse_payment_code

router = APIRouter(tags=["Payments"])


def get_active_merchant_by_code(code: str, db: Session) -> Merchant:
    parsed = parse_payment_code(code)
    merchant = (
        db.query(Merchant)
        .join(User, Merchant.user_id == User.user_id)
        .filter(func.upper(Merchant.payment_code) == parsed)
        .first()
    )
    if not merchant:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"No merchant found for code '{parsed}'")
    if merchant.user and not merchant.user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="This merchant account is currently suspended")
    return merchant


def build_receipt_out(receipt: Receipt, tx: Transaction, merchant: Merchant, db: Session) -> ReceiptOut:
    active_jobs = (
        db.query(Job)
        .filter(Job.merchant_id == merchant.merchant_id, Job.status == "Active")
        .order_by(Job.created_at.desc())
        .all()
    )
    return ReceiptOut(
        receipt_id=receipt.receipt_id,
        transaction_id=tx.transaction_id,
        receipt_number=receipt.receipt_number,
        generated_at=receipt.generated_at,
        amount=float(tx.amount),
        status=tx.status,
        payment_reference=tx.payment_reference,
        customer_ref=tx.customer_ref,
        merchant=MerchantLookupOut(
            merchant_id=merchant.merchant_id,
            business_name=merchant.business_name,
            owner_name=merchant.owner_name,
            category=merchant.category,
            address=merchant.address,
            payment_code=merchant.payment_code,
            active_jobs_count=len(active_jobs),
        ),
        active_jobs=[JobOut.model_validate(j) for j in active_jobs],
    )


@router.get("/pay/lookup/{code}", response_model=MerchantLookupOut)
def lookup_merchant(code: str, db: Session = Depends(get_db)):
    merchant = get_active_merchant_by_code(code, db)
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
        active_jobs_count=active_jobs_count,
    )


@router.post("/pay/{code}", response_model=ReceiptOut, status_code=status.HTTP_201_CREATED)
def process_payment(code: str, payload: PaymentCreate, db: Session = Depends(get_db)):
    merchant = get_active_merchant_by_code(code, db)

    idem_key = payload.idempotency_key.strip()
    existing = db.query(Transaction).filter(Transaction.idempotency_key == idem_key).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Duplicate payment submission blocked. This payment was already processed.",
        )

    tx = Transaction(
        merchant_id=merchant.merchant_id,
        amount=payload.amount,
        status="Successful",
        payment_reference=generate_payment_reference(),
        idempotency_key=idem_key,
        customer_ref=payload.customer_ref.strip() if payload.customer_ref else None,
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

    receipt = Receipt(
        transaction_id=tx.transaction_id,
        receipt_number=generate_receipt_number(),
    )
    db.add(receipt)
    db.commit()
    db.refresh(tx)
    db.refresh(receipt)
    return build_receipt_out(receipt, tx, merchant, db)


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
    return build_receipt_out(receipt, tx, merchant, db)
