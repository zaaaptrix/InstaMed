import re
import uuid

from sqlalchemy import delete

from app.db.session import SessionLocal
from app.models import User


def _unique_email(prefix: str) -> str:
    return f"{prefix}_{uuid.uuid4().hex[:8]}@instamed.app"


def test_health_endpoints(client):
    assert client.get("/health").status_code == 200
    r_db = client.get("/health/db")
    assert r_db.status_code == 200
    data = r_db.json()
    assert "postgis" in data["extensions"]
    assert "pg_trgm" in data["extensions"]


def test_signup_login_me_and_reset_flow(client, capsys):
    email = _unique_email("pytest_auth")
    try:
        # Signup
        r = client.post(
            "/auth/signup",
            json={
                "role": "customer",
                "name": "Pytest User",
                "email": email,
                "password": "Password123!",
            },
        )
        assert r.status_code == 201
        token = r.json()["access_token"]
        assert "password_hash" not in r.json()["user"]

        # Case-insensitive duplicate blocked
        r_dup = client.post(
            "/auth/signup",
            json={
                "role": "customer",
                "name": "Dup",
                "email": email.upper(),
                "password": "Password123!",
            },
        )
        assert r_dup.status_code == 409

        # /auth/me checks
        assert client.get("/auth/me").status_code == 401
        assert (
            client.get(
                "/auth/me", headers={"Authorization": "Bearer not-a-token"}
            ).status_code
            == 401
        )
        r_me = client.get("/auth/me", headers={"Authorization": f"Bearer {token}"})
        assert r_me.status_code == 200
        assert r_me.json()["email"] == email

        # Forgot password (no email leak)
        r_unk = client.post(
            "/auth/forgot-password", json={"email": "nobody@instamed.app"}
        )
        r_known = client.post("/auth/forgot-password", json={"email": email})
        assert r_unk.status_code == 200 and r_known.status_code == 200
        assert r_unk.json() == r_known.json()

        captured = capsys.readouterr().out
        match = re.search(r"reset-password\?token=([A-Za-z0-9_-]+)", captured)
        assert match, "Expected dev password reset link to be logged"
        reset_token = match.group(1)

        # Reset password succeeds once, then token cannot be reused
        assert (
            client.post(
                "/auth/reset-password",
                json={"token": reset_token, "new_password": "NewPassword456!"},
            ).status_code
            == 200
        )
        assert (
            client.post(
                "/auth/login", json={"email": email, "password": "Password123!"}
            ).status_code
            == 401
        )
        assert (
            client.post(
                "/auth/login", json={"email": email, "password": "NewPassword456!"}
            ).status_code
            == 200
        )
        assert (
            client.post(
                "/auth/reset-password",
                json={"token": reset_token, "new_password": "AnotherPassword7!"},
            ).status_code
            == 400
        )
    finally:
        with SessionLocal() as db:
            db.execute(delete(User).where(User.email == email))
            db.commit()
