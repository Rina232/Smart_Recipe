import pytest

from rag import config
from rag.pipeline import RagEngine
from rag.text import Normalizer, extract_exclusions


@pytest.fixture(scope="module")
def normalizer():
    return Normalizer("stem")


@pytest.fixture(scope="module")
def engine():
    return RagEngine(corpus_path=config.DEFAULT_CORPUS_PATH, normalizer_mode="stem")


@pytest.mark.parametrize("variant, canonical", [
    ("картошка", "картофель"),
    ("картошкой", "картофелем"),
    ("помидоры", "томаты"),
    ("куриное", "курица"),
    ("морковка", "морковь"),
    ("свёкла", "свекла"),
])
def test_synonyms_share_one_term(normalizer, variant, canonical):
    assert normalizer.search_tokens(variant) == normalizer.search_tokens(canonical)


@pytest.mark.parametrize("phrase, expected", [
    ("куриные яйца", "яйца"),
    ("перепелиных яиц", "яйца"),
    ("томатная паста", "томат"),
    ("печень трески", "треска"),
])
def test_phrase_rules(normalizer, phrase, expected):
    assert normalizer.search_tokens(phrase) == normalizer.search_tokens(expected)


def test_plain_tokens_have_no_synonyms(normalizer):
    assert normalizer.tokens("картошка") != normalizer.tokens("картофель")


def test_hypernyms_are_added_to_documents(normalizer):
    terms = normalizer.expand(normalizer.search_tokens("треска шампиньоны курица"))
    for word in ("рыба", "гриб", "мясо"):
        assert normalizer.search_tokens(word)[0] in terms


def test_query_terms_are_not_expanded(engine):
    query_terms, _ = engine.parse_query("треска")
    assert query_terms == engine.normalizer.search_tokens("треска")


@pytest.mark.parametrize("question, kept, excluded", [
    ("суп без мяса", "суп", ["мяса"]),
    ("что приготовить из курицы, но без лука и чеснока", "курицы", ["лука и чеснока"]),
    ("Хочу салат. Не люблю огурцы, помидоры", "салат", ["огурцы, помидоры"]),
    ("у меня аллергия на орехи, хочу десерт", "десерт", ["орехи"]),
    ("блюдо с грибами без сметаны с сыром", "с сыром", ["сметаны"]),
])
def test_extract_exclusions(question, kept, excluded):
    text, phrases = extract_exclusions(question)
    assert kept in text
    assert phrases == excluded


def test_excluded_words_leave_query(engine):
    query_terms, excluded = engine.parse_query("Что приготовить из курицы без лука?")
    onion = engine.normalizer.search_tokens("лук")[0]
    assert excluded == [onion]
    assert onion not in query_terms
    assert engine.normalizer.search_tokens("курица")[0] in query_terms


def test_candidates_skip_recipes_with_excluded_ingredient(engine):
    onion = engine.normalizer.search_tokens("лук")[0]
    hits = engine.candidates("курица без лука", k=10, min_relative_score=0.0, min_coverage=0.0)
    assert hits
    assert all(onion not in engine.ingredient_terms[h.doc_id] for h in hits)
    with_onion = engine.candidates("курица лук", k=10, min_relative_score=0.0, min_coverage=0.0)
    assert any(onion in engine.ingredient_terms[h.doc_id] for h in with_onion)


def test_group_exclusion_uses_hypernyms(engine):
    meat = engine.normalizer.search_tokens("мясо")[0]
    hits = engine.candidates("суп без мяса", k=10, min_relative_score=0.0, min_coverage=0.0)
    assert hits
    assert all(meat not in engine.ingredient_terms[h.doc_id] for h in hits)
    assert engine.is_excluded("D07", [meat])


def test_exclusion_falls_back_to_stems(engine):
    assert engine.is_excluded("D87", ["лука"], frozenset({"лук"}))
    assert not engine.is_excluded("D152", ["лука"], frozenset({"лук"}))


def test_pymorphy_lemma_fixes():
    pytest.importorskip("pymorphy3")
    normalizer = Normalizer("pymorphy3")
    for variant, canonical in (("лука", "лук"), ("свинины", "свинина"), ("трески", "треска"), ("теста", "тесто")):
        assert normalizer.tokens(variant) == normalizer.tokens(canonical)


def test_explicit_exclude_list(engine):
    onion = engine.normalizer.search_tokens("лук")[0]
    hits = engine.candidates("курица", k=10, min_relative_score=0.0, min_coverage=0.0, exclude=["лук"])
    assert hits and all(onion not in engine.ingredient_terms[h.doc_id] for h in hits)


def test_suggest_passes_explicit_exclusions_to_llm(engine):
    calls = []

    def llm(messages):
        calls.append(messages)
        return "НЕТ_ОТВЕТА"

    result = engine.suggest("курица", llm_call=llm, exclude=["лук"])
    assert result.excluded == [engine.normalizer.search_tokens("лук")[0]]
    assert "Не использовать ингредиенты: лук" in calls[0][-1]["content"]


def test_only_exclusions_without_dish_gives_refusal(engine):
    calls = []
    result = engine.suggest("без лука", llm_call=lambda m: calls.append(m) or "")
    assert result.refusal and result.refusal_reason == "no_retrieval_hits"
    assert calls == []
