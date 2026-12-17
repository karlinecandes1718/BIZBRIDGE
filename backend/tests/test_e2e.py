import os
import tempfile
import uuid

# Force isolated temporary SQLite DB for tests before importing app
_fd, _test_db_path = tempfile.mkstemp(suffix=".db")
os.close(_fd)
os.environ["DATABASE_URL"] = f"sqlite:///{_test_db_path}"

import pytest
from fastapi.testclient import TestClient

from app.auth import hash_password
from app.database import Base, SessionLocal, engine
from app.main import app
from app.models import User


@pytest.fixture(scope="module")
def client():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    db.add(
        User(
            full_name="Test Admin",
            email="admin@bb.com",
            password_hash=hash_password("admin123"),
            role="admin",
            is_active=True,
        )
    )
    db.commit()
    db.close()

    with TestClient(app) as c:
        yield c

    engine.dispose()
    if os.path.exists(_test_db_path):
        os.remove(_test_db_path)


def test_full_upgraded_acceptance_checklist(client: TestClient):
    # 1. Merchant registers -> gets unique code, UPI ID, QR PNG & poster
    merch_res = client.post(
        "/auth/register",
        json={
            "full_name": "Asha Verma",
            "email": "asha@cafe.com",
            "password": "password123",
            "role": "merchant",
            "business_name": "Asha Bakehouse",
            "phone": "9988776655",
            "address": "12 Park Street",
            "category": "Bakery",
        },
    )
    assert merch_res.status_code == 201, merch_res.text
    merch_user = merch_res.json()["user"]
    merch_token = merch_res.json()["access_token"]
    payment_code = merch_user["merchant"]["payment_code"]
    upi_id = merch_user["merchant"]["upi_id"]
    assert payment_code.startswith("BB-")
    assert upi_id == "ashabakehouse@bizpay"

    assert client.get("/merchant/qr", headers={"Authorization": f"Bearer {merch_token}"}).status_code == 200
    assert client.get("/merchant/qr/poster", headers={"Authorization": f"Bearer {merch_token}"}).status_code == 200

    # Merchant posts a Full-time job AND an Internship with stipend & duration
    job_res = client.post(
        "/merchant/jobs",
        headers={"Authorization": f"Bearer {merch_token}"},
        json={
            "title": "Pastry Chef",
            "role_category": "Hospitality",
            "description": "Bake fresh pastries and cakes daily for morning counter.",
            "location": "Delhi",
            "job_type": "Full-time",
            "salary_min": 22000,
            "salary_max": 28000,
            "salary_period": "month",
            "fresher_friendly": False,
            "experience": "1-3 years",
            "required_skills": "Baking, Pastry, Hygiene",
        },
    )
    assert job_res.status_code == 201, job_res.text

    intern_res = client.post(
        "/merchant/jobs",
        headers={"Authorization": f"Bearer {merch_token}"},
        json={
            "title": "Bakery Operations Intern",
            "role_category": "Operations",
            "description": "Assist with morning inventory, billing, and customer service.",
            "location": "Delhi",
            "job_type": "Internship",
            "salary_min": 8000,
            "salary_max": 10000,
            "salary_period": "month",
            "duration_months": 3,
            "fresher_friendly": True,
            "experience": "Fresher",
            "required_skills": "Baking, Hygiene, POS Billing",
        },
    )
    assert intern_res.status_code == 201, intern_res.text
    intern_data = intern_res.json()
    intern_id = intern_data["job_id"]
    assert "Stipend" in intern_data["salary_display"]
    assert "3 months" in intern_data["salary_display"]

    # 2. Candidate registers (Fresher looking for Internship), completes profile, filters Internships
    cand_res = client.post(
        "/auth/register",
        json={
            "full_name": "Karan Mehta",
            "email": "karan@test.com",
            "password": "password123",
            "role": "candidate",
            "experience_level": "Fresher",
            "looking_for": "Internship",
        },
    )
    assert cand_res.status_code == 201
    cand_token = cand_res.json()["access_token"]

    assert client.post(f"/jobs/{intern_id}/apply", headers={"Authorization": f"Bearer {cand_token}"}).status_code == 400

    prof_res = client.put(
        "/candidate/profile",
        headers={"Authorization": f"Bearer {cand_token}"},
        json={
            "phone": "9000011111",
            "location": "Delhi",
            "education": "Culinary Diploma",
            "skills": "Baking, Hygiene",
            "experience_level": "Fresher",
            "looking_for": "Internship",
        },
    )
    assert prof_res.status_code == 200
    assert prof_res.json()["is_profile_complete"] is True

    filtered_interns = client.get(
        "/jobs",
        params={"job_type": "Internship", "fresher_friendly": "true", "salary_min": 5000, "salary_max": 12000},
        headers={"Authorization": f"Bearer {cand_token}"},
    )
    assert filtered_interns.status_code == 200
    assert len(filtered_interns.json()) == 1
    assert filtered_interns.json()[0]["job_id"] == intern_id
    assert filtered_interns.json()[0]["match_percentage"] == 67

    apply_res = client.post(f"/jobs/{intern_id}/apply", headers={"Authorization": f"Bearer {cand_token}"})
    assert apply_res.status_code == 201
    app_id = apply_res.json()["application_id"]
    assert client.post(f"/jobs/{intern_id}/apply", headers={"Authorization": f"Bearer {cand_token}"}).status_code == 409

    # 3. Live WebSocket for Candidate Notification when Merchant updates status
    with client.websocket_connect(f"/ws/candidate?token={cand_token}") as cand_ws:
        conn_msg = cand_ws.receive_json()
        assert conn_msg["type"] == "connected"

        status_res = client.patch(
            f"/merchant/applications/{app_id}/status",
            headers={"Authorization": f"Bearer {merch_token}"},
            json={"status": "Shortlisted"},
        )
        assert status_res.status_code == 200
        assert status_res.json()["status"] == "Shortlisted"

        ws_notif = cand_ws.receive_json()
        assert ws_notif["type"] == "application_status"
        assert ws_notif["status"] == "Shortlisted"

    notifs = client.get("/notifications", headers={"Authorization": f"Bearer {cand_token}"}).json()
    assert len(notifs) == 1
    assert notifs[0]["is_read"] is False
    read_res = client.patch(
        f"/notifications/{notifs[0]['notification_id']}/read",
        headers={"Authorization": f"Bearer {cand_token}"},
    )
    assert read_res.status_code == 200
    assert read_res.json()["is_read"] is True

    # 4. Live WebSocket for Merchant Payment Alerts + Failed .99 payment + Idempotency
    lookup = client.get(f"/pay/lookup/{upi_id}")
    assert lookup.status_code == 200
    assert lookup.json()["payment_code"] == payment_code

    with client.websocket_connect(f"/ws/merchant?token={merch_token}") as merch_ws:
        conn_msg = merch_ws.receive_json()
        assert conn_msg["type"] == "connected"

        idem_1 = f"idem-{uuid.uuid4()}"
        pay_ok = client.post(
            f"/pay/{payment_code}",
            json={
                "amount": 250,
                "payer_name": "Karan",
                "payer_upi_id": "karan@okicici",
                "payment_method": "UPI",
                "idempotency_key": idem_1,
            },
        )
        assert pay_ok.status_code == 201
        pay_data = pay_ok.json()
        assert pay_data["status"] == "Successful"
        assert len(pay_data["utr_number"]) == 12
        assert len(pay_data["active_jobs"]) == 2
        receipt_num = pay_data["receipt_number"]

        ws_pay = merch_ws.receive_json()
        assert ws_pay["type"] == "payment_received"
        assert ws_pay["amount"] == 250.0
        assert ws_pay["payer_name"] == "Karan"
        assert ws_pay["today_count"] == 1
        assert ws_pay["today_total"] == 250.0

        assert (
            client.post(
                f"/pay/{payment_code}",
                json={"amount": 250, "payer_name": "Karan", "payment_method": "UPI", "idempotency_key": idem_1},
            ).status_code
            == 409
        )

    # Failed payment (.99) -> recorded as Failed, NOT counted in totals
    pay_fail = client.post(
        f"/pay/{payment_code}",
        json={
            "amount": 100.99,
            "payer_name": "Test Fail",
            "payment_method": "UPI",
            "idempotency_key": f"idem-{uuid.uuid4()}",
        },
    )
    assert pay_fail.status_code == 201
    assert pay_fail.json()["status"] == "Failed"
    assert pay_fail.json()["receipt_number"] is None

    dash = client.get("/merchant/dashboard", headers={"Authorization": f"Bearer {merch_token}"}).json()
    assert dash["today_payments_count"] == 1
    assert dash["today_payments_total"] == 250.0

    rcpt = client.get(f"/receipts/{receipt_num}")
    assert rcpt.status_code == 200
    assert len(rcpt.json()["active_jobs"]) == 2

    # RBAC checks
    assert client.get("/merchant/dashboard", headers={"Authorization": f"Bearer {cand_token}"}).status_code == 403
    assert client.get("/admin/stats", headers={"Authorization": f"Bearer {cand_token}"}).status_code == 403
