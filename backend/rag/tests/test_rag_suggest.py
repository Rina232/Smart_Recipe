import re

import pytest

from rag import config
from rag.generation import NO_ANSWER_MARKER, parse_recipe_answer, parse_suggestions
from rag.llm import LLMError
from rag.pipeline import RagEngine, UnknownRecipeError

try:
    from app.schemas import RagAnswer
except ImportError:
    RagAnswer = None

QUESTION = "Что приготовить из курицы и грибов?"


@pytest.fixture(scope="module")
def engine():
    return RagEngine(corpus_path=config.DEFAULT_BENCHMARK_CORPUS_PATH, normalizer_mode="stem")


def fake_llm(reply):
    calls = []

    def call(messages):
        calls.append(messages)
        return reply(messages) if callable(reply) else reply

    call.calls = calls
    return call


def context_ids_from(messages):
    return re.findall(r"^\[(D\d+)\]$", messages[-1]["content"], flags=re.MULTILINE)


def list_reply(messages):
    return "\n".join(f"{i}. [{doc_id}] Подходит по продуктам." for i, doc_id in enumerate(context_ids_from(messages), 1))


def test_candidates_are_at_most_four(engine):
    hits = engine.candidates(QUESTION)
    assert 1 <= len(hits) <= config.DEFAULT_SUGGEST_TOP_K == 4
    assert [h.rank for h in hits] == list(range(1, len(hits) + 1))
    assert {"D01", "D02", "D03"} <= {h.doc_id for h in hits}


def test_candidates_drop_weak_matches(engine):
    full = engine.retrieve(QUESTION, 10)
    strict = engine.candidates(QUESTION, k=10, min_relative_score=0.9, min_coverage=0.0)
    assert len(strict) < len(full)
    assert all(h.score >= full[0].score * 0.9 for h in strict)


def test_candidates_require_query_coverage(engine):
    terms = engine.normalizer.search_tokens(QUESTION)
    hits = engine.candidates(QUESTION, k=10, min_relative_score=0.0, min_coverage=1.0)
    assert hits
    assert all(engine.index.coverage(terms, h.doc_id) == pytest.approx(1.0) for h in hits)


def test_coverage_bounds(engine):
    terms = engine.normalizer.search_tokens(QUESTION)
    assert engine.index.coverage(terms, "D01") == pytest.approx(1.0)
    assert engine.index.coverage(terms, "D28") == 0.0
    assert engine.index.coverage([], "D01") == 0.0


def test_suggest_sends_candidates_and_builds_options(engine):
    llm = fake_llm(list_reply)
    result = engine.suggest(QUESTION, llm_call=llm)
    assert len(llm.calls) == 1
    sent = context_ids_from(llm.calls[0])
    assert sent == result.candidate_ids and len(sent) <= 4
    contract = result.to_contract()
    assert set(contract) == {"answer", "options"}
    assert [o["id"] for o in contract["options"]] == sent
    assert contract["answer"] == config.SUGGEST_INTRO_TEXT
    for option in contract["options"]:
        doc = engine.docs_by_id[option["id"]]
        assert option["title"] == doc.title
        assert option["description"] == "Подходит по продуктам."
        assert option["recipe"]["title"] == doc.title


def test_suggest_keeps_llm_order_and_drops_unknown_ids(engine):
    def reply(messages):
        ids = context_ids_from(messages)
        return f"[{ids[-1]}] Первый.\n[D99] Выдуманный.\n[{ids[0]}] Второй.\n[{ids[-1]}] Повтор."

    result = engine.suggest(QUESTION, llm_call=fake_llm(reply))
    assert [o.doc_id for o in result.options] == [result.candidate_ids[-1], result.candidate_ids[0]]
    assert result.invalid_sources == ["D99"]


def test_suggest_refusal_from_llm(engine):
    result = engine.suggest(QUESTION, llm_call=fake_llm(NO_ANSWER_MARKER))
    assert result.refusal and result.refusal_reason == "llm_no_answer"
    assert result.to_contract() == {"answer": config.REFUSAL_TEXT, "options": []}


def test_suggest_without_hits_does_not_call_llm(engine):
    llm = fake_llm("не должна вызываться")
    result = engine.suggest("Как приготовить суши с угрём?", llm_call=llm)
    assert llm.calls == []
    assert result.refusal_reason == "no_retrieval_hits"
    assert result.to_contract() == {"answer": config.REFUSAL_TEXT, "options": []}


def test_suggest_without_ids_is_rejected(engine):
    result = engine.suggest(QUESTION, llm_call=fake_llm("Приготовьте что-нибудь вкусное."))
    assert result.refusal and result.refusal_reason == "ungrounded_answer"


def test_suggest_llm_error_is_not_masked(engine):
    def broken(messages):
        raise LLMError("сервер недоступен")

    with pytest.raises(LLMError):
        engine.suggest(QUESTION, llm_call=broken)


def test_parse_suggestions_formats():
    text = "<think>D05</think>1. **[Д03]** — Куриный жульен — сытное блюдо.\n- [d 01]: курица в соусе.\nИСТОЧНИКИ: D03, D01"
    parsed = parse_suggestions(text, ["D01", "D02", "D03"], {"D03": "Куриный жульен"})
    assert [(i.doc_id, i.description) for i in parsed.items] == [("D03", "Сытное блюдо."), ("D01", "Курица в соусе.")]


def test_parse_suggestions_all_in_one_line():
    titles = {"D151": "Салат с копчёной курицей", "D100": "Кускус с курицей", "D46": "Суп с томатами"}
    text = "[D151] Салат с копчёной курицей — курица и овощи. [D100] Кускус с курицей — 30 минут [D46] Суп с томатами"
    parsed = parse_suggestions(text, list(titles), titles)
    assert [(i.doc_id, i.description) for i in parsed.items] == [
        ("D151", "Курица и овощи."), ("D100", "30 минут."), ("D46", ""),
    ]


def test_parse_suggestions_id_after_title():
    titles = {"D01": "Курица в соусе", "D02": "Паста"}
    parsed = parse_suggestions("1. Курица в соусе [D01] — нежная.\n2. Паста [D02] — быстро.", list(titles), titles)
    assert [(i.doc_id, i.description) for i in parsed.items] == [("D01", "Нежная."), ("D02", "Быстро.")]


def test_answer_with_recipe_uses_only_chosen_recipe(engine):
    llm = fake_llm("Куриный жульен с грибами.\nИнгредиенты: курица, грибы.\nИСТОЧНИКИ: D03")
    result = engine.answer_with_recipe(QUESTION, " d03 ", llm_call=llm)
    assert context_ids_from(llm.calls[0]) == ["D03"]
    assert "РЕЦЕПТ" in llm.calls[0][-1]["content"] and QUESTION in llm.calls[0][-1]["content"]
    contract = result.to_contract()
    assert contract["sources"] == ["D03"]
    assert contract["answer"] == "Куриный жульен с грибами.\nИнгредиенты: курица, грибы."
    assert contract["recipe"]["title"] == engine.docs_by_id["D03"].title
    if RagAnswer is not None:
        RagAnswer.model_validate(contract)


def test_answer_with_recipe_falls_back_to_document_text(engine):
    result = engine.answer_with_recipe(QUESTION, "D03", llm_call=fake_llm("<think>...</think>"))
    assert result.answer == engine.docs_by_id["D03"].steps_text()
    assert result.refusal_reason == "empty_answer"


def test_answer_with_unknown_recipe_fails(engine):
    llm = fake_llm("не должна вызываться")
    with pytest.raises(UnknownRecipeError):
        engine.answer_with_recipe(QUESTION, "D999", llm_call=llm)
    assert llm.calls == []


def test_parse_recipe_answer_strips_service_lines():
    assert parse_recipe_answer("Название: Сырники\nШаги.\nИСТОЧНИКИ: D10") == "Сырники\nШаги."


def test_public_signatures():
    import inspect

    from rag import pipeline

    assert list(inspect.signature(pipeline.suggest_recipes).parameters) == ["question", "exclude"]
    assert list(inspect.signature(pipeline.answer_with_recipe).parameters) == ["question", "recipe_id"]
