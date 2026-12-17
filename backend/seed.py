"""Seed initial demo data for BizBridge.

Usage:
    python seed.py          # Seeds if empty
    python seed.py --reset  # Clears and re-seeds database
"""
import argparse
from datetime import datetime, timedelta, timezone
from decimal import Decimal

from app.auth import hash_password
from app.database import Base, SessionLocal, engine
from app.models import Application, Candidate, Job, Merchant, Receipt, Transaction, User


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
        admin_user = User(
            full_name="BizBridge Admin",
            email="admin@bb.com",
            password_hash=hash_password("admin123"),
            role="admin",
            is_active=True,
        )
        db.add(admin_user)

        # 2. Primary Merchant: Sunrise Cafe (shop@bb.com / shop123, code BB-1001)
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
        )
        db.add(sunrise)
        db.flush()

        # 3 Jobs for Sunrise Cafe
        job_barista = Job(
            merchant_id=sunrise.merchant_id,
            title="Senior Barista & Counter Lead",
            role_category="Hospitality",
            description="Prepare specialty espresso drinks, manage morning rush orders, and operate POS billing cleanly.",
            company="Sunrise Cafe",
            location="Bengaluru",
            salary="₹22,000 - ₹28,000/month",
            experience="1-3 years",
            required_skills="Coffee Making, Customer Service, POS Billing",
            employment_type="Full-time",
            status="Active",
        )
        job_cashier = Job(
            merchant_id=sunrise.merchant_id,
            title="Store Cashier & Billing Associate",
            role_category="Retail & Billing",
            description="Handle customer checkout, QR payment reconciliation, and daily cash/digital closing.",
            company="Sunrise Cafe",
            location="Bengaluru",
            salary="₹16,000 - ₹20,000/month",
            experience="0-1 years",
            required_skills="POS Billing, Customer Service, Basic Excel",
            employment_type="Full-time",
            status="Active",
        )
        job_kitchen = Job(
            merchant_id=sunrise.merchant_id,
            title="Kitchen Operations Supervisor",
            role_category="Operations",
            description="Manage bakery prep schedule, vendor inventory, and food safety standards.",
            company="Sunrise Cafe",
            location="Bengaluru",
            salary="₹26,000 - ₹32,000/month",
            experience="3+ years",
            required_skills="Inventory, Team Management, Food Safety",
            employment_type="Full-time",
            status="Active",
        )
        db.add_all([job_barista, job_cashier, job_kitchen])
        db.flush()

        # 3 Transactions TODAY for Sunrise Cafe
        today_txs = [
            (Decimal("240.00"), "PAY-SUN101", "RCPT-SUN101", "Ananya S.", now - timedelta(hours=3)),
            (Decimal("580.00"), "PAY-SUN102", "RCPT-SUN102", "Table 4", now - timedelta(hours=2)),
            (Decimal("125.00"), "PAY-SUN103", "RCPT-SUN103", "Walk-in", now - timedelta(minutes=35)),
        ]
        # Earlier days' transactions for 7-day chart richness
        past_txs = [
            (Decimal("920.00"), "PAY-SUN091", "RCPT-SUN091", "Catering", now - timedelta(days=1, hours=4)),
            (Decimal("450.00"), "PAY-SUN092", "RCPT-SUN092", "Karthik", now - timedelta(days=2, hours=5)),
            (Decimal("1150.00"), "PAY-SUN093", "RCPT-SUN093", "Office Order", now - timedelta(days=4, hours=2)),
            (Decimal("680.00"), "PAY-SUN094", "RCPT-SUN094", "Neha R.", now - timedelta(days=5, hours=3)),
        ]

        for idx, (amount, ref, rcpt_no, cust_ref, ts) in enumerate(today_txs + past_txs):
            tx = Transaction(
                merchant_id=sunrise.merchant_id,
                amount=amount,
                status="Successful",
                payment_reference=ref,
                idempotency_key=f"seed-tx-{idx}-{ref}",
                customer_ref=cust_ref,
                created_at=ts,
            )
            db.add(tx)
            db.flush()
            db.add(
                Receipt(
                    transaction_id=tx.transaction_id,
                    receipt_number=rcpt_no,
                    generated_at=ts,
                    created_at=ts,
                )
            )

        # 3. Secondary Merchant for richer job filtering
        tech_user = User(
            full_name="Vikram Rao",
            email="print@bb.com",
            password_hash=hash_password("print123"),
            role="merchant",
            is_active=True,
        )
        db.add(tech_user)
        db.flush()

        metro_print = Merchant(
            user_id=tech_user.user_id,
            business_name="Metro Print Studio",
            owner_name="Vikram Rao",
            phone="9845012345",
            address="88 FC Road, Pune",
            category="Services & Print",
            payment_code="BB-1002",
        )
        db.add(metro_print)
        db.flush()

        db.add_all(
            [
                Job(
                    merchant_id=metro_print.merchant_id,
                    title="Graphic Print Designer",
                    role_category="Design",
                    description="Create flyers, packaging mockups, and prepare print-ready PDFs for local businesses.",
                    company="Metro Print Studio",
                    location="Pune",
                    salary="₹24,000 - ₹30,000/month",
                    experience="1-3 years",
                    required_skills="Canva, CorelDraw, Print Production, Customer Service",
                    employment_type="Full-time",
                    status="Active",
                ),
                Job(
                    merchant_id=metro_print.merchant_id,
                    title="Delivery & Dispatch Coordinator",
                    role_category="Logistics",
                    description="Coordinate local courier dispatches and verify order invoices.",
                    company="Metro Print Studio",
                    location="Mumbai",
                    salary="₹18,000 - ₹22,000/month",
                    experience="0-1 years",
                    required_skills="Inventory, Route Planning, Communication",
                    employment_type="Part-time",
                    status="Active",
                ),
            ]
        )

        # 4. Candidate: Ravi Kumar (ravi@bb.com / ravi123)
        ravi_user = User(
            full_name="Ravi Kumar",
            email="ravi@bb.com",
            password_hash=hash_password("ravi123"),
            role="candidate",
            is_active=True,
        )
        db.add(ravi_user)
        db.flush()

        ravi_profile = Candidate(
            user_id=ravi_user.user_id,
            phone="9123456780",
            location="Bengaluru",
            education="B.Com, Bangalore University",
            skills="Coffee Making, POS Billing, Customer Service, Inventory",
            experience="1-3 years",
        )
        db.add(ravi_profile)
        db.flush()

        # 1 Application for Ravi
        db.add(
            Application(
                job_id=job_barista.job_id,
                candidate_id=ravi_profile.candidate_id,
                status="Under Review",
                applied_at=now - timedelta(hours=5),
                created_at=now - timedelta(hours=5),
            )
        )

        db.commit()
        print("Seeded BizBridge database successfully!")
        print("  Admin:     admin@bb.com / admin123")
        print("  Merchant:  shop@bb.com  / shop123  (Sunrise Cafe, code BB-1001)")
        print("  Candidate: ravi@bb.com  / ravi123")
    finally:
        db.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Seed BizBridge database")
    parser.add_argument("--reset", action="store_true", help="Drop and recreate tables before seeding")
    args = parser.parse_args()
    seed_data(reset=args.reset)
