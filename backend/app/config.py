import os
from pathlib import Path
from urllib.parse import quote

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")


def _normalize_db_url(raw: str) -> str:
    if raw.startswith("postgres://"):
        raw = raw.replace("postgres://", "postgresql://", 1)
    # Safely handle unescaped '@' inside password if user pasted raw URI
    if raw.startswith("postgresql://") and raw.count("@") > 1:
        scheme, rest = raw.split("://", 1)
        creds, host_part = rest.rsplit("@", 1)
        user, password = creds.split(":", 1)
        raw = f"{scheme}://{user}:{quote(password, safe='')}@{host_part}"
    return raw


DATABASE_URL = _normalize_db_url(
    os.getenv("DATABASE_URL", f"sqlite:///{BASE_DIR / 'bizbridge.db'}")
)
SECRET_KEY = os.getenv("SECRET_KEY", "bizbridge-dev-secret-change-in-env")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "1440"))
UPLOAD_DIR = BASE_DIR / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
