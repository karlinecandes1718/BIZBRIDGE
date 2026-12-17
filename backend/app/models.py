from datetime import datetime, timezone

from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import relationship

from app.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    user_id = Column(Integer, primary_key=True, autoincrement=True, index=True)
    full_name = Column(String(120), nullable=False)
    email = Column(String(255), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(32), nullable=False, index=True)  # admin | merchant | candidate
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    merchant = relationship("Merchant", back_populates="user", uselist=False, cascade="all, delete-orphan")
    candidate = relationship("Candidate", back_populates="user", uselist=False, cascade="all, delete-orphan")
    notifications = relationship("Notification", back_populates="user", cascade="all, delete-orphan")


class Merchant(Base):
    __tablename__ = "merchants"

    merchant_id = Column(Integer, primary_key=True, autoincrement=True, index=True)
    user_id = Column(Integer, ForeignKey("users.user_id", ondelete="CASCADE"), unique=True, nullable=False)
    business_name = Column(String(160), nullable=False)
    owner_name = Column(String(120), nullable=False)
    phone = Column(String(32), nullable=False)
    address = Column(String(255), nullable=False)
    category = Column(String(80), nullable=False)
    payment_code = Column(String(32), unique=True, nullable=False, index=True)
    upi_id = Column(String(120), unique=True, nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", back_populates="merchant")
    jobs = relationship("Job", back_populates="merchant", cascade="all, delete-orphan")
    transactions = relationship("Transaction", back_populates="merchant", cascade="all, delete-orphan")


class Candidate(Base):
    __tablename__ = "candidates"

    candidate_id = Column(Integer, primary_key=True, autoincrement=True, index=True)
    user_id = Column(Integer, ForeignKey("users.user_id", ondelete="CASCADE"), unique=True, nullable=False)
    phone = Column(String(32), nullable=True)
    location = Column(String(120), nullable=True)
    education = Column(String(160), nullable=True)
    skills = Column(Text, nullable=True)
    experience_level = Column(String(32), default="Fresher", nullable=False)  # Fresher | 1-3 | 3+
    looking_for = Column(String(32), default="Both", nullable=False)  # Job | Internship | Both
    resume_path = Column(String(255), nullable=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", back_populates="candidate")
    applications = relationship("Application", back_populates="candidate", cascade="all, delete-orphan")


class Job(Base):
    __tablename__ = "jobs"

    job_id = Column(Integer, primary_key=True, autoincrement=True, index=True)
    merchant_id = Column(Integer, ForeignKey("merchants.merchant_id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(160), nullable=False)
    role_category = Column(String(80), nullable=False, index=True)
    description = Column(Text, nullable=False)
    company = Column(String(160), nullable=False)
    location = Column(String(120), nullable=False, index=True)
    job_type = Column(String(32), default="Full-time", nullable=False, index=True)  # Full-time | Part-time | Internship
    salary_min = Column(Integer, nullable=False, default=10000)
    salary_max = Column(Integer, nullable=False, default=20000)
    salary_period = Column(String(16), default="month", nullable=False)  # month | year
    duration_months = Column(Integer, nullable=True)  # internships only (1-12)
    fresher_friendly = Column(Boolean, default=True, nullable=False, index=True)
    experience = Column(String(80), nullable=False, index=True)
    required_skills = Column(Text, nullable=False)
    status = Column(String(20), default="Active", nullable=False, index=True)  # Active | Closed
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    merchant = relationship("Merchant", back_populates="jobs")
    applications = relationship("Application", back_populates="job", cascade="all, delete-orphan")


class Application(Base):
    __tablename__ = "applications"
    __table_args__ = (UniqueConstraint("job_id", "candidate_id", name="uq_application_job_candidate"),)

    application_id = Column(Integer, primary_key=True, autoincrement=True, index=True)
    job_id = Column(Integer, ForeignKey("jobs.job_id", ondelete="CASCADE"), nullable=False, index=True)
    candidate_id = Column(Integer, ForeignKey("candidates.candidate_id", ondelete="CASCADE"), nullable=False, index=True)
    status = Column(String(40), default="Applied", nullable=False)
    applied_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    job = relationship("Job", back_populates="applications")
    candidate = relationship("Candidate", back_populates="applications")


class Transaction(Base):
    __tablename__ = "transactions"

    transaction_id = Column(Integer, primary_key=True, autoincrement=True, index=True)
    merchant_id = Column(Integer, ForeignKey("merchants.merchant_id", ondelete="CASCADE"), nullable=False, index=True)
    amount = Column(Numeric(12, 2), nullable=False)
    status = Column(String(20), default="Successful", nullable=False)  # Pending | Successful | Failed
    payment_reference = Column(String(64), unique=True, nullable=False, index=True)
    utr_number = Column(String(24), nullable=False)
    payer_name = Column(String(120), nullable=True)
    payer_upi_id = Column(String(120), nullable=True)
    payment_method = Column(String(20), default="UPI", nullable=False)  # UPI | Card
    idempotency_key = Column(String(128), unique=True, nullable=True, index=True)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    merchant = relationship("Merchant", back_populates="transactions")
    receipt = relationship("Receipt", back_populates="transaction", uselist=False, cascade="all, delete-orphan")


class Receipt(Base):
    __tablename__ = "receipts"

    receipt_id = Column(Integer, primary_key=True, autoincrement=True, index=True)
    transaction_id = Column(Integer, ForeignKey("transactions.transaction_id", ondelete="CASCADE"), unique=True, nullable=False)
    receipt_number = Column(String(64), unique=True, nullable=False, index=True)
    generated_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    transaction = relationship("Transaction", back_populates="receipt")


class Notification(Base):
    __tablename__ = "notifications"

    notification_id = Column(Integer, primary_key=True, autoincrement=True, index=True)
    user_id = Column(Integer, ForeignKey("users.user_id", ondelete="CASCADE"), nullable=False, index=True)
    type = Column(String(60), nullable=False)
    message = Column(Text, nullable=False)
    is_read = Column(Boolean, default=False, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", back_populates="notifications")
