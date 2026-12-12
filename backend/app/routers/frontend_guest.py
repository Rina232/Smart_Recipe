"""Stateless guest dialogue API for Vue types.ts.

Guest history is held by the browser. No user, chat, or message rows are created.
"""

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field, field_validator
from starlette.concurrency import run_in_threadpool

from app.routers.frontend_auth import _allowed_origin
from app.routers.frontend_messages import (
    ChatMessageResponse,
    LLMFail,
    LLMRecipe,
    LLMSuggestion,
    _call_rag,
    _lines,
    _nutrition,
    _option_from_rag,
    _raw_ingredients,
)
from rag.pipeline import answer_with_recipe, get_engine, suggest_recipes

router = APIRouter(prefix="/api", tags=["Frontend Guest"])


class GuestMessageRequest(BaseModel):
    content: str = Field(min_length=1, max_length=4000)
    history: list[dict] = Field(default_factory=list, max_length=20)

    @field_validator("content")
    @classmethod
    def nonempty(cls, text: str) -> str:
        text = text.strip()
        if not text:
            raise ValueError("Напишите сообщение")
        return text


class GuestFollowUpRequest(BaseModel):
    option_id: int = Field(gt=0)


def _with_history(question: str, history: list[dict]) -> str:
    """Use at most two short recent user prompts for a follow-on query.

    Katya's current RAG takes a single string, not an array of chat messages.
    We do not fabricate memory beyond this bounded text context.
    """
    previous = []
    for item in history[-10:]:
        if item.get("sender") != "user":
            continue
        text = item.get("message")
        if isinstance(text, str) and text.strip():
            previous.append(text.strip()[:400])
    previous = previous[-2:]
    if not previous:
        return question
    return "\n".join(["Предыдущие запросы:", *previous, "Текущий вопрос:", question])


@router.post("/send-guest-message", response_model=ChatMessageResponse)
async def guest_message(body: GuestMessageRequest, request: Request):
    _allowed_origin(request)
    raw = await _call_rag(suggest_recipes, _with_history(body.content, body.history))
    answer, options = raw.get("answer"), raw.get("options")
    if not isinstance(answer, str) or not isinstance(options, list):
        raise HTTPException(status_code=502, detail="Неверный формат предложений RAG")
    cards = [_option_from_rag(option) for option in options[:4]]
    if cards:
        reply = LLMSuggestion(message_id=0, message=_lines(answer), options=cards)
    else:
        reply = LLMFail(message_id=0, message=_lines(answer))
    return ChatMessageResponse(message=reply)


@router.post("/send-guest-follow-up", response_model=ChatMessageResponse)
async def guest_follow_up(body: GuestFollowUpRequest, request: Request):
    _allowed_origin(request)
    doc_id = f"D{body.option_id:02d}"
    try:
        doc = await run_in_threadpool(get_engine().get_recipe, doc_id)
    except (KeyError, ValueError, LookupError):
        raise HTTPException(status_code=404, detail="Рецепт отсутствует в корпусе") from None
    except Exception:
        raise HTTPException(status_code=503, detail="Корпус рецептов недоступен") from None

    # The provided guest follow-up contract has only option_id, not a question or
    # previous suggestions. Ask for the selected recipe; do not claim to verify
    # that it was among a previous ephemeral guest suggestion list.
    raw = await _call_rag(answer_with_recipe, f"Опиши приготовление блюда «{doc.title}»", doc_id)
    answer = raw.get("answer")
    if not isinstance(answer, str) or not answer.strip():
        raise HTTPException(status_code=502, detail="Неверный формат ответа RAG")
    card = raw.get("recipe")
    if card is not None and not isinstance(card, dict):
        raise HTTPException(status_code=502, detail="Неверный формат карточки RAG")
    reply = LLMRecipe(
        message_id=0,
        name=doc.title,
        message=_lines(answer),
        cooking_time=doc.cooking_time_minutes,
        nutritional_value=_nutrition(card),
        image_url=doc.image_url,
        ingredient_list=_raw_ingredients(doc),
    )
    return ChatMessageResponse(message=reply)
