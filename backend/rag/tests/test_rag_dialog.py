import pytest

from rag import config
from rag.dialog import DialogComposer, is_refinement
from rag.pipeline import RagEngine
from rag.text import Normalizer


@pytest.fixture(scope="module")
def composer():
    return DialogComposer(Normalizer("stem"))


@pytest.fixture(scope="module")
def engine():
    return RagEngine(corpus_path=config.DEFAULT_CORPUS_PATH, normalizer_mode="stem")


@pytest.mark.parametrize("message, expected", [
    ("добавь сыр", True),
    ("убери лук", True),
    ("а без лука?", True),
    ("и с грибами", True),
    ("замени курицу на креветки", True),
    ("креветки вместо курицы", True),
    ("а теперь можно с луком", True),
    ("курица с грибами", False),
    ("хочу десерт с яблоками", False),
    ("суп без мяса", False),
])
def test_is_refinement(message, expected):
    assert is_refinement(message) is expected


def test_add_and_remove_accumulate(composer):
    query = composer.compose("убери лук", ["курица", "добавь сыр"])
    assert query.base == "курица"
    assert query.added == ["сыр"]
    assert query.excluded == ["лук"]
    assert query.to_question() == "курица. Добавить: сыр. Не использовать: лук."


def test_adding_back_removes_exclusion(composer):
    query = composer.compose("а теперь можно с луком", ["курица", "без лука"])
    assert query.excluded == []
    assert query.added == ["луком"]


def test_excluding_added_removes_it(composer):
    query = composer.compose("убери сыр", ["курица", "добавь сыр"])
    assert query.added == []
    assert query.excluded == ["сыр"]


@pytest.mark.parametrize("history, message, expected", [
    (["что приготовить из картошки сыра и рыбы"], "убери картошку", "что приготовить из сыра и рыбы. Не использовать: картошку."),
    (["что приготовить из картошки, сыра и рыбы"], "убери картошку", "что приготовить из сыра и рыбы. Не использовать: картошку."),
    (["что приготовить из рыбы и картошки"], "без картошки", "что приготовить из рыбы. Не использовать: картошки."),
    (["суп с фрикадельками"], "без мяса", "суп. Не использовать: мяса."),
])
def test_excluded_product_leaves_base(composer, history, message, expected):
    assert composer.compose(message, history).to_question() == expected


def test_replace(composer):
    for message in ("замени курицу на креветки", "креветки вместо курицы"):
        query = composer.compose(message, ["паста с курицей"])
        assert query.added == ["креветки"]
        assert len(query.excluded) == 1 and query.excluded[0].startswith("куриц")
        assert query.base == "паста"


def test_new_request_resets_state(composer):
    query = composer.compose("хочу десерт с яблоками", ["курица", "убери лук"])
    assert query.added == [] and query.excluded == []
    assert "десерт" in query.base


def test_several_exclusions_are_split(composer):
    query = composer.compose("без лука и чеснока", ["курица с грибами"])
    assert query.excluded == ["лука", "чеснока"]


def test_composed_question_drives_search(engine):
    question = engine.compose_query("убери лук", ["курица", "добавь сыр"]).to_question()
    query_terms, excluded = engine.parse_query(question)
    assert set(engine.normalizer.search_tokens("курица сыр")) <= set(query_terms)
    assert excluded == engine.normalizer.search_tokens("лук")
    assert all(not engine.is_excluded(h.doc_id, []) for h in engine.candidates(question))
    onion = engine.normalizer.search_tokens("лук")[0]
    assert all(onion not in engine.ingredient_terms[h.doc_id] for h in engine.candidates(question))


def test_compose_question_without_history_returns_question():
    from rag.pipeline import compose_question
    assert compose_question("  курица  ", []) == "курица"


@pytest.mark.parametrize("phrase, expected", [
    ("язык говяжий", "язык"),
    ("говяжья печень", "печень"),
    ("куриная печень", "печень"),
    ("желудки куриные", "желудки"),
])
def test_offal_is_not_the_meat_itself(phrase, expected):
    normalizer = Normalizer("stem")
    assert normalizer.search_tokens(phrase) == normalizer.search_tokens(expected)


def test_beef_query_skips_tongue_but_meat_exclusion_covers_it(engine):
    hits = [h.doc_id for h in engine.candidates("говядина", k=10, min_relative_score=0.0, min_coverage=0.0)]
    assert "D71" not in hits and "D154" not in hits
    meat = engine.parse_query("без мяса")[1]
    assert engine.is_excluded("D71", meat)
