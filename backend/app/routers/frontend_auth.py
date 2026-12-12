"""Cookie-based authentication API used by the Vue frontend (types.ts).

The legacy bearer endpoints under /auth remain unchanged for Swagger and tests.
"""
import os
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from pydantic import AliasChoices, BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.auth_security import token_digest
from app.database import get_db
from app.helpers import record_activity
from app.models import AuthSession, User, utc_now
from app.routers import auth as legacy_auth
from app.schemas import LoginRequest, RegisterRequest

router = APIRouter(prefix="/api", tags=["Frontend Auth"])
COOKIE_NAME = "user_cookie"


class ApiRegisterRequest(RegisterRequest):
    """Use frontend names while keeping existing registration validation."""
    username: str = Field(alias="login", min_length=3, max_length=30, pattern=r"^[A-Za-z0-9_-]+$")
    display_name: str = Field(validation_alias=AliasChoices("name", "nickname"), min_length=3, max_length=30)


class ApiLoginRequest(LoginRequest):
    username: str = Field(alias="login")


class ApiAuthResponse(BaseModel):
    name: str
    role: Literal["guest", "user", "admin"]


def _cookie_secure() -> bool:
    # For local HTTP leave false; on production HTTPS set SMART_RECIPE_COOKIE_SECURE=true.
    return os.getenv("SMART_RECIPE_COOKIE_SECURE", "false").lower() in ("true", "1", "yes")


def _allowed_origin(request: Request) -> None:
    """Reject unsafe cookie-auth requests from unrelated browser origins."""
    origin = request.headers.get("origin")
    if not origin:
        return
    configured = os.getenv(
        "SMART_RECIPE_CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173,http://127.0.0.1:4173"
    )
    allowed = {value.strip() for value in configured.split(",") if value.strip()}
    # Swagger on the same origin as the backend is permitted as well.
    backend_origin = f"{request.url.scheme}://{request.url.netloc}"
    if origin not in allowed and origin != backend_origin:
        raise HTTPException(status_code=403, detail="Недопустимый источник запроса")


def _issue_cookie(response: Response, token: str, expires_at: int) -> None:
    response.set_cookie(
        key=COOKIE_NAME,
        value=token,
        httponly=True,
        secure=_cookie_secure(),
        samesite="lax",
        path="/",
        max_age=max(0, expires_at - utc_now()),
    )


def current_cookie_user(request: Request, db: Session = Depends(get_db)) -> User:
    """Dependency for subsequent frontend /api chat and admin endpoints."""
    token = request.cookies.get(COOKIE_NAME)
    if not token:
        raise HTTPException(status_code=401, detail="Требуется вход в приложение")
    session = db.scalar(select(AuthSession).where(AuthSession.token_hash == token_digest(token)))
    if session is None or session.expires_at <= utc_now():
        raise HTTPException(status_code=401, detail="Сессия истекла или недействительна")
    user = db.get(User, session.user_id)
    if user is None or user.is_guest:
        raise HTTPException(status_code=401, detail="Требуется вход в приложение")
    return user


def current_cookie_admin(user: User = Depends(current_cookie_user)) -> User:
    if user.role != "admin":
        raise HTTPException(status_code=403, detail="Доступно только администратору")
    return user


@router.post("/register", response_model=ApiAuthResponse, status_code=201)
def api_register(
    body: ApiRegisterRequest,
    response: Response,
    request: Request,
    db: Session = Depends(get_db),
):
    _allowed_origin(request)
    result = legacy_auth.register(
        RegisterRequest(username=body.username, display_name=body.display_name, password=body.password),
        db=db,
    )
    _issue_cookie(response, result.access_token, result.expires_at)
    return ApiAuthResponse(name=result.user.display_name, role=result.user.role)


@router.post("/login", response_model=ApiAuthResponse)
def api_login(
    body: ApiLoginRequest,
    response: Response,
    request: Request,
    db: Session = Depends(get_db),
):
    _allowed_origin(request)
    result = legacy_auth.login(LoginRequest(username=body.username, password=body.password), db=db)
    _issue_cookie(response, result.access_token, result.expires_at)
    return ApiAuthResponse(name=result.user.display_name, role=result.user.role)


@router.post("/logout", status_code=204)
def api_logout(
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    _allowed_origin(request)
    token = request.cookies.get(COOKIE_NAME)
    if token:
        session = db.scalar(select(AuthSession).where(AuthSession.token_hash == token_digest(token)))
        if session is not None:
            user = db.get(User, session.user_id)
            if user is not None:
                record_activity(db, user, "logout", "Выход из аккаунта")
            db.delete(session)
            db.commit()
    response.delete_cookie(key=COOKIE_NAME, path="/", secure=_cookie_secure(), httponly=True, samesite="lax")


@router.get("/me", response_model=ApiAuthResponse)
def api_me(user: User = Depends(current_cookie_user)):
    """Restore the Vue session using only its HttpOnly cookie."""
    return ApiAuthResponse(name=user.display_name, role=user.role)
