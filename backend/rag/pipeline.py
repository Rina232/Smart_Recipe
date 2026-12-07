import logging
import threading
from dataclasses import dataclass, field
from pathlib import Path
from typing import Callable

from . import config
from .bm25 import BM25Index, SearchHit
from .corpus import RecipeDoc, load_corpus
from .generation import (
    build_messages,
    build_recipe_messages,
    build_suggest_messages,
    build_title_messages,
    parse_llm_output,
    parse_recipe_answer,
    parse_suggestions,
    parse_title,
    shorten,
)
from .llm import LLMError, chat
from .text import Normalizer

LLMCall = Callable[[list[dict]], str]

logger = logging.getLogger(__name__)


@dataclass
class RagResult:
    question: str
    query_terms: list[str]
    retrieved: list[SearchHit]
    context_ids: list[str]
    answer: str
    sources: list[str]
    recipe: dict | None
    refusal: bool
    refusal_reason: str | None = None
    raw_llm_output: str | None = None
    invalid_sources: list[str] = field(default_factory=list)
    llm_called: bool = False

    def to_contract(self) -> dict:
        result = {"answer": self.answer, "sources": list(self.sources)}
        if self.recipe is not None:
            result["recipe"] = self.recipe
        return result


@dataclass
class SuggestOption:
    doc_id: str
    title: str
    description: str
    score: float
    recipe: dict | None

    def to_contract(self) -> dict:
        return {"id": self.doc_id, "title": self.title, "description": self.description, "recipe": self.recipe}


@dataclass
class SuggestResult:
    question: str
    query_terms: list[str]
    retrieved: list[SearchHit]
    candidate_ids: list[str]
    options: list[SuggestOption]
    refusal: bool
    refusal_reason: str | None = None
    raw_llm_output: str | None = None
    invalid_sources: list[str] = field(default_factory=list)
    llm_called: bool = False

    @property
    def answer(self) -> str:
        if self.refusal:
            return config.REFUSAL_TEXT
        lines = [config.SUGGEST_INTRO_TEXT]
        for i, option in enumerate(self.options, 1):
            lines.append(f"{i}. {option.title}" + (f" — {option.description}" if option.description else ""))
        return "\n".join(lines)

    def to_contract(self) -> dict:
        return {"answer": self.answer, "options": [option.to_contract() for option in self.options]}


class UnknownRecipeError(ValueError):
    pass


class RagEngine:
    def __init__(
        self,
        corpus_path: Path | str | None = None,
        normalizer_mode: str | None = None,
        k1: float = config.BM25_K1,
        b: float = config.BM25_B,
        documents: list[RecipeDoc] | None = None,
    ):
        self.documents = documents if documents is not None else load_corpus(corpus_path or config.DEFAULT_CORPUS_PATH)
        self.docs_by_id = {doc.id: doc for doc in self.documents}
        self.normalizer = Normalizer(normalizer_mode or config.get_normalizer_mode())
        self.index = BM25Index(((doc.id, self.normalizer.tokens(doc.index_text())) for doc in self.documents), k1=k1, b=b)

    def retrieve(self, question: str, k: int | None = None) -> list[SearchHit]:
        return self.index.search(self.normalizer.tokens(question), top_k=k, min_score=config.MIN_SCORE)

    def answer(self, question: str, context_k: int | None = None, llm_call: LLMCall | None = None) -> RagResult:
        question = (question or "").strip()
        context_k = context_k or config.get_context_top_k()
        query_terms = self.normalizer.tokens(question)
        hits = self.index.search(query_terms, min_score=config.MIN_SCORE)
        context_ids = [hit.doc_id for hit in hits[:context_k]]

        if not context_ids:
            return RagResult(
                question=question, query_terms=query_terms, retrieved=hits, context_ids=[],
                answer=config.REFUSAL_TEXT, sources=[], recipe=None, refusal=True,
                refusal_reason="no_retrieval_hits",
            )

        docs = [self.docs_by_id[doc_id] for doc_id in context_ids]
        messages = build_messages(question, docs)
        raw = (llm_call or chat)(messages)
        parsed = parse_llm_output(raw, context_ids, set(self.docs_by_id))

        if parsed.refusal:
            return RagResult(
                question=question, query_terms=query_terms, retrieved=hits, context_ids=context_ids,
                answer=config.REFUSAL_TEXT, sources=[], recipe=None, refusal=True,
                refusal_reason=parsed.refusal_reason, raw_llm_output=raw,
                invalid_sources=parsed.invalid_sources, llm_called=True,
            )

        recipe = self.docs_by_id[parsed.sources[0]].to_card()
        return RagResult(
            question=question, query_terms=query_terms, retrieved=hits, context_ids=context_ids,
            answer=parsed.answer, sources=parsed.sources, recipe=recipe, refusal=False,
            raw_llm_output=raw, invalid_sources=parsed.invalid_sources, llm_called=True,
        )

    def candidates(
        self,
        question: str,
        k: int | None = None,
        min_relative_score: float | None = None,
        min_coverage: float | None = None,
    ) -> list[SearchHit]:
        settings = config.get_suggest_settings()
        k = k or settings.top_k
        min_relative_score = settings.min_relative_score if min_relative_score is None else min_relative_score
        min_coverage = settings.min_coverage if min_coverage is None else min_coverage
        query_terms = self.normalizer.tokens(question or "")
        hits = self.index.search(query_terms, min_score=config.MIN_SCORE)
        if not hits:
            return []
        best = hits[0].score
        selected = [
            hit for hit in hits
            if hit.score >= best * min_relative_score and self.index.coverage(query_terms, hit.doc_id) >= min_coverage
        ][:k]
        return [SearchHit(doc_id=hit.doc_id, score=hit.score, rank=i + 1) for i, hit in enumerate(selected)]

    def suggest(self, question: str, k: int | None = None, llm_call: LLMCall | None = None) -> SuggestResult:
        question = (question or "").strip()
        query_terms = self.normalizer.tokens(question)
        hits = self.candidates(question, k)
        candidate_ids = [hit.doc_id for hit in hits]

        if not candidate_ids:
            return SuggestResult(
                question=question, query_terms=query_terms, retrieved=hits, candidate_ids=[],
                options=[], refusal=True, refusal_reason="no_retrieval_hits",
            )

        docs = [self.docs_by_id[doc_id] for doc_id in candidate_ids]
        raw = (llm_call or chat)(build_suggest_messages(question, docs))
        parsed = parse_suggestions(raw, candidate_ids, {doc.id: doc.title for doc in docs})

        if parsed.refusal:
            return SuggestResult(
                question=question, query_terms=query_terms, retrieved=hits, candidate_ids=candidate_ids,
                options=[], refusal=True, refusal_reason=parsed.refusal_reason, raw_llm_output=raw,
                invalid_sources=parsed.invalid_ids, llm_called=True,
            )

        scores = {hit.doc_id: hit.score for hit in hits}
        options = [
            SuggestOption(
                doc_id=item.doc_id,
                title=self.docs_by_id[item.doc_id].title,
                description=item.description,
                score=scores[item.doc_id],
                recipe=self.docs_by_id[item.doc_id].to_card(),
            )
            for item in parsed.items
        ]
        return SuggestResult(
            question=question, query_terms=query_terms, retrieved=hits, candidate_ids=candidate_ids,
            options=options, refusal=False, raw_llm_output=raw, invalid_sources=parsed.invalid_ids, llm_called=True,
        )

    def get_recipe(self, recipe_id: str) -> RecipeDoc:
        key = (recipe_id or "").strip().upper()
        doc = self.docs_by_id.get(key)
        if doc is None:
            raise UnknownRecipeError(f"Рецепт {recipe_id!r} не найден в корпусе")
        return doc

    def answer_with_recipe(self, question: str, recipe_id: str, llm_call: LLMCall | None = None) -> RagResult:
        question = (question or "").strip()
        doc = self.get_recipe(recipe_id)
        raw = (llm_call or chat)(build_recipe_messages(question, doc))
        answer = parse_recipe_answer(raw)
        refusal_reason = None
        if not answer:
            answer = doc.context_text()
            refusal_reason = "empty_answer"
        return RagResult(
            question=question, query_terms=self.normalizer.tokens(question), retrieved=[], context_ids=[doc.id],
            answer=answer, sources=[doc.id], recipe=doc.to_card(), refusal=False,
            refusal_reason=refusal_reason, raw_llm_output=raw, llm_called=True,
        )


_engine: RagEngine | None = None
_engine_lock = threading.Lock()


def get_engine() -> RagEngine:
    global _engine
    if _engine is None:
        with _engine_lock:
            if _engine is None:
                _engine = RagEngine()
    return _engine


def retrieve(question: str, k: int | None = 10) -> list[SearchHit]:
    return get_engine().retrieve(question, k)


def answer_question(question: str) -> dict:
    return get_engine().answer(question).to_contract()


def suggest_recipes(question: str) -> dict:
    return get_engine().suggest(question).to_contract()


def answer_with_recipe(question: str, recipe_id: str) -> dict:
    return get_engine().answer_with_recipe(question, recipe_id).to_contract()


def fallback_chat_title(question: str, max_length: int = config.CHAT_TITLE_MAX_LENGTH) -> str:
    title = shorten(question or "", max_length)
    return title or config.DEFAULT_CHAT_TITLE


def generate_chat_title(question: str, llm_call: LLMCall | None = None) -> str:
    question = (question or "").strip()
    if not question:
        return config.DEFAULT_CHAT_TITLE
    try:
        raw = (llm_call or chat)(build_title_messages(question))
    except LLMError:
        logger.warning("Не удалось получить название чата от LLM, используется начало сообщения", exc_info=True)
        return fallback_chat_title(question)
    return parse_title(raw, config.CHAT_TITLE_MAX_LENGTH) or fallback_chat_title(question)
