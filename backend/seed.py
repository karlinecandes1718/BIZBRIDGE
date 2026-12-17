"""Seed initial demo data for BizBridge (works on both SQLite and Supabase PostgreSQL).

Usage:
    python seed.py          # Seeds if empty
    python seed.py --reset  # Drops and recreates tables before seeding
"""
import argparse
from datetime import datetime, timedelta, timezone
from decimal import Decimal

from app.auth import hash_password
from app.database import Base, SessionLocal, engine
from app.models import (
    Application,
    Candidate,
    Job,
    Merchant,
    Notification,
    Receipt,
    Transaction,
    User,
)


def seed_data(reset: bool = False) -> None:
    if reset:
        Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        if db.query(User).filter(User.email == "admin@bb.com").first():
            print("Database already seeded. Use --reset to re-seed.")
            return

        now = datetime.now(timezone.utc)

        # 1. Admin
        db.add(
            User(
                full_name="BizBridge Admin",
                email="admin@bb.com",
                password_hash=hash_password("admin123"),
                role="admin",
                is_active=True,
            )
        )

        # 2. Primary Merchant: Sunrise Cafe (shop@bb.com / shop123, BB-1001, sunrisecafe@bizpay)
        shop_user = User(
            full_name="Meera Nair",
            email="shop@bb.com",
            password_hash=hash_password("shop123"),
            role="merchant",
            is_active=True,
        )
        db.add(shop_user)
        db.flush()

        sunrise = Merchant(
            user_id=shop_user.user_id,
            business_name="Sunrise Cafe",
            owner_name="Meera Nair",
            phone="9876543210",
            address="14 MG Road, Indiranagar, Bengaluru",
            category="Food & Beverage",
            payment_code="BB-1001",
            upi_id="sunrisecafe@bizpay",
        )
        db.add(sunrise)
        db.flush()

        # 4 Posts for Sunrise Cafe (2 Jobs, 2 Internships with stipend ranges)
        job_barista = Job(
            merchant_id=sunrise.merchant_id,
            title="Senior Barista & Counter Lead",
            role_category="Hospitality",
            description="Prepare specialty espresso drinks, manage morning rush orders, and operate POS billing cleanly.",
            company="Sunrise Cafe",
            location="Bengaluru",
            job_type="Full-time",
            salary_min=22000,
            salary_max=28000,
            salary_period="month",
            duration_months=None,
            fresher_friendly=False,
            experience="1-3 years",
            required_skills="Coffee Making, Customer Service, POS Billing",
            status="Active",
            created_at=now - timedelta(days=1),
        )
        job_cashier = Job(
            merchant_id=sunrise.merchant_id,
            title="Store Cashier & Billing Associate",
            role_category="Retail & Billing",
            description="Handle customer checkout, QR payment reconciliation, and daily closing.",
            company="Sunrise Cafe",
            location="Bengaluru",
            job_type="Part-time",
            salary_min=14000,
            salary_max=18000,
            salary_period="month",
            duration_months=None,
            fresher_friendly=True,
            experience="0-1 years",
            required_skills="POS Billing, Customer Service, Basic Excel",
            status="Active",
            created_at=now - timedelta(days=4),
        )
        intern_ops = Job(
            merchant_id=sunrise.merchant_id,
            title="Cafe Operations & Inventory Intern",
            role_category="Operations",
            description="Shadow our store manager on daily stock tracking, vendor coordination, and digital payment audits.",
            company="Sunrise Cafe",
            location="Bengaluru",
            job_type="Internship",
            salary_min=8000,
            salary_max=10000,
            salary_period="month",
            duration_months=3,
            fresher_friendly=True,
            experience="Fresher",
            required_skills="Inventory, Basic Excel, Customer Service",
            status="Active",
            created_at=now - timedelta(hours=12),
        )
        intern_social = Job(
            merchant_id=sunrise.merchant_id,
            title="Social Media & Menu Design Intern",
            role_category="Marketing",
            description="Create Instagram reels, seasonal menu cards, and local cafe promotions.",
            company="Sunrise Cafe",
            location="Bengaluru",
            job_type="Internship",
            salary_min=10000,
            salary_max=12000,
            salary_period="month",
            duration_months=6,
            fresher_friendly=True,
            experience="Fresher",
            required_skills="Canva, Social Media, Communication",
            status="Active",
            created_at=now - timedelta(days=2),
        )
        db.add_all([job_barista, job_cashier, intern_ops, intern_social])
        db.flush()

        # 5 Successful transactions across last 7 days + 1 Failed transaction for Sunrise Cafe
        tx_rows = [
            (Decimal("250.00"), "Successful", "PAY-SUN101", "419283746501", "Ananya Sharma", "ananya@okicici", "UPI", "RCPT-SUN101", now - timedelta(hours=2)),
            (Decimal("480.00"), "Successful", "PAY-SUN102", "419283746502", "Karthik R.", "karthik@ybl", "UPI", "RCPT-SUN102", now - timedelta(minutes=45)),
            (Decimal("920.00"), "Successful", "PAY-SUN091", "419283746503", "Priya Nair", "Card •••• 4242", "Card", "RCPT-SUN091", now - timedelta(days=1, hours=3)),
            (Decimal("610.00"), "Successful", "PAY-SUN092", "419283746504", "Arjun M.", "arjun@paytm", "UPI", "RCPT-SUN092", now - timedelta(days=3, hours=4)),
            (Decimal("1150.00"), "Successful", "PAY-SUN093", "419283746505", "Office Catering", "catering@okaxis", "UPI", "RCPT-SUN093", now - timedelta(days=5, hours=2)),
            (Decimal("199.99"), "Failed", "PAY-SUN109", "419283746599", "Rahul Dev", "rahul@ybl", "UPI", None, now - timedelta(hours=1)),
        ]
        for idx, (amount, st, ref, utr, payer, payer_upi, method, rcpt_no, ts) in enumerate(tx_rows):
            tx = Transaction(
                merchant_id=sunrise.merchant_id,
                amount=amount,
                status=st,
                payment_reference=ref,
                utr_number=utr,
                payer_name=payer,
                payer_upi_id=payer_upi,
                payment_method=method,
                idempotency_key=f"seed-tx-{idx}-{ref}",
                created_at=ts,
            )
            db.add(tx)
            db.flush()
            if st == "Successful" and rcpt_no:
                db.add(
                    Receipt(
                        transaction_id=tx.transaction_id,
                        receipt_number=rcpt_no,
                        generated_at=ts,
                        created_at=ts,
                    )
                )

        # 3. Second Merchant: Metro Print Studio (print@bb.com / print123, BB-1002) with 2 posts
        print_user = User(
            full_name="Vikram Rao",
            email="print@bb.com",
            password_hash=hash_password("print123"),
            role="merchant",
            is_active=True,
        )
        db.add(print_user)
        db.flush()

        metro = Merchant(
            user_id=print_user.user_id,
            business_name="Metro Print Studio",
            owner_name="Vikram Rao",
            phone="9845012345",
            address="88 FC Road, Pune",
            category="Services & Print",
            payment_code="BB-1002",
            upi_id="metroprint@bizpay",
        )
        db.add(metro)
        db.flush()

        db.add_all(
            [
                Job(
                    merchant_id=metro.merchant_id,
                    title="Graphic Print Designer",
                    role_category="Design",
                    description="Design flyers, packaging mockups, and prepare print-ready PDFs for local shops.",
                    company="Metro Print Studio",
                    location="Pune",
                    job_type="Full-time",
                    salary_min=20000,
                    salary_max=28000,
                    salary_period="month",
                    duration_months=None,
                    fresher_friendly=False,
                    experience="1-3 years",
                    required_skills="Canva, CorelDraw, Print Production, Customer Service",
                    status="Active",
                    created_at=now - timedelta(days=5),
                ),
                Job(
                    merchant_id=metro.merchant_id,
                    title="Junior DTP & Design Intern",
                    role_category="Design",
                    description="Learn print pre-press workflows, layout formatting, and client proofing.",
                    company="Metro Print Studio",
                    location="Pune",
                    job_type="Internship",
                    salary_min=7000,
                    salary_max=9500,
                    salary_period="month",
                    duration_months=4,
                    fresher_friendly=True,
                    experience="Fresher",
                    required_skills="Canva, Communication, Basic Excel",
                    status="Active",
                    created_at=now - timedelta(hours=6),
                ),
            ]
        )

        # 4. Candidate: Ravi Kumar (ravi@bb.com / ravi123) — Fresher, looking for Internship, 1 application
        ravi_user = User(
            full_name="Ravi Kumar",
            email="ravi@bb.com",
            password_hash=hash_password("ravi123"),
            role="candidate",
            is_active=True,
        )
        db.add(ravi_user)
        db.flush()

        ravi_cand = Candidate(
            user_id=ravi_user.user_id,
            phone="9123456780",
            location="Bengaluru",
            education="B.Com, Bangalore University",
            skills="Inventory, Basic Excel, Customer Service, Canva, POS Billing",
            experience_level="Fresher",
            looking_for="Internship",
        )
        db.add(ravi_cand)
        db.flush()

        db.add(
            Application(
                job_id=intern_ops.job_id,
                candidate_id=ravi_cand.candidate_id,
                status="Under Review",
                applied_at=now - timedelta(hours=4),
                created_at=now - timedelta(hours=4),
            )
        )
        db.add(
            Notification(
                user_id=ravi_user.user_id,
                type="application_status",
                message=f"Your application for {intern_ops.title} at Sunrise Cafe is now 'Under Review'.",
                is_read=False,
                created_at=now - timedelta(hours=3),
            )
        )

        db.commit()
        print("Seeded BizBridge database successfully!")
        print("  Admin:     admin@bb.com / admin123")
        print("  Merchant:  shop@bb.com  / shop123  (Sunrise Cafe, BB-1001, sunrisecafe@bizpay)")
        print("  Merchant2: print@bb.com / print123 (Metro Print Studio, BB-1002)")
        print("  Candidate: ravi@bb.com  / ravi123  (Fresher, Internship)")
    finally:
        db.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Seed BizBridge database")
    parser.add_argument("--reset", action="store_true", help="Drop and recreate tables before seeding")
    args = parser.parse_args()
    seed_data(reset=args.reset)
