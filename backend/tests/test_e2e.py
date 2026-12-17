import os
import tempfile
import uuid

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.auth import hash_password
from app.database import Base, get_db
from app.main import app
from app.models import User


@pytest.fixture(scope="module")
def client():
    fd, db_path = tempfile.mkstemp(suffix=".db")
    os.close(fd)
    test_url = f"sqlite:///{db_path}"
    test_engine = create_engine(test_url, connect_args={"check_same_thread": False})
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)
    Base.metadata.create_all(bind=test_engine)

    # Create an admin user in the isolated test DB
    db = TestingSessionLocal()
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

    def override_get_db():
        db_sess = TestingSessionLocal()
        try:
            yield db_sess
        finally:
            db_sess.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()
    test_engine.dispose()
    if os.path.exists(db_path):
        os.remove(db_path)


def test_acceptance_checklist_end_to_end(client: TestClient):
    # 1. Merchant registers, gets unique code & QR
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
    merch_data = merch_res.json()
    merch_token = merch_data["access_token"]
    merch_user_id = merch_data["user"]["user_id"]
    payment_code = merch_data["user"]["merchant"]["payment_code"]
    assert payment_code.startswith("BB-")
    assert merch_data["user"]["merchant"]["qr_text"] == f"BIZBRIDGE:{payment_code}"

    # Verify QR endpoint returns PNG
    qr_res = client.get("/merchant/qr", headers={"Authorization": f"Bearer {merch_token}"})
    assert qr_res.status_code == 200
    assert qr_res.headers["content-type"] == "image/png"

    # Merchant posts a job
    job_res = client.post(
        "/merchant/jobs",
        headers={"Authorization": f"Bearer {merch_token}"},
        json={
            "title": "Pastry Chef",
            "role_category": "Hospitality",
            "description": "Bake fresh pastries and cakes daily for morning counter.",
            "location": "Delhi",
            "salary": "25000",
            "experience": "1-3 years",
            "required_skills": "Baking, Pastry, Hygiene",
            "employment_type": "Full-time",
        },
    )
    assert job_res.status_code == 201, job_res.text
    job_id = job_res.json()["job_id"]

    # Merchant edits job & toggles status close/reopen
    edit_res = client.put(
        f"/merchant/jobs/{job_id}",
        headers={"Authorization": f"Bearer {merch_token}"},
        json={"salary": "28000"},
    )
    assert edit_res.status_code == 200
    assert edit_res.json()["salary"] == "28000"

    close_res = client.patch(
        f"/merchant/jobs/{job_id}/status",
        headers={"Authorization": f"Bearer {merch_token}"},
        json={"status": "Closed"},
    )
    assert close_res.status_code == 200
    assert close_res.json()["status"] == "Closed"

    reopen_res = client.patch(
        f"/merchant/jobs/{job_id}/status",
        headers={"Authorization": f"Bearer {merch_token}"},
        json={"status": "Active"},
    )
    assert reopen_res.status_code == 200
    assert reopen_res.json()["status"] == "Active"

    # Second merchant cannot edit first merchant's job (ownership check)
    merch2_res = client.post(
        "/auth/register",
        json={
            "full_name": "Bob Singh",
            "email": "bob@shop.com",
            "password": "password123",
            "role": "merchant",
            "business_name": "Bob Electronics",
            "phone": "9111222333",
            "address": "99 Main Road",
            "category": "Electronics",
        },
    )
    assert merch2_res.status_code == 201
    merch2_token = merch2_res.json()["access_token"]
    assert (
        client.put(
            f"/merchant/jobs/{job_id}",
            headers={"Authorization": f"Bearer {merch2_token}"},
            json={"salary": "1000"},
        ).status_code
        == 403
    )

    # 2. Candidate registers, tries to apply before completing profile -> blocked
    cand_res = client.post(
        "/auth/register",
        json={
            "full_name": "Karan Mehta",
            "email": "karan@test.com",
            "password": "password123",
            "role": "candidate",
        },
    )
    assert cand_res.status_code == 201
    cand_token = cand_res.json()["access_token"]

    incomplete_apply = client.post(
        f"/jobs/{job_id}/apply",
        headers={"Authorization": f"Bearer {cand_token}"},
    )
    assert incomplete_apply.status_code == 400

    # Candidate completes profile
    prof_res = client.put(
        "/candidate/profile",
        headers={"Authorization": f"Bearer {cand_token}"},
        json={
            "phone": "9000011111",
            "location": "Delhi",
            "education": "Culinary Diploma",
            "skills": "Baking, Hygiene",
            "experience": "1-3 years",
        },
    )
    assert prof_res.status_code == 200
    assert prof_res.json()["is_profile_complete"] is True

    # Candidate filters jobs by location/role/experience & checks match %
    filtered = client.get(
        "/jobs",
        params={"location": "Delhi", "role": "Hospitality", "experience": "1-3"},
        headers={"Authorization": f"Bearer {cand_token}"},
    )
    assert filtered.status_code == 200
    jobs_list = filtered.json()
    assert len(jobs_list) == 1
    assert jobs_list[0]["match_percentage"] == 67  # 2 of 3 skills match

    # Candidate applies -> succeeds
    apply_res = client.post(
        f"/jobs/{job_id}/apply",
        headers={"Authorization": f"Bearer {cand_token}"},
    )
    assert apply_res.status_code == 201
    app_id = apply_res.json()["application_id"]
    assert apply_res.json()["status"] == "Applied"

    # Duplicate apply -> blocked (409)
    dup_apply = client.post(
        f"/jobs/{job_id}/apply",
        headers={"Authorization": f"Bearer {cand_token}"},
    )
    assert dup_apply.status_code == 409

    # Merchant updates applicant status
    status_res = client.patch(
        f"/merchant/applications/{app_id}/status",
        headers={"Authorization": f"Bearer {merch_token}"},
        json={"status": "Shortlisted"},
    )
    assert status_res.status_code == 200
    assert status_res.json()["status"] == "Shortlisted"

    # Second merchant cannot update first merchant's application
    assert (
        client.patch(
            f"/merchant/applications/{app_id}/status",
            headers={"Authorization": f"Bearer {merch2_token}"},
            json={"status": "Rejected"},
        ).status_code
        == 403
    )

    # Candidate sees updated status
    my_apps = client.get(
        "/candidate/applications",
        headers={"Authorization": f"Bearer {cand_token}"},
    )
    assert my_apps.status_code == 200
    assert my_apps.json()[0]["status"] == "Shortlisted"

    # 3. Customer pays via code and via QR text
    lookup_code = client.get(f"/pay/lookup/{payment_code}")
    assert lookup_code.status_code == 200
    assert lookup_code.json()["business_name"] == "Asha Bakehouse"

    lookup_qr = client.get(f"/pay/lookup/BIZBRIDGE:{payment_code}")
    assert lookup_qr.status_code == 200
    assert lookup_qr.json()["payment_code"] == payment_code

    # Amount out of bounds -> 422
    assert (
        client.post(
            f"/pay/{payment_code}",
            json={"amount": 0, "idempotency_key": f"idem-{uuid.uuid4()}"},
        ).status_code
        == 422
    )
    assert (
        client.post(
            f"/pay/{payment_code}",
            json={"amount": 250000, "idempotency_key": f"idem-{uuid.uuid4()}"},
        ).status_code
        == 422
    )

    idem_1 = f"idem-{uuid.uuid4()}"
    pay_res = client.post(
        f"/pay/{payment_code}",
        json={"amount": 250, "customer_ref": "Walk-in", "idempotency_key": idem_1},
    )
    assert pay_res.status_code == 201
    receipt_num = pay_res.json()["receipt_number"]
    assert pay_res.json()["amount"] == 250.0
    assert len(pay_res.json()["active_jobs"]) == 1

    # Double-submit payment blocked (409)
    dup_pay = client.post(
        f"/pay/{payment_code}",
        json={"amount": 250, "customer_ref": "Walk-in", "idempotency_key": idem_1},
    )
    assert dup_pay.status_code == 409

    # Pay via QR text directly
    idem_2 = f"idem-{uuid.uuid4()}"
    pay_qr = client.post(
        f"/pay/BIZBRIDGE:{payment_code}",
        json={"amount": 100, "customer_ref": "QR scan", "idempotency_key": idem_2},
    )
    assert pay_qr.status_code == 201

    # Public receipt lookup works
    rcpt_res = client.get(f"/receipts/{receipt_num}")
    assert rcpt_res.status_code == 200
    assert rcpt_res.json()["merchant"]["business_name"] == "Asha Bakehouse"

    # Merchant dashboard shows today's total update
    dash_res = client.get("/merchant/dashboard", headers={"Authorization": f"Bearer {merch_token}"})
    assert dash_res.status_code == 200
    dash = dash_res.json()
    assert dash["today_payments_count"] == 2
    assert dash["today_payments_total"] == 350.0
    assert len(dash["seven_day_totals"]) == 7

    # 4. Candidate cannot call merchant or admin endpoints
    assert client.get("/merchant/dashboard", headers={"Authorization": f"Bearer {cand_token}"}).status_code == 403
    assert (
        client.post(
            "/merchant/jobs",
            headers={"Authorization": f"Bearer {cand_token}"},
            json={
                "title": "X",
                "role_category": "X",
                "description": "Long enough description",
                "location": "X",
                "salary": "10",
                "experience": "0",
                "required_skills": "A, B",
                "employment_type": "Full-time",
            },
        ).status_code
        == 403
    )
    assert client.get("/admin/stats", headers={"Authorization": f"Bearer {cand_token}"}).status_code == 403
    assert client.get("/admin/users", headers={"Authorization": f"Bearer {merch_token}"}).status_code == 403

    # 5. Admin flows
    admin_login = client.post("/auth/login", json={"email": "admin@bb.com", "password": "admin123"})
    assert admin_login.status_code == 200
    admin_token = admin_login.json()["access_token"]

    stats_res = client.get("/admin/stats", headers={"Authorization": f"Bearer {admin_token}"})
    assert stats_res.status_code == 200
    assert stats_res.json()["total_merchants"] == 2
    assert stats_res.json()["total_transactions"] == 2

    assert client.get("/admin/users", headers={"Authorization": f"Bearer {admin_token}"}).status_code == 200
    assert client.get("/admin/jobs", headers={"Authorization": f"Bearer {admin_token}"}).status_code == 200
    assert client.get("/admin/applications", headers={"Authorization": f"Bearer {admin_token}"}).status_code == 200
    assert client.get("/admin/transactions", headers={"Authorization": f"Bearer {admin_token}"}).status_code == 200

    # Suspend merchant -> login blocked; restore -> login succeeds
    susp = client.patch(
        f"/admin/users/{merch_user_id}/active",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={"is_active": False},
    )
    assert susp.status_code == 200
    assert susp.json()["is_active"] is False
    assert (
        client.post("/auth/login", json={"email": "asha@cafe.com", "password": "password123"}).status_code == 403
    )

    rest = client.patch(
        f"/admin/users/{merch_user_id}/active",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={"is_active": True},
    )
    assert rest.status_code == 200
    assert rest.json()["is_active"] is True
    assert (
        client.post("/auth/login", json={"email": "asha@cafe.com", "password": "password123"}).status_code == 200
    )
