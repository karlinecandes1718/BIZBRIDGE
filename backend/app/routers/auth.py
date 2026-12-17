from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth import create_access_token, get_current_user, hash_password, verify_password
from app.database import get_db
from app.models import Candidate, Merchant, User
from app.schemas import (
    CandidateOut,
    LoginRequest,
    MerchantOut,
    RegisterRequest,
    TokenResponse,
    UserOut,
)
from app.utils import (
    generate_payment_code,
    generate_qr_text,
    generate_upi_id,
    is_candidate_profile_complete,
)

router = APIRouter(prefix="/auth", tags=["Auth"])


def build_user_out(user: User) -> UserOut:
    merchant_out = None
    candidate_out = None
    if user.merchant:
        m = user.merchant
        merchant_out = MerchantOut(
            merchant_id=m.merchant_id,
            user_id=m.user_id,
            business_name=m.business_name,
            owner_name=m.owner_name,
            phone=m.phone,
            address=m.address,
            category=m.category,
            payment_code=m.payment_code,
            upi_id=m.upi_id,
            qr_text=generate_qr_text(m.payment_code),
            created_at=m.created_at,
        )
    if user.candidate:
        c = user.candidate
        candidate_out = CandidateOut(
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
    return UserOut(
        user_id=user.user_id,
        full_name=user.full_name,
        email=user.email,
        role=user.role,
        is_active=user.is_active,
        created_at=user.created_at,
        merchant=merchant_out,
        candidate=candidate_out,
    )


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    email = payload.email.lower().strip()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="An account with this email already exists")

    if payload.role == "merchant":
        missing = [
            f
            for f, v in [
                ("business_name", payload.business_name),
                ("phone", payload.phone),
                ("address", payload.address),
                ("category", payload.category),
            ]
            if not v or not v.strip()
        ]
        if missing:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"Merchant registration requires: {', '.join(missing)}",
            )

    user = User(
        full_name=payload.full_name.strip(),
        email=email,
        password_hash=hash_password(payload.password),
        role=payload.role,
        is_active=True,
    )
    db.add(user)
    db.flush()

    if payload.role == "merchant":
        code = generate_payment_code(db)
        upi_id = generate_upi_id(db, payload.business_name.strip())
        merchant = Merchant(
            user_id=user.user_id,
            business_name=payload.business_name.strip(),
            owner_name=(payload.owner_name or payload.full_name).strip(),
            phone=payload.phone.strip(),
            address=payload.address.strip(),
            category=payload.category.strip(),
            payment_code=code,
            upi_id=upi_id,
        )
        db.add(merchant)
    else:
        candidate = Candidate(
            user_id=user.user_id,
            phone=payload.phone.strip() if payload.phone else None,
            location=payload.location.strip() if payload.location else None,
            education=payload.education.strip() if payload.education else None,
            skills=payload.skills.strip() if payload.skills else None,
            experience_level=(payload.experience_level.value if payload.experience_level else "Fresher"),
            looking_for=(payload.looking_for.value if payload.looking_for else "Both"),
        )
        db.add(candidate)

    db.commit()
    db.refresh(user)
    token = create_access_token(user.user_id, user.role, user.email)
    return TokenResponse(access_token=token, user=build_user_out(user))


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    email = payload.email.lower().strip()
    user = db.query(User).filter(User.email == email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid email or password")
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Your account has been suspended")

    token = create_access_token(user.user_id, user.role, user.email)
    return TokenResponse(access_token=token, user=build_user_out(user))


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    return build_user_out(current_user)
