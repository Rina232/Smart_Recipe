"""Registered-user chat messages in the Vue types.ts format.

Does not modify Katya's RAG: wraps suggest_recipes/answer_with_recipe.
Existing /chats/... Bearer API stays unchanged.
"""

import json
import logging
import re
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import select
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool

from app.database import get_db
from app.helpers import record_activity
from app.models import Chat, Message, User, utc_now
from app.routers.frontend_auth import _allowed_origin, current_cookie_user
from app.routers.frontend_chats import require_chat
from rag.pipeline import answer_with_recipe, compose_question, get_engine, suggest_recipes

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api", tags=["Frontend Messages & RAG"])
DOC_ID_PATTERN = re.compile(r"D0*([1-9][0-9]*)", re.IGNORECASE)
AMOUNT_PATTERN = re.compile(r"^(\d+(?:[.,]\d+)?)\s+([^\d].*)$", re.UNICODE)


class Nutrition(BaseModel):
    # The current corpus does NOT have nutrition. No invented zero values.
    calorie: float | None = None
    protein: float | None = None
    fat: float | None = None
    carbohydrate: float | None = None


class RecipeOption(BaseModel):
    option_id: int
    name: str
    cooking_time: int | None = None
    nutritional_value: Nutrition | None = None
    image_url: str | None = None


class Ingredient(BaseModel):
    name: str
    quantity: float | None = None
    unit: str
    pluralize: bool = False


class UserMessage(BaseModel):
    sender: Literal["user"] = "user"
    message_id: int
    message: str


class LLMFail(BaseModel):
    sender: Literal["llm"] = "llm"
    response_type: Literal["fail"] = "fail"
    message_id: int
    message: list[str]


class LLMSuggestion(BaseModel):
    sender: Literal["llm"] = "llm"
    response_type: Literal["suggestion"] = "suggestion"
    message_id: int
    message: list[str]
    options: list[RecipeOption]


class LLMRecipe(BaseModel):
    sender: Literal["llm"] = "llm"
    response_type: Literal["recipe"] = "recipe"
    message_id: int
    name: str
    message: list[str]
    cooking_time: int | None = None
    nutritional_value: Nutrition | None = None
    image_url: str | None = None
    ingredient_list: list[Ingredient]


LLMMessage = LLMSuggestion | LLMRecipe | LLMFail
ChatMessage = UserMessage | LLMMessage


class ChatDetailsRequest(BaseModel):
    chat_id: int = Field(gt=0)


class ChatDetailResponse(BaseModel):
    chat_id: int
    name: str
    messages: list[ChatMessage]


class ChatMessageRequest(BaseModel):
    chat_id: int = Field(gt=0)
    content: str = Field(min_length=1, max_length=4000)

    @field_validator("content")
    @classmethod
    def nonblank(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Напишите сообщение")
        return value


class ChatFollowUpRequest(BaseModel):
    chat_id: int = Field(gt=0)
    option_id: int = Field(gt=0)


class ChatMessageResponse(BaseModel):
    message: LLMMessage


def _lines(text: object) -> list[str]:
    if not isinstance(text, str):
        return ["Не удалось сформировать ответ."]
    return [s.strip() for s in text.splitlines() if s.strip()] or ["Не удалось сформировать ответ."]


def _nutrition(card: dict | None) -> Nutrition | None:
    if not card:
        return None
    values = {
        "calorie": card.get("calories_kcal"),
        "protein": card.get("protein_g"),
        "fat": card.get("fat_g"),
        "carbohydrate": card.get("carbs_g"),
    }
    if all(value is None for value in values.values()):
        return None
    try:
        return Nutrition(**values)
    except (ValueError, TypeError):
        logger.exception("Invalid nutrition data from RAG")
        raise HTTPException(status_code=502, detail="Некорректные данные рецепта") from None


def _option_number(doc_id: str) -> int:
    if not isinstance(doc_id, str):
        raise HTTPException(status_code=502, detail="Неверный ID рецепта от RAG")
    match = DOC_ID_PATTERN.fullmatch(doc_id.strip())
    if match is None:
        raise HTTPException(status_code=502, detail="Неверный ID рецепта от RAG")
    return int(match.group(1))


def _option_from_rag(item: dict) -> RecipeOption:
    if not isinstance(item, dict):
        raise HTTPException(status_code=502, detail="Неверный формат предложений RAG")
    card = item.get("recipe")
    if card is not None and not isinstance(card, dict):
        raise HTTPException(status_code=502, detail="Неверный формат карточки RAG")
    try:
        return RecipeOption(
            option_id=_option_number(item.get("id")),
            name=item["title"],
            cooking_time=card.get("cooking_time_minutes") if card else None,
            nutritional_value=_nutrition(card),
            image_url=card.get("image_url") if card else None,
        )
    except (KeyError, ValueError, TypeError):
        logger.exception("Invalid option from RAG")
        raise HTTPException(status_code=502, detail="Неверный формат предложений RAG") from None


def _raw_ingredients(doc) -> list[Ingredient]:
    ingredients = []
    for name, amount in doc.ingredients:
        match = AMOUNT_PATTERN.fullmatch(amount.strip()) if amount else None
        if match:
            quantity = float(match.group(1).replace(",", "."))
            unit = match.group(2).strip()
        else:
            # Unstructured quantities ("по вкусу", "1–2 шт.") cannot be guessed.
            quantity = None
            unit = amount.strip() if amount else ""
        ingredients.append(Ingredient(name=name, quantity=quantity, unit=unit))
    return ingredients


def _stored_message(message: Message) -> ChatMessage:
    if message.role == "user":
        return UserMessage(message_id=message.id, message=message.content)
    if message.frontend_json:
        try:
            raw = json.loads(message.frontend_json)
            if raw.get("response_type") == "suggestion":
                return LLMSuggestion.model_validate(raw)
            if raw.get("response_type") == "recipe":
                return LLMRecipe.model_validate(raw)
            if raw.get("response_type") == "fail":
                return LLMFail.model_validate(raw)
        except (ValueError, TypeError):
            logger.warning("Invalid frontend_json for message %s, using text fallback", message.id)
    # Legacy messages had no typed payload: preserve their text as a safe fallback.
    return LLMFail(message_id=message.id, message=_lines(message.content))


def _save_pair(db: Session, user: User, chat: Chat, question: str, payload: LLMMessage, source_ids: list[str], card: dict | None = None) -> LLMMessage:
    now = utc_now()
    user_msg = Message(chat_id=chat.id, role="user", content=question, sources_json="[]", created_at=now)
    assistant_msg = Message(
        chat_id=chat.id, role="assistant", content="\n".join(payload.message),
        sources_json=json.dumps(source_ids, ensure_ascii=False),
        recipe_json=json.dumps(card, ensure_ascii=False) if card else None,
        created_at=now,
    )
    db.add_all([user_msg, assistant_msg])
    db.flush()
    payload.message_id = assistant_msg.id
    assistant_msg.frontend_json = payload.model_dump_json()
    chat.updated_at = now
    record_activity(db, user, "send_message", f"Сообщение в чате №{chat.id}")
    db.commit()
    return payload


def _save_reply(db: Session, user: User, chat: Chat, payload: LLMMessage, source_ids: list[str], card: dict | None = None) -> LLMMessage:
    """Follow-up does not invent an additional user message: the choice is a UI event."""
    now = utc_now()
    assistant_msg = Message(
        chat_id=chat.id, role="assistant", content="\n".join(payload.message),
        sources_json=json.dumps(source_ids, ensure_ascii=False),
        recipe_json=json.dumps(card, ensure_ascii=False) if card else None,
        created_at=now,
    )
    db.add(assistant_msg)
    db.flush()
    payload.message_id = assistant_msg.id
    assistant_msg.frontend_json = payload.model_dump_json()
    chat.updated_at = now
    record_activity(db, user, "select_recipe", f"Выбран рецепт в чате №{chat.id}")
    db.commit()
    return payload


HISTORY_LIMIT = 10


async def _compose(question: str, history: list[str]) -> str:
    if not history:
        return question
    try:
        return await run_in_threadpool(compose_question, question, history[-HISTORY_LIMIT:])
    except Exception:
        logger.exception("Could not compose question from chat history")
        return question


def _user_history(db: Session, chat_id: int, before_id: int | None = None) -> list[str]:
    query = select(Message.content).where(Message.chat_id == chat_id, Message.role == "user")
    if before_id is not None:
        query = query.where(Message.id < before_id)
    return [text for text in db.scalars(query.order_by(Message.id.asc())).all() if text and text.strip()]


async def _call_rag(func, *args):
    try:
        result = await run_in_threadpool(func, *args)
    except HTTPException:
        raise
    except Exception:
        logger.exception("RAG request failed")
        raise HTTPException(status_code=503, detail="Сервис рецептов временно недоступен") from None
    if not isinstance(result, dict):
        raise HTTPException(status_code=502, detail="Неверный формат ответа RAG")
    return result


@router.post("/get-chat-details", response_model=ChatDetailResponse)
def api_get_chat_details(
    body: ChatDetailsRequest,
    user: User = Depends(current_cookie_user),
    db: Session = Depends(get_db),
):
    chat = require_chat(db, user, body.chat_id)
    messages = db.scalars(select(Message).where(Message.chat_id == chat.id).order_by(Message.id.asc())).all()
    return ChatDetailResponse(
        chat_id=chat.id, name=chat.title,
        messages=[_stored_message(msg) for msg in messages],
    )


@router.post("/send-message", response_model=ChatMessageResponse)
async def api_send_message(
    body: ChatMessageRequest,
    request: Request,
    user: User = Depends(current_cookie_user),
    db: Session = Depends(get_db),
):
    _allowed_origin(request)
    chat = require_chat(db, user, body.chat_id)
    question = await _compose(body.content, _user_history(db, chat.id))
    raw = await _call_rag(suggest_recipes, question)
    answer = raw.get("answer")
    options = raw.get("options")
    if not isinstance(answer, str) or not isinstance(options, list):
        raise HTTPException(status_code=502, detail="Неверный формат предложений RAG")
    cards = [_option_from_rag(option) for option in options[:4]]
    if not cards:
        message: LLMMessage = LLMFail(message_id=0, message=_lines(answer))
    else:
        message = LLMSuggestion(message_id=0, message=_lines(answer), options=cards)
    result = _save_pair(
        db, user, chat, body.content, message,
        source_ids=[item["id"] for item in options[:4]] if cards else [],
    )
    return ChatMessageResponse(message=result)


@router.post("/send-follow-up", response_model=ChatMessageResponse)
async def api_send_follow_up(
    body: ChatFollowUpRequest,
    request: Request,
    user: User = Depends(current_cookie_user),
    db: Session = Depends(get_db),
):
    _allowed_origin(request)
    chat = require_chat(db, user, body.chat_id)
    last_suggestion = None
    source_question = ""
    source_id = None
    # Find the most recent suggestions and its user question.
    messages = db.scalars(
        select(Message).where(Message.chat_id == chat.id).order_by(Message.id.desc())
    ).all()
    for index, msg in enumerate(messages):
        if msg.role != "assistant" or not msg.frontend_json:
            continue
        try:
            raw = json.loads(msg.frontend_json)
        except (TypeError, ValueError):
            continue
        if raw.get("response_type") == "suggestion":
            last_suggestion = raw
            source = next((older for older in messages[index + 1:] if older.role == "user"), None)
            if source is not None:
                source_question, source_id = source.content, source.id
            break
    if last_suggestion is None:
        raise HTTPException(status_code=409, detail="В чате нет предложенных рецептов")
    offered = {option["option_id"] for option in last_suggestion.get("options", [])}
    if body.option_id not in offered:
        raise HTTPException(status_code=404, detail="Рецепт отсутствует в предложенных вариантах")
    doc_id = f"D{body.option_id:02d}"
    try:
        doc = await run_in_threadpool(get_engine().get_recipe, doc_id)
    except Exception:
        logger.exception("Unknown selected recipe")
        raise HTTPException(status_code=404, detail="Рецепт отсутствует в корпусе") from None
    if source_id is not None:
        source_question = await _compose(source_question, _user_history(db, chat.id, before_id=source_id))
    raw = await _call_rag(answer_with_recipe, source_question, doc_id)
    answer = raw.get("answer")
    if not isinstance(answer, str) or not answer.strip():
        raise HTTPException(status_code=502, detail="Неверный формат ответа RAG")
    card = raw.get("recipe")
    if card is not None and not isinstance(card, dict):
        raise HTTPException(status_code=502, detail="Неверный формат карточки RAG")
    message = LLMRecipe(
        message_id=0, name=doc.title, message=_lines(answer),
        cooking_time=doc.cooking_time_minutes,
        nutritional_value=_nutrition(card),
        image_url=doc.image_url,
        ingredient_list=_raw_ingredients(doc),
    )
    sources = raw.get("sources")
    if not isinstance(sources, list) or not all(isinstance(s, str) for s in sources):
        raise HTTPException(status_code=502, detail="Неверные источники RAG")
    result = _save_reply(db, user, chat, message, source_ids=sources, card=card)
    return ChatMessageResponse(message=result)
