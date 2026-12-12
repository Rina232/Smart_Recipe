"""Cookie authentication routes matching the provided frontend types.ts."""
from sqlalchemy import select

from app.auth_security import token_digest
from app.database import get_db
from app.main import app
from app.models import AuthSession
from app.routers.frontend_auth import COOKIE_NAME, current_cookie_user


def test_api_registration_login_logout(client):
    response = client.post("/api/register", json={
        "login": "FrontendUser", "name": "Тестовый пользователь", "password": "TestPassword123!"
    })
    assert response.status_code == 201, response.text
    assert response.json() == {"name": "Тестовый пользователь", "role": "user"}
    cookie = client.cookies.get(COOKIE_NAME)
    assert cookie and "httponly" in response.headers["set-cookie"].lower()

    db = next(app.dependency_overrides[get_db]())
    session = db.scalar(select(AuthSession).where(AuthSession.token_hash == token_digest(cookie)))
    assert session is not None
    db.close()

    duplicate = client.post("/api/register", json={
        "login": "frontenduser", "nickname": "Тестовый пользователь", "password": "TestPassword123!"
    })
    assert duplicate.status_code == 409

    assert client.post("/api/logout", json={}).status_code == 204
    assert client.cookies.get(COOKIE_NAME) is None

    wrong = client.post("/api/login", json={"login": "frontenduser", "password": "wrong"})
    assert wrong.status_code == 401
    success = client.post("/api/login", json={"login": "FRONTENDUSER", "password": "TestPassword123!"})
    assert success.status_code == 200
    assert success.json() == {"name": "Тестовый пользователь", "role": "user"}
    assert client.cookies.get(COOKIE_NAME)


def test_api_validation_and_origin(client):
    bad = client.post("/api/register", json={"login": "x", "nickname": "Тестовый", "password": "12345678"})
    assert bad.status_code == 422
    reject = client.post("/api/register", headers={"Origin": "https://bad.example"}, json={
        "login": "validuser", "nickname": "Тестовый", "password": "12345678"
    })
    assert reject.status_code == 403


def test_api_cookie_is_not_bearer(client):
    response = client.post("/api/register", json={
        "login": "testguest", "nickname": "Тестовый", "password": "12345678"
    })
    assert response.status_code == 201
    # Existing bearer endpoints remain bearer-only; they do not consume browser cookies.
    assert client.get("/auth/me").status_code == 401


def test_preview_origin_login_and_registration_name(client):
    response = client.post(
        "/api/register",
        headers={"Origin": "http://localhost:4173"},
        json={"login": "previewuser", "name": "Тестовый пользователь", "password": "TestPassword123!"},
    )
    assert response.status_code == 201, response.text
    assert response.json() == {"name": "Тестовый пользователь", "role": "user"}
    assert client.post("/api/logout", headers={"Origin": "http://localhost:4173"}).status_code == 204
    response = client.post(
        "/api/login",
        headers={"Origin": "http://localhost:4173"},
        json={"login": "previewuser", "password": "TestPassword123!"},
    )
    assert response.status_code == 200, response.text
    assert response.json() == {"name": "Тестовый пользователь", "role": "user"}
