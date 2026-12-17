# BizBridge — Unified Small-Business Platform

BizBridge combines a **Candidate Job & Internship Board** and **Real-Time Merchant QR Payments (with Soundbox Alerts)** into a single web app backed by Supabase PostgreSQL (or local SQLite).

---

## Key Features

- **Merchant Instant Soundbox Alerts (`/ws/merchant`):** Real-time WebSocket push within ~1 second when a customer pays — displays a green "₹X received" banner, plays a Web Audio API cha-ching chime, speaks the amount aloud (`English` or `Hindi`), updates the running counter, recent transactions, and 7-day Recharts bar chart live (with automatic reconnect + 5s polling fallback).
- **Realistic Demo UPI & Card Checkout (`/pay`):** Tap any demo shop QR, enter a shop code (`BB-1001`), QR payload (`BIZBRIDGE:BB-1001`), or UPI ID (`sunrisecafe@bizpay`), use quick chips (`₹50`, `₹100`, `₹500`), pick UPI app (`GPay`/`PhonePe`/`Paytm`/`BHIM`) or Luhn-validated Card, enter a 6-digit masked PIN, and view confetti + UTR receipt. Amounts ending in `.99` or card `4000 0000 0000 0002` simulate payment failures.
- **Internships & Salary Ranges for Freshers (`/jobs`):** Filter by `All | Internships | Fresher Jobs`, salary range sliders, location, role, and job type. Shows formatted ranges (`Stipend ₹8,000 - ₹10,000 / month · 3 months`), `New` badges, skill-match %, and one-click apply with live candidate status notifications (`/ws/candidate`).
- **One Business Account & Role-Based Security:** bcrypt password hashing, JWT auth, strict backend role/ownership enforcement (`admin`, `merchant`, `candidate`), idempotent payments, and duplicate-application prevention.

---

## Database Configuration

Configured in `backend/.env` (using your **Supabase PostgreSQL** connection string) or SQLite fallback:

```env
DATABASE_URL=postgresql://postgres.<project-ref>:<password>@aws-0-eu-central-1.pooler.supabase.com:5432/postgres?sslmode=require
```

---

## Run Instructions (One Command Per Server)

### 1. Backend (`http://127.0.0.1:8000`)

First-time seed (already run against Supabase):
```powershell
cd backend
.venv\Scripts\python.exe seed.py
```

Start backend server:
```powershell
cd backend
.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

### 2. Frontend (`http://127.0.0.1:5173`)

Start frontend dev server:
```powershell
cd frontend
npm run dev -- --host 127.0.0.1 --port 5173
```

---

## Seeded Demo Credentials

| Role | Email | Password | Details |
|---|---|---|---|
| **Admin** | `admin@bb.com` | `admin123` | Platform overview, user suspend/restore, job moderation |
| **Merchant** | `shop@bb.com` | `shop123` | **Sunrise Cafe** (`BB-1001`, `sunrisecafe@bizpay`), 2 jobs + 2 internships, 5 successful + 1 failed tx |
| **Merchant 2** | `print@bb.com` | `print123` | **Metro Print Studio** (`BB-1002`), 1 job + 1 internship |
| **Candidate** | `ravi@bb.com` | `ravi123` | Fresher looking for Internship, complete profile, 1 application + notification |

---

## 2-Minute Judge Demo Script (Two-Window Live Payment Moment)

1. **Window A — Merchant Dashboard (0:00–0:35):**
   - Open `http://127.0.0.1:5173/login` and click **Merchant** (`shop@bb.com / shop123`) &rarr; Sign In.
   - Click the pulsing green **"Turn on payment sound"** button on the dashboard (you will hear the test chime). Note the **"Live Updates On"** badge and today's current total.
2. **Window B — Customer Realistic Pay Flow (0:35–1:15):**
   - Open `http://127.0.0.1:5173/pay` in a second tab/window (no login required).
   - Tap **Sunrise Cafe (`BB-1001`)** from the Demo Shop QRs (or enter `sunrisecafe@bizpay`).
   - Tap the **₹100** chip, type your name (e.g., `Karan`), click **Choose Payment Method**, pick **Google Pay**, tap any 4–6 digits on the masked PIN pad, and click **Confirm & Pay**.
   - **Watch Window A immediately:** within ~1 second, the green **"₹100.00 received"** banner slides in, the cha-ching chime + spoken voice announce `"Payment received. 100 rupees."`, and Today's total + 7-day bar chart update without refresh.
   - On Window B's Receipt page, see the animated tick, confetti, UTR, WhatsApp share button, and **"This business is hiring!"** banner.
   - *(Optional)* Repeat with amount `99.99` to show the red **"Payment Failed"** screen and verify it appears with a red badge without increasing today's totals.
3. **Candidate Internships & Live Notification (1:15–2:00):**
   - Log in as **Candidate** (`ravi@bb.com / ravi123`) &rarr; opens **Jobs & Internships** defaulted to **Internships** with stipend ranges, durations, and skill-match `%`. Apply to an internship.
   - In Window A (Merchant), go to **Applications** and change Ravi's status to **Shortlisted** &rarr; Ravi instantly gets a live notification toast + bell badge update!
