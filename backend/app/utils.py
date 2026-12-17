import io
import re
import secrets
import string
from datetime import datetime, timedelta, timezone
from typing import Optional

import qrcode
from sqlalchemy.orm import Session

from app.models import Candidate, Job, Merchant


def generate_payment_code(db: Session) -> str:
    """Generate unique payment code like BB-1001, BB-1002, ..."""
    existing_codes = {row[0] for row in db.query(Merchant.payment_code).all()}
    num = 1001
    while f"BB-{num}" in existing_codes:
        num += 1
    return f"BB-{num}"


def generate_upi_id(db: Session, business_name: str) -> str:
    base = re.sub(r"[^a-z0-9]", "", business_name.lower())[:18] or "merchant"
    existing = {row[0].lower() for row in db.query(Merchant.upi_id).all()}
    candidate_upi = f"{base}@bizpay"
    suffix = 2
    while candidate_upi in existing:
        candidate_upi = f"{base}{suffix}@bizpay"
        suffix += 1
    return candidate_upi


def generate_qr_text(payment_code: str) -> str:
    return f"BIZBRIDGE:{payment_code}"


def generate_qr_png(payment_code: str) -> bytes:
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_M,
        box_size=10,
        border=3,
    )
    qr.add_data(generate_qr_text(payment_code))
    qr.make(fit=True)
    img = qr.make_image(fill_color="#0f172a", back_color="white")
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def generate_payment_reference() -> str:
    token = "".join(secrets.choice(string.ascii_uppercase + string.digits) for _ in range(10))
    return f"PAY-{token}"


def generate_utr_number() -> str:
    return "".join(secrets.choice(string.digits) for _ in range(12))


def generate_receipt_number() -> str:
    token = "".join(secrets.choice(string.ascii_uppercase + string.digits) for _ in range(8))
    return f"RCPT-{token}"


def parse_payment_identifier(raw: str) -> str:
    """Accept BB-1001, BIZBRIDGE:BB-1001, .../pay/BB-1001, or sunrisecafe@bizpay."""
    cleaned = raw.strip()
    if "/pay/" in cleaned.lower():
        cleaned = cleaned.rstrip("/").split("/")[-1]
    if cleaned.upper().startswith("BIZBRIDGE:"):
        cleaned = cleaned.split(":", 1)[1].strip()
    return cleaned


def is_candidate_profile_complete(candidate: Optional[Candidate]) -> bool:
    if not candidate:
        return False
    required = [
        candidate.phone,
        candidate.location,
        candidate.education,
        candidate.skills,
        candidate.experience_level,
    ]
    return all(bool(val and val.strip()) for val in required)


def compute_skill_match(candidate_skills: Optional[str], required_skills: Optional[str]) -> Optional[int]:
    if not candidate_skills or not required_skills:
        return None
    cand_set = {s.strip().lower() for s in re.split(r"[,;]", candidate_skills) if s.strip()}
    req_list = [s.strip().lower() for s in re.split(r"[,;]", required_skills) if s.strip()]
    if not req_list:
        return None
    matched = sum(1 for s in req_list if s in cand_set)
    return round((matched / len(req_list)) * 100)


def format_salary_display(job: Job) -> str:
    s_min = f"₹{job.salary_min:,}"
    s_max = f"₹{job.salary_max:,}"
    range_str = s_min if job.salary_min == job.salary_max else f"{s_min} - {s_max}"
    period = job.salary_period or "month"
    if job.job_type == "Internship":
        dur = f" · {job.duration_months} month{'s' if job.duration_months != 1 else ''}" if job.duration_months else ""
        return f"Stipend {range_str} / {period}{dur}"
    return f"{range_str} / {period}"


def is_job_new(created_at: datetime) -> bool:
    if not created_at:
        return False
    ts = created_at.replace(tzinfo=timezone.utc) if created_at.tzinfo is None else created_at.astimezone(timezone.utc)
    return (datetime.now(timezone.utc) - ts) < timedelta(days=3)


def luhn_valid(card_number: str) -> bool:
    digits = re.sub(r"\D", "", card_number or "")
    if len(digits) < 13 or len(digits) > 19:
        return False
    # Allow explicit test failure card
    if digits == "4000000000000002":
        return True
    total = 0
    reverse_digits = digits[::-1]
    for i, ch in enumerate(reverse_digits):
        d = int(ch)
        if i % 2 == 1:
            d *= 2
            if d > 9:
                d -= 9
        total += d
    return total % 10 == 0
