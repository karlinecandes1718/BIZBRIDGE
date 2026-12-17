# BizBridge — Unified Small-Business Platform

BizBridge combines a **Local Candidate Job Board** and **Merchant QR Payments** into a single web application with shared authentication, role-based access control, and a unified database.

- **One Business Account:** Registering as a merchant automatically generates a unique payment code (`BB-1001`), downloadable/printable QR code (`BIZBRIDGE:BB-1001`), payment dashboard, and job recruiting tools.
- **Public Checkout:** Customers scan or enter the merchant code to make simulated payments (`₹1`–`₹2,00,000`) with idempotency protection and instant receipts.
- **Skill-Matched Hiring:** Candidates complete a profile, view skill-overlap match percentages on jobs, apply in one click, and track live application statuses.

---

## Tech Stack

- **Backend:** Python 3.11+, FastAPI, SQLAlchemy 2.0, SQLite (PostgreSQL-ready via `DATABASE_URL`), PyJWT, bcrypt, `qrcode`
- **Frontend:** React 18, Vite, React Router, Tailwind CSS v4, `qrcode.react`, Recharts, Lucide Icons

---

## Project Structure

```
/backend
  app/
    main.py          # FastAPI entrypoint & CORS
    config.py        # DATABASE_URL & JWT settings
    database.py      # SQLAlchemy engine & session
    models.py        # Users, Merchants, Candidates, Jobs, Applications, Transactions, Receipts
    schemas.py       # Pydantic v2 validation schemas
    auth.py          # bcrypt hashing, JWT tokens, role guards
    utils.py         # Payment code, QR PNG, skill matching helpers
    routers/         # auth, candidate, jobs, merchant, payments, admin
  tests/
    test_e2e.py      # End-to-end acceptance checklist tests
  seed.py            # Seed initial admin, merchant, candidate, jobs, transactions
  requirements.txt
/frontend
  src/
    api.js
    context/AuthContext.jsx
    components/
    pages/
  package.json
  vite.config.js
```

---

## Quick Start

### 1. Backend Setup & Seed (from `backend/`)

```powershell
cd backend
uv pip install -r requirements.txt --python .venv\Scripts\python.exe
.venv\Scripts\python.exe seed.py
```

*(If you aren't using `uv`, create a standard venv with `python -m venv .venv`, run `.venv\Scripts\pip install -r requirements.txt`, and run `.venv\Scripts\python seed.py`.)*

Start the backend server (one command):

```powershell
.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
```

API docs are available at http://127.0.0.1:8000/docs

### 2. Frontend Setup & Start (from `frontend/`)

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 in your browser.

---

## PostgreSQL Support

The SQLAlchemy models are database-agnostic. To switch from SQLite to PostgreSQL, install `psycopg2-binary` (or `psycopg`) and set the environment variable before starting the backend:

```powershell
$env:DATABASE_URL="postgresql://user:password@localhost:5432/bizbridge"
```

---

## Seeded Demo Credentials

| Role | Email | Password | Notes |
|---|---|---|---|
| **Admin** | `admin@bb.com` | `admin123` | Platform overview, user suspend/restore, job moderation |
| **Merchant** | `shop@bb.com` | `shop123` | **Sunrise Cafe** (`BB-1001`), 3 jobs, 3 transactions today |
| **Candidate** | `ravi@bb.com` | `ravi123` | Complete profile, 1 application (`Under Review`) |

---

## Running Automated Tests

```powershell
cd backend
.venv\Scripts\python.exe -m pytest tests\test_e2e.py -v
```
