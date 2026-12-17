"""Chat management endpoints following the Vue frontend `types.ts` contract.

This module only handles chat metadata. Typed RAG messages and /api/send-message
are intentionally added in the next integration stage.
The existing /chats endpoints remain available without changes.
"""

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.helpers import record_activity
from app.models import Chat, User, utc_now
from app.routers.frontend_auth import _allowed_origin, current_cookie_user
from rag.pipeline import generate_chat_title

router = APIRouter(prefix="/api", tags=["Frontend Chats"])


def require_chat(db: Session, user: User, chat_id: int) -> Chat:
    chat = db.get(Chat, chat_id)
    if chat is None or chat.user_id != user.id or chat.is_deleted:
        raise HTTPException(status_code=404, detail="Чат не найден")
    return chat


def clean_text(value: str) -> str:
    value = value.strip()
    if not value:
        raise ValueError("Текст не может быть пустым")
    return value


class ChatCreateRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)

    @field_validator("message")
    @classmethod
    def nonempty_message(cls, value: str) -> str:
        return clean_text(value)


class ChatCreateResponse(BaseModel):
    chat_id: int
    name: str


class ChatRow(BaseModel):
    chat_id: int
    name: str


class ChatListResponse(BaseModel):
    chats: list[ChatRow]


class ChatRenameRequest(BaseModel):
    chat_id: int = Field(gt=0)
    name: str = Field(min_length=1, max_length=120)

    @field_validator("name")
    @classmethod
    def nonempty_name(cls, value: str) -> str:
        return clean_text(value)


class ChatDeleteRequest(BaseModel):
    chat_id: int = Field(gt=0)


@router.post("/create-chat", response_model=ChatCreateResponse, status_code=201)
def api_create_chat(
    body: ChatCreateRequest,
    request: Request,
    user: User = Depends(current_cookie_user),
    db: Session = Depends(get_db),
):
    _allowed_origin(request)
    # The first message is only used to name the chat here. The frontend calls
    # /api/send-message separately to save it and request the RAG answer.
    title = generate_chat_title(body.message)
    chat = Chat(user_id=user.id, title=title)
    db.add(chat)
    db.flush()
    record_activity(db, user, "create_chat", f"Создан чат №{chat.id}")
    db.commit()
    return ChatCreateResponse(chat_id=chat.id, name=chat.title)


@router.post("/get-chat-list", response_model=ChatListResponse)
def api_get_chat_list(
    user: User = Depends(current_cookie_user),
    db: Session = Depends(get_db),
):
    chats = db.scalars(
        select(Chat)
        .where(Chat.user_id == user.id, Chat.is_deleted.is_(False))
        .order_by(Chat.updated_at.desc(), Chat.id.desc())
    ).all()
    return ChatListResponse(chats=[ChatRow(chat_id=c.id, name=c.title) for c in chats])


@router.post("/rename-chat", response_model=ChatCreateResponse)
def api_rename_chat(
    body: ChatRenameRequest,
    request: Request,
    user: User = Depends(current_cookie_user),
    db: Session = Depends(get_db),
):
    _allowed_origin(request)
    chat = require_chat(db, user, body.chat_id)
    chat.title = body.name
    chat.updated_at = utc_now()
    record_activity(db, user, "rename_chat", f"Переименован чат №{chat.id}")
    db.commit()
    return ChatCreateResponse(chat_id=chat.id, name=chat.title)


@router.post("/delete-chat", response_model=ChatCreateResponse)
def api_delete_chat(
    body: ChatDeleteRequest,
    request: Request,
    user: User = Depends(current_cookie_user),
    db: Session = Depends(get_db),
):
    _allowed_origin(request)
    chat = require_chat(db, user, body.chat_id)
    chat.is_deleted = True
    chat.updated_at = utc_now()
    record_activity(db, user, "delete_chat", f"Удалён чат №{chat.id}")
    db.commit()
    return ChatCreateResponse(chat_id=chat.id, name=chat.title)
