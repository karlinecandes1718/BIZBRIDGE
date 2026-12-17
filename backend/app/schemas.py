from datetime import datetime
from decimal import Decimal
from enum import Enum
from typing import List, Optional

from pydantic import BaseModel, EmailStr, Field, field_validator


class UserRole(str, Enum):
    admin = "admin"
    merchant = "merchant"
    candidate = "candidate"


class JobStatus(str, Enum):
    active = "Active"
    closed = "Closed"


class ApplicationStatus(str, Enum):
    applied = "Applied"
    under_review = "Under Review"
    shortlisted = "Shortlisted"
    interview_scheduled = "Interview Scheduled"
    selected = "Selected"
    rejected = "Rejected"


class TransactionStatus(str, Enum):
    pending = "Pending"
    successful = "Successful"
    failed = "Failed"


# ---- Auth ----
class RegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)
    role: str  # "candidate" or "merchant"
    # Merchant-specific
    business_name: Optional[str] = Field(None, min_length=2, max_length=160)
    owner_name: Optional[str] = Field(None, min_length=2, max_length=120)
    phone: Optional[str] = Field(None, max_length=32)
    address: Optional[str] = Field(None, max_length=255)
    category: Optional[str] = Field(None, max_length=80)
    # Candidate-specific (optional on signup)
    location: Optional[str] = Field(None, max_length=120)
    education: Optional[str] = Field(None, max_length=160)
    skills: Optional[str] = None
    experience: Optional[str] = Field(None, max_length=80)

    @field_validator("role")
    @classmethod
    def validate_role(cls, v: str) -> str:
        if v not in ("candidate", "merchant"):
            raise ValueError("Role must be 'candidate' or 'merchant'")
        return v


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class MerchantOut(BaseModel):
    merchant_id: int
    user_id: int
    business_name: str
    owner_name: str
    phone: str
    address: str
    category: str
    payment_code: str
    qr_text: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class CandidateOut(BaseModel):
    candidate_id: int
    user_id: int
    phone: Optional[str] = None
    location: Optional[str] = None
    education: Optional[str] = None
    skills: Optional[str] = None
    experience: Optional[str] = None
    resume_path: Optional[str] = None
    is_profile_complete: bool = False
    created_at: datetime

    model_config = {"from_attributes": True}


class UserOut(BaseModel):
    user_id: int
    full_name: str
    email: str
    role: str
    is_active: bool
    created_at: datetime
    merchant: Optional[MerchantOut] = None
    candidate: Optional[CandidateOut] = None

    model_config = {"from_attributes": True}


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# ---- Candidate ----
class CandidateProfileUpdate(BaseModel):
    full_name: Optional[str] = Field(None, min_length=2, max_length=120)
    phone: str = Field(..., min_length=5, max_length=32)
    location: str = Field(..., min_length=2, max_length=120)
    education: str = Field(..., min_length=2, max_length=160)
    skills: str = Field(..., min_length=2)
    experience: str = Field(..., min_length=1, max_length=80)


# ---- Jobs ----
class JobCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=160)
    role_category: str = Field(..., min_length=2, max_length=80)
    description: str = Field(..., min_length=10)
    location: str = Field(..., min_length=2, max_length=120)
    salary: str = Field(..., min_length=1, max_length=80)
    experience: str = Field(..., min_length=1, max_length=80)
    required_skills: str = Field(..., min_length=2)
    employment_type: str = Field(..., min_length=2, max_length=60)


class JobUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=2, max_length=160)
    role_category: Optional[str] = Field(None, min_length=2, max_length=80)
    description: Optional[str] = Field(None, min_length=10)
    location: Optional[str] = Field(None, min_length=2, max_length=120)
    salary: Optional[str] = Field(None, min_length=1, max_length=80)
    experience: Optional[str] = Field(None, min_length=1, max_length=80)
    required_skills: Optional[str] = Field(None, min_length=2)
    employment_type: Optional[str] = Field(None, min_length=2, max_length=60)


class JobStatusUpdate(BaseModel):
    status: JobStatus


class JobOut(BaseModel):
    job_id: int
    merchant_id: int
    title: str
    role_category: str
    description: str
    company: str
    location: str
    salary: str
    experience: str
    required_skills: str
    employment_type: str
    status: str
    created_at: datetime
    match_percentage: Optional[int] = None
    has_applied: Optional[bool] = None
    application_count: Optional[int] = None

    model_config = {"from_attributes": True}


# ---- Applications ----
class ApplicationOut(BaseModel):
    application_id: int
    job_id: int
    candidate_id: int
    status: str
    applied_at: datetime
    created_at: datetime
    job: Optional[JobOut] = None
    candidate_name: Optional[str] = None
    candidate_email: Optional[str] = None
    candidate_phone: Optional[str] = None
    candidate_location: Optional[str] = None
    candidate_education: Optional[str] = None
    candidate_skills: Optional[str] = None
    candidate_experience: Optional[str] = None
    candidate_resume_path: Optional[str] = None

    model_config = {"from_attributes": True}


class ApplicationStatusUpdate(BaseModel):
    status: ApplicationStatus


# ---- Payments & Receipts ----
class MerchantLookupOut(BaseModel):
    merchant_id: int
    business_name: str
    owner_name: str
    category: str
    address: str
    payment_code: str
    active_jobs_count: int = 0


class PaymentCreate(BaseModel):
    amount: Decimal = Field(..., ge=Decimal("1"), le=Decimal("200000"))
    customer_ref: Optional[str] = Field(None, max_length=120)
    idempotency_key: str = Field(..., min_length=6, max_length=128)


class ReceiptOut(BaseModel):
    receipt_id: int
    transaction_id: int
    receipt_number: str
    generated_at: datetime
    amount: float
    status: str
    payment_reference: str
    customer_ref: Optional[str] = None
    merchant: MerchantLookupOut
    active_jobs: List[JobOut] = []

    model_config = {"from_attributes": True}


class TransactionOut(BaseModel):
    transaction_id: int
    merchant_id: int
    business_name: Optional[str] = None
    payment_code: Optional[str] = None
    amount: float
    status: str
    payment_reference: str
    customer_ref: Optional[str] = None
    receipt_number: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class DailyTotalOut(BaseModel):
    date: str
    label: str
    total: float
    count: int


class MerchantDashboardOut(BaseModel):
    merchant: MerchantOut
    today_payments_count: int
    today_payments_total: float
    total_payments_sum: float
    active_jobs_count: int
    total_applications_count: int
    recent_transactions: List[TransactionOut]
    recent_applications: List[ApplicationOut]
    seven_day_totals: List[DailyTotalOut]


# ---- Admin ----
class UserActiveUpdate(BaseModel):
    is_active: bool


class AdminUserOut(BaseModel):
    user_id: int
    full_name: str
    email: str
    role: str
    is_active: bool
    created_at: datetime
    business_name: Optional[str] = None
    payment_code: Optional[str] = None

    model_config = {"from_attributes": True}


class AdminStatsOut(BaseModel):
    total_users: int
    total_merchants: int
    total_candidates: int
    active_jobs: int
    total_jobs: int
    total_applications: int
    total_transactions: int
    total_payment_volume: float
