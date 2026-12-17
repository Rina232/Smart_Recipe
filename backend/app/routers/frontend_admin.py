"""Read-only cookie-authenticated dashboard API matching frontend types.ts."""
from datetime import datetime, timezone
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Activity, Chat, Message, User, utc_now
from app.routers.admin import (
    count_active_users, count_chats, count_messages, count_users,
    percent_change, registered_user, user_metrics,
)
from app.routers.frontend_auth import _allowed_origin, current_cookie_admin

router = APIRouter(prefix="/api", tags=["Frontend Admin"])
PAGE_SIZE = 10


def iso(ts: int) -> str:
    return datetime.fromtimestamp(ts, timezone.utc).isoformat()


def span(days: int) -> tuple[int, int, int]:
    now = utc_now() + 1
    seconds = days * 86400
    return now, now - seconds, now - 2 * seconds


def pct(current: int, previous: int) -> float:
    # Frontend contract requires a number (not null). When previous=0,
    # percentage is mathematically undefined; choose 0 for UI display.
    return percent_change(current, previous) or 0.0


class UserId(BaseModel):
    user_id: int = Field(gt=0)


class UserChatsRequest(UserId):
    last_chat_id: int = Field(ge=0)


class TimeSpan(BaseModel):
    time_span: int = Field(ge=1, le=365)


class SortFilters(BaseModel):
    name: Literal["asc", "desc", "off"]
    chats_total: Literal["asc", "desc", "off"]
    active_chats: Literal["asc", "desc", "off"]
    messages_total: Literal["asc", "desc", "off"]
    messages_period: Literal["asc", "desc", "off"]
    last_activity: Literal["asc", "desc", "off"]


class UserStatsRequest(TimeSpan):
    filters: SortFilters
    last_user_id: int = Field(ge=0)
    query: str = Field(default="", max_length=100)


def _all_registered(db: Session) -> list[User]:
    return db.scalars(select(User).where(User.is_guest.is_(False)).order_by(User.id)).all()


@router.post("/get-user-details")
def get_user_details(
    body: UserId,
    request: Request,
    _admin: User = Depends(current_cookie_admin),
    db: Session = Depends(get_db),
):
    _allowed_origin(request)
    user = registered_user(db, body.user_id)
    metrics = user_metrics(db, user)
    activities = db.scalars(
        select(Activity).where(Activity.user_id == user.id)
        .order_by(Activity.created_at.desc(), Activity.id.desc()).limit(10)
    ).all()
    return {
        "user_id": user.id,
        "name": user.display_name,
        "role": user.role,
        "join_date": iso(user.created_at),
        "last_activity": iso(user.last_active_at),
        "chats_total": metrics.total_chats,
        "active_chats": metrics.active_chats,
        "messages_total": metrics.total_messages,
        "messages_weekly": metrics.messages_in_period,
        "last_activity_records": [f"{iso(a.created_at)} — {a.details or a.action}" for a in activities],
    }


@router.post("/get-user-chat-list")
def get_user_chat_list(
    body: UserChatsRequest,
    request: Request,
    _admin: User = Depends(current_cookie_admin),
    db: Session = Depends(get_db),
):
    _allowed_origin(request)
    registered_user(db, body.user_id)
    base = select(Chat).where(Chat.user_id == body.user_id)
    total = db.scalar(select(func.count()).select_from(Chat).where(Chat.user_id == body.user_id)) or 0
    if body.last_chat_id:
        base = base.where(Chat.id < body.last_chat_id)
    rows = db.scalars(base.order_by(Chat.id.desc()).limit(PAGE_SIZE)).all()
    return {
        "chats": [
            {
                "chat_id": chat.id,
                "name": chat.title,
                "created_at": iso(chat.created_at),
                "last_activity": iso(chat.updated_at),
                "messages": db.scalar(select(func.count()).select_from(Message).where(Message.chat_id == chat.id)) or 0,
                "status": "deleted" if chat.is_deleted else "active",
            }
            for chat in rows
        ],
        "records_total": total,
    }


@router.post("/get-global-user-stats")
def get_global_user_stats(
    request: Request,
    _admin: User = Depends(current_cookie_admin),
    db: Session = Depends(get_db),
):
    _allowed_origin(request)
    now, since, _ = span(7)
    total = count_users(db)
    created = count_users(db, since, now)
    growth = pct(total, total - created)
    # The current Vue API client expects {count, growth}.
    # Keep the older {user_count, growth_percent} names for API compatibility.
    return {
        "user_count": total,
        "growth_percent": growth,
        "count": total,
        "growth": growth,
    }


@router.post("/get-timed-global-stats")
def get_timed_global_stats(
    body: TimeSpan,
    request: Request,
    _admin: User = Depends(current_cookie_admin),
    db: Session = Depends(get_db),
):
    _allowed_origin(request)
    now, since, previous = span(body.time_span)

    def stat(fn):
        current = fn(db, since, now)
        prior = fn(db, previous, since)
        return {"count": current, "growth": pct(current, prior)}

    return {
        "active_user_stats": stat(count_active_users),
        "new_chat_stats": stat(count_chats),
        "new_message_stats": stat(count_messages),
    }


@router.post("/get-timed-user-stats")
def get_timed_user_stats(
    body: UserStatsRequest,
    request: Request,
    _admin: User = Depends(current_cookie_admin),
    db: Session = Depends(get_db),
):
    _allowed_origin(request)
    search = body.query.strip().casefold()
    users = [
        u for u in _all_registered(db)
        if search in u.display_name.casefold() or (u.username and search in u.username.casefold())
    ]
    now, since, _ = span(body.time_span)
    records = []
    for user in users:
        ids = select(Chat.id).where(Chat.user_id == user.id)
        records.append({
            "user_id": user.id,
            "name": user.display_name,
            "chats_total": db.scalar(select(func.count()).select_from(Chat).where(Chat.user_id == user.id)) or 0,
            "active_chats": db.scalar(select(func.count()).select_from(Chat).where(Chat.user_id == user.id, Chat.is_deleted.is_(False))) or 0,
            "messages_total": db.scalar(select(func.count()).select_from(Message).where(Message.chat_id.in_(ids))) or 0,
            "messages_period": db.scalar(select(func.count()).select_from(Message).where(Message.chat_id.in_(ids), Message.created_at >= since, Message.created_at < now)) or 0,
            "last_activity": iso(user.last_active_at),
        })
    # Stable multi-key ordering; the first non-off filter has top priority.
    order = [
        (key, direction)
        for key, direction in body.filters.model_dump().items()
        if direction != "off"
    ]
    for key, direction in reversed(order):
        records.sort(key=lambda r: r[key].casefold() if key == "name" else r[key], reverse=direction == "desc")
    if body.last_user_id:
        start = next((i + 1 for i, row in enumerate(records) if row["user_id"] == body.last_user_id), len(records))
    else:
        start = 0
    return {"records": records[start:start + PAGE_SIZE], "records_total": len(records)}
