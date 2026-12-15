import pytest

from rag import config
from rag.generation import parse_title, shorten
from rag.llm import LLMError
from rag.pipeline import fallback_chat_title, generate_chat_title


def fake_llm(reply):
    calls = []

    def call(messages):
        calls.append(messages)
        if isinstance(reply, Exception):
            raise reply
        return reply

    call.calls = calls
    return call


def test_title_from_llm():
    llm = fake_llm("Курица с помидорами")
    assert generate_chat_title("Что я могу приготовить из курицы и помидоров?", llm_call=llm) == "Курица с помидорами"
    assert len(llm.calls) == 1
    assert "Что я могу приготовить из курицы и помидоров?" in llm.calls[0][-1]["content"]


@pytest.mark.parametrize("raw, expected", [
    ("«Курица с помидорами».", "Курица с помидорами"),
    ("Название: десерт из яблок", "Десерт из яблок"),
    ("**Название чата:** Суп без мяса", "Суп без мяса"),
    ("<think>думаю</think>\n\n\"Быстрый завтрак\"\nПояснение: про яйца", "Быстрый завтрак"),
])
def test_parse_title_cleans_service_text(raw, expected):
    assert parse_title(raw, 60) == expected


def test_long_title_is_cut_by_words():
    title = parse_title("Очень длинное название чата про курицу с помидорами и сыром в духовке", 40)
    assert len(title) <= 40 and title.endswith("…")
    assert title == "Очень длинное название чата про курицу…"


def test_shorten_keeps_short_text():
    assert shorten("  Курица   с грибами ", 60) == "Курица с грибами"


def test_empty_or_refusal_answer_falls_back_to_question():
    question = "Что приготовить из курицы?"
    assert generate_chat_title(question, llm_call=fake_llm("")) == question
    assert generate_chat_title(question, llm_call=fake_llm("НЕТ_ОТВЕТА")) == question


def test_llm_error_falls_back_to_question():
    question = "x" * 100
    title = generate_chat_title(question, llm_call=fake_llm(LLMError("сервер недоступен")))
    assert title == fallback_chat_title(question)
    assert len(title) <= config.CHAT_TITLE_MAX_LENGTH


def test_empty_question_does_not_call_llm():
    llm = fake_llm("не должна вызываться")
    assert generate_chat_title("   ", llm_call=llm) == config.DEFAULT_CHAT_TITLE
    assert llm.calls == []


def test_public_signature():
    import inspect

    from rag import pipeline

    assert list(inspect.signature(pipeline.generate_chat_title).parameters) == ["question", "llm_call"]
