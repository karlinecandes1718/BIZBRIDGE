import io
import re
import secrets
import string
from typing import Optional

import qrcode
from sqlalchemy.orm import Session

from app.models import Candidate, Merchant


def generate_payment_code(db: Session) -> str:
    """Generate unique payment code like BB-1001, BB-1002, ..."""
    existing_codes = {row[0] for row in db.query(Merchant.payment_code).all()}
    num = 1001
    while f"BB-{num}" in existing_codes:
        num += 1
    return f"BB-{num}"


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


def generate_receipt_number() -> str:
    token = "".join(secrets.choice(string.ascii_uppercase + string.digits) for _ in range(8))
    return f"RCPT-{token}"


def parse_payment_code(raw: str) -> str:
    cleaned = raw.strip().upper()
    if cleaned.startswith("BIZBRIDGE:"):
        cleaned = cleaned.split("BIZBRIDGE:", 1)[1].strip()
    return cleaned


def is_candidate_profile_complete(candidate: Optional[Candidate]) -> bool:
    if not candidate:
        return False
    required = [
        candidate.phone,
        candidate.location,
        candidate.education,
        candidate.skills,
        candidate.experience,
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
