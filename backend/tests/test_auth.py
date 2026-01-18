from sqlalchemy import select

from app.core.security import verify_password
from app.models.user import User


def test_signup_success_returns_token(client):
    response = client.post(
        "/api/auth/signup",
        json={"name": "Alice", "email": "alice@example.com", "password": "StrongPass123"},
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data
    assert isinstance(data["access_token"], str)


def test_signup_duplicate_email_rejected(client):
    client.post(
        "/api/auth/signup",
        json={"name": "Bob", "email": "dup@example.com", "password": "StrongPass123"},
    )
    response = client.post(
        "/api/auth/signup",
        json={"name": "Bob2", "email": "dup@example.com", "password": "StrongPass123"},
    )
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "email_taken"


def test_login_success_returns_token(client):
    client.post(
        "/api/auth/signup",
        json={"name": "Carol", "email": "carol@example.com", "password": "StrongPass123"},
    )
    response = client.post(
        "/api/auth/login",
        json={"email": "carol@example.com", "password": "StrongPass123"},
    )
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data


def test_login_invalid_credentials_rejected(client):
    client.post(
        "/api/auth/signup",
        json={"name": "Dan", "email": "dan@example.com", "password": "StrongPass123"},
    )
    response = client.post(
        "/api/auth/login",
        json={"email": "dan@example.com", "password": "WrongPass123"},
    )
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "invalid_credentials"


def test_me_requires_auth(client):
    response = client.get("/api/me")
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "auth_missing"


def test_me_returns_profile(client):
    signup = client.post(
        "/api/auth/signup",
        json={"name": "Eve", "email": "eve@example.com", "password": "StrongPass123"},
    )
    token = signup.json()["access_token"]
    response = client.get("/api/me", headers={"Authorization": f"Bearer {token}"})
    assert response.status_code == 200
    profile = response.json()
    assert profile["email"] == "eve@example.com"
    assert profile["name"] == "Eve"
    assert "created_at" in profile


def test_password_hashing_stored(db_session, client):
    client.post(
        "/api/auth/signup",
        json={"name": "Frank", "email": "frank@example.com", "password": "StrongPass123"},
    )
    user = db_session.execute(select(User).where(User.email == "frank@example.com")).scalar_one()
    assert user.password_hash != "StrongPass123"
    assert verify_password("StrongPass123", user.password_hash) is True
    assert verify_password("WrongPass123", user.password_hash) is False
