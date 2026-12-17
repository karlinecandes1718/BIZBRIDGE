from datetime import datetime
from decimal import Decimal
from enum import Enum
from typing import List, Optional

from pydantic import BaseModel, EmailStr, Field, field_validator, model_validator


class UserRole(str, Enum):
    admin = "admin"
    merchant = "merchant"
    candidate = "candidate"


class JobType(str, Enum):
    full_time = "Full-time"
    part_time = "Part-time"
    internship = "Internship"


class SalaryPeriod(str, Enum):
    month = "month"
    year = "year"


class ExperienceLevel(str, Enum):
    fresher = "Fresher"
    one_to_three = "1-3"
    three_plus = "3+"


class LookingFor(str, Enum):
    job = "Job"
    internship = "Internship"
    both = "Both"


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


class PaymentMethod(str, Enum):
    upi = "UPI"
    card = "Card"


# ---- Auth ----
class RegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)
    role: str
    # Merchant
    business_name: Optional[str] = Field(None, min_length=2, max_length=160)
    owner_name: Optional[str] = Field(None, min_length=2, max_length=120)
    phone: Optional[str] = Field(None, max_length=32)
    address: Optional[str] = Field(None, max_length=255)
    category: Optional[str] = Field(None, max_length=80)
    # Candidate
    location: Optional[str] = Field(None, max_length=120)
    education: Optional[str] = Field(None, max_length=160)
    skills: Optional[str] = None
    experience_level: Optional[ExperienceLevel] = ExperienceLevel.fresher
    looking_for: Optional[LookingFor] = LookingFor.both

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
    upi_id: str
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
    experience_level: str = "Fresher"
    looking_for: str = "Both"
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
    experience_level: ExperienceLevel
    looking_for: LookingFor


# ---- Jobs ----
class JobCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=160)
    role_category: str = Field(..., min_length=2, max_length=80)
    description: str = Field(..., min_length=10)
    location: str = Field(..., min_length=2, max_length=120)
    job_type: JobType = JobType.full_time
    salary_min: int = Field(..., ge=0)
    salary_max: int = Field(..., ge=0)
    salary_period: SalaryPeriod = SalaryPeriod.month
    duration_months: Optional[int] = Field(None, ge=1, le=12)
    fresher_friendly: bool = True
    experience: str = Field(..., min_length=1, max_length=80)
    required_skills: str = Field(..., min_length=2)

    @model_validator(mode="after")
    def validate_job(self):
        if self.salary_max < self.salary_min:
            raise ValueError("salary_max must be greater than or equal to salary_min")
        if self.job_type == JobType.internship and not self.duration_months:
            raise ValueError("duration_months (1 to 12) is required for Internship postings")
        return self


class JobUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=2, max_length=160)
    role_category: Optional[str] = Field(None, min_length=2, max_length=80)
    description: Optional[str] = Field(None, min_length=10)
    location: Optional[str] = Field(None, min_length=2, max_length=120)
    job_type: Optional[JobType] = None
    salary_min: Optional[int] = Field(None, ge=0)
    salary_max: Optional[int] = Field(None, ge=0)
    salary_period: Optional[SalaryPeriod] = None
    duration_months: Optional[int] = Field(None, ge=1, le=12)
    fresher_friendly: Optional[bool] = None
    experience: Optional[str] = Field(None, min_length=1, max_length=80)
    required_skills: Optional[str] = Field(None, min_length=2)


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
    job_type: str
    salary_min: int
    salary_max: int
    salary_period: str
    duration_months: Optional[int] = None
    fresher_friendly: bool
    salary_display: str = ""
    experience: str
    required_skills: str
    status: str
    is_new: bool = False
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
    candidate_experience_level: Optional[str] = None
    candidate_looking_for: Optional[str] = None
    candidate_resume_path: Optional[str] = None

    model_config = {"from_attributes": True}


class ApplicationStatusUpdate(BaseModel):
    status: ApplicationStatus


# ---- Notifications ----
class NotificationOut(BaseModel):
    notification_id: int
    user_id: int
    type: str
    message: str
    is_read: bool
    created_at: datetime

    model_config = {"from_attributes": True}


# ---- Payments & Receipts ----
class MerchantLookupOut(BaseModel):
    merchant_id: int
    business_name: str
    owner_name: str
    category: str
    address: str
    payment_code: str
    upi_id: str
    active_jobs_count: int = 0


class PaymentCreate(BaseModel):
    amount: Decimal = Field(..., ge=Decimal("1"), le=Decimal("200000"))
    payer_name: Optional[str] = Field("Customer", max_length=120)
    payer_upi_id: Optional[str] = Field(None, max_length=120)
    payment_method: PaymentMethod = PaymentMethod.upi
    upi_app: Optional[str] = Field(None, max_length=40)
    card_number: Optional[str] = Field(None, max_length=25)
    idempotency_key: str = Field(..., min_length=6, max_length=128)


class ReceiptOut(BaseModel):
    receipt_id: Optional[int] = None
    transaction_id: int
    receipt_number: Optional[str] = None
    generated_at: datetime
    amount: float
    status: str
    failure_reason: Optional[str] = None
    payment_reference: str
    utr_number: str
    payer_name: Optional[str] = None
    payer_upi_id: Optional[str] = None
    payment_method: str
    merchant: MerchantLookupOut
    active_jobs: List[JobOut] = []


class TransactionOut(BaseModel):
    transaction_id: int
    merchant_id: int
    business_name: Optional[str] = None
    payment_code: Optional[str] = None
    amount: float
    status: str
    payment_reference: str
    utr_number: str
    payer_name: Optional[str] = None
    payer_upi_id: Optional[str] = None
    payment_method: str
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
