import re
from dataclasses import dataclass, field

from .corpus import RecipeDoc

NO_ANSWER_MARKER = "НЕТ_ОТВЕТА"

PROMPT_VERSION = "v3"

SYSTEM_PROMPT = f"""Ты — помощник сервиса Smart Recipe. Пользователь спрашивает, что приготовить. В разделе КОНТЕКСТ даны рецепты из базы: у каждого есть ID в квадратных скобках и строка «Название: ...». Выбери подходящие рецепты и расскажи о них на русском языке.

Как отвечать:
- Описание каждого подходящего рецепта начинай с его настоящего названия из строки «Название:» (само слово «Название» не пиши) и ID в квадратных скобках.
- Затем кратко перечисли главные ингредиенты и основные шаги из этого же документа.
- Каждый рецепт упоминай один раз.
- Рецепт подходит, если в нём есть продукт из вопроса или он относится к нужному виду блюда (суп, салат, десерт и т. п.). Это обычная ситуация — в ней нужно отвечать.
- Если в вопросе есть условие (например, без мяса или на завтрак), проверь его по ингредиентам и шагам и выбери рецепты, которые ему соответствуют.
- Используй только сведения из контекста. Не придумывай ингредиенты, время, калорийность, БЖУ и шаги, которых нет в документах.
- Последней строкой напиши: ИСТОЧНИКИ: ID через запятую.

Отказ: только если ни один рецепт из контекста не отвечает на вопрос (например, спрашивают про блюдо или продукт, которого в контексте нет) или нужны сведения, которых в документах нет (например, калорийность, когда она не указана), напиши одно слово {NO_ANSWER_MARKER} и больше ничего."""

USER_REMINDER = (
    "Ответь по правилам: назови подходящие блюда их настоящими названиями из контекста с [ID] и добавь строку ИСТОЧНИКИ. "
    f"Если подходящих рецептов в контексте нет — одно слово {NO_ANSWER_MARKER}."
)

THINK_RE = re.compile(r"<think>.*?</think>", re.DOTALL | re.IGNORECASE)
MARKER_RE = re.compile(r"НЕТ[_\s]ОТВЕТА", re.IGNORECASE)
SOURCES_LINE_RE = re.compile(r"^[ \t>*_#-]*источники[ \t*_]*:(.*)$", re.IGNORECASE | re.MULTILINE)
TRAILING_SOURCES_RE = re.compile(r"[ \t]*\**источники\**[ \t]*:([^\n]*)$", re.IGNORECASE)
TITLE_LABEL_RE = re.compile(r"Название:\s*", re.IGNORECASE)
ID_RE = re.compile(r"(?<![A-Za-zА-Яа-я0-9])([A-Za-zА-Яа-я]{1,3})\s?-?(\d{1,4})(?![0-9])")
CYRILLIC_TO_LATIN = str.maketrans("ДдАаВвСсЕеКкМмНнОоРрТтХх", "DdAaBbCcEeKkMmHhOoPpTtXx")


def build_messages(question: str, docs: list[RecipeDoc]) -> list[dict]:
    blocks = [f"[{doc.id}]\n{doc.context_text()}" for doc in docs]
    user = "КОНТЕКСТ:\n\n" + "\n\n".join(blocks) + f"\n\nВОПРОС: {question}\n\n{USER_REMINDER}"
    return [{"role": "system", "content": SYSTEM_PROMPT}, {"role": "user", "content": user}]


@dataclass
class ParsedAnswer:
    refusal: bool
    answer: str
    sources: list[str] = field(default_factory=list)
    invalid_sources: list[str] = field(default_factory=list)
    refusal_reason: str | None = None


def _candidate_ids(text: str, known_ids: set[str]) -> list[str]:
    found = []
    for prefix, number in ID_RE.findall(text):
        raw = prefix + number
        variants = [raw, raw.upper(), raw.translate(CYRILLIC_TO_LATIN).upper()]
        if number.isdigit():
            latin_prefix = prefix.translate(CYRILLIC_TO_LATIN).upper()
            variants.append(f"{latin_prefix}{int(number):02d}")
        match = next((v for v in variants if v in known_ids), None)
        if match is not None:
            found.append(match)
        elif prefix.translate(CYRILLIC_TO_LATIN).upper() == "D":
            found.append(raw.translate(CYRILLIC_TO_LATIN).upper())
    return list(dict.fromkeys(found))


def parse_llm_output(text: str, context_ids: list[str], corpus_ids: set[str] | None = None) -> ParsedAnswer:
    cleaned = THINK_RE.sub("", text).strip()
    if MARKER_RE.search(cleaned):
        return ParsedAnswer(refusal=True, answer="", refusal_reason="llm_no_answer")

    line_ids: list[str] = []
    known = set(context_ids) | (corpus_ids or set())
    for match in SOURCES_LINE_RE.finditer(cleaned):
        line_ids.extend(_candidate_ids(match.group(1), known))
    for match in TRAILING_SOURCES_RE.finditer(cleaned):
        line_ids.extend(_candidate_ids(match.group(1), known))
    body = SOURCES_LINE_RE.sub("", cleaned)
    body = TRAILING_SOURCES_RE.sub("", body)
    body = TITLE_LABEL_RE.sub("", body).strip()
    inline_ids = _candidate_ids(body, known)

    cited = list(dict.fromkeys(line_ids + inline_ids))
    allowed = set(context_ids)
    valid = [doc_id for doc_id in cited if doc_id in allowed]
    invalid = [doc_id for doc_id in cited if doc_id not in allowed]

    if not body:
        return ParsedAnswer(refusal=True, answer="", invalid_sources=invalid, refusal_reason="empty_answer")
    if not valid:
        return ParsedAnswer(refusal=True, answer=body, invalid_sources=invalid, refusal_reason="ungrounded_answer")
    order = {doc_id: i for i, doc_id in enumerate(context_ids)}
    valid.sort(key=lambda d: (d not in line_ids, order[d]))
    return ParsedAnswer(refusal=False, answer=body, sources=valid, invalid_sources=invalid)


SUGGEST_PROMPT_VERSION = "suggest-v2"

SUGGEST_SYSTEM_PROMPT = f"""Ты — помощник сервиса Smart Recipe. Пользователь спрашивает, что приготовить. В разделе КОНТЕКСТ даны рецепты-кандидаты из базы: у каждого есть ID в квадратных скобках и строка «Название: ...». Составь список рецептов, из которого пользователь выберет один.

Как отвечать:
- Для каждого подходящего рецепта напиши ровно одну строку: ID в квадратных скобках, затем одно короткое предложение о том, чем рецепт подходит под запрос (главные продукты, вид блюда, время приготовления, если оно указано).
- Название рецепта в строке не повторяй, его покажет интерфейс.
- Каждый рецепт упоминай один раз. Сначала самый подходящий.
- Рецепт подходит, если в нём есть продукт из вопроса или он относится к нужному виду блюда. Если в вопросе есть условие (например, без мяса или на завтрак), проверь его по ингредиентам и шагам и не включай рецепты, которые ему не соответствуют.
- Рецепты с ингредиентами, которые пользователь просил исключить, уже убраны из контекста. Включи в список все рецепты из контекста, которые подходят к вопросу. Не убирай рецепт только потому, что другой рецепт кажется лучше.
- Используй только сведения из контекста. Ничего не добавляй до и после списка.

Если ни один рецепт из контекста не подходит, напиши одно слово {NO_ANSWER_MARKER} и больше ничего."""

SUGGEST_USER_REMINDER = (
    "Ответь списком: одна строка на рецепт в формате «[ID] пояснение». "
    f"Если подходящих рецептов нет — одно слово {NO_ANSWER_MARKER}."
)

RECIPE_PROMPT_VERSION = "recipe-v2"

RECIPE_SYSTEM_PROMPT = """Ты — помощник сервиса Smart Recipe. Пользователь выбрал рецепт из предложенного списка. В разделе РЕЦЕПТ дан этот рецепт из базы. Расскажи пользователю, как его приготовить, на русском языке.

Название, список ингредиентов с количествами, время и КБЖУ пользователь уже видит в карточке рецепта, поэтому не повторяй их.

Как отвечать:
- Не пиши название рецепта и отдельный список ингредиентов.
- Опиши шаги приготовления по порядку, нумерованным списком. Ингредиенты называй прямо в шагах, когда они нужны.
- Если в рецепте указано число порций, можно упомянуть его одной фразой в начале.
- Если исходный вопрос пользователя содержит пожелание, которое рецепт не выполняет, коротко и честно скажи об этом.
- Используй только сведения из рецепта. Не придумывай ингредиенты, количества, время, калорийность и шаги, которых в нём нет."""

BRACKET_ID_RE = re.compile(r"\[\s*([^\]\n]{1,12}?)\s*\]")
SEGMENT_EDGE = " \t«»\"'*_:;,.—–-•>#"
TRAILING_NUMBER_RE = re.compile(r"(?:^|\s)\d{1,2}[.)]?$")


def _context_block(question: str, docs: list[RecipeDoc], label: str, reminder: str) -> str:
    blocks = [f"[{doc.id}]\n{doc.context_text()}" for doc in docs]
    return f"{label}:\n\n" + "\n\n".join(blocks) + f"\n\nВОПРОС: {question}\n\n{reminder}"


def build_suggest_messages(question: str, docs: list[RecipeDoc]) -> list[dict]:
    user = _context_block(question, docs, "КОНТЕКСТ", SUGGEST_USER_REMINDER)
    return [{"role": "system", "content": SUGGEST_SYSTEM_PROMPT}, {"role": "user", "content": user}]


def build_recipe_messages(question: str, doc: RecipeDoc) -> list[dict]:
    user = _context_block(question, [doc], "РЕЦЕПТ", "Расскажи, как приготовить этот рецепт.")
    return [{"role": "system", "content": RECIPE_SYSTEM_PROMPT}, {"role": "user", "content": user}]


@dataclass
class SuggestedItem:
    doc_id: str
    description: str


@dataclass
class ParsedSuggestions:
    refusal: bool
    items: list[SuggestedItem] = field(default_factory=list)
    invalid_ids: list[str] = field(default_factory=list)
    refusal_reason: str | None = None


def _same_text(a: str, b: str) -> bool:
    return a.lower().replace("ё", "е") == b.lower().replace("ё", "е")


def _clean_description(text: str, title: str) -> str:
    lines = [line.strip() for line in text.splitlines() if line.strip(SEGMENT_EDGE)]
    text = lines[0] if lines else ""
    text = TRAILING_NUMBER_RE.sub("", text.strip(SEGMENT_EDGE)).strip(SEGMENT_EDGE)
    if title and _same_text(text[:len(title)], title):
        text = text[len(title):].strip(SEGMENT_EDGE)
    if title and _same_text(text, title):
        text = ""
    if text and text[-1] not in ".!?…":
        text += "."
    return text[:1].upper() + text[1:] if len(text) > 1 else ""


def parse_suggestions(text: str, context_ids: list[str], titles: dict[str, str] | None = None) -> ParsedSuggestions:
    titles = titles or {}
    cleaned = THINK_RE.sub("", text).strip()
    if MARKER_RE.search(cleaned):
        return ParsedSuggestions(refusal=True, refusal_reason="llm_no_answer")
    cleaned = SOURCES_LINE_RE.sub("", cleaned)
    cleaned = TRAILING_SOURCES_RE.sub("", cleaned)
    allowed = set(context_ids)
    marks = []
    for match in BRACKET_ID_RE.finditer(cleaned):
        ids = _candidate_ids(match.group(1), allowed)
        if ids:
            marks.append((ids[0], match.start(), match.end()))
    items: list[SuggestedItem] = []
    invalid: list[str] = []
    seen: set[str] = set()
    for i, (doc_id, _, segment_start) in enumerate(marks):
        if doc_id not in allowed:
            invalid.append(doc_id)
            continue
        if doc_id in seen:
            continue
        seen.add(doc_id)
        segment_end = marks[i + 1][1] if i + 1 < len(marks) else len(cleaned)
        description = _clean_description(cleaned[segment_start:segment_end], titles.get(doc_id, ""))
        items.append(SuggestedItem(doc_id=doc_id, description=description))
    if not items:
        reason = "ungrounded_answer" if cleaned else "empty_answer"
        return ParsedSuggestions(refusal=True, invalid_ids=invalid, refusal_reason=reason)
    return ParsedSuggestions(refusal=False, items=items, invalid_ids=invalid)


def parse_recipe_answer(text: str) -> str:
    cleaned = THINK_RE.sub("", text).strip()
    cleaned = SOURCES_LINE_RE.sub("", cleaned)
    cleaned = TRAILING_SOURCES_RE.sub("", cleaned)
    cleaned = TITLE_LABEL_RE.sub("", cleaned)
    if MARKER_RE.fullmatch(cleaned.strip()):
        return ""
    return cleaned.strip()


TITLE_PROMPT_VERSION = "title-v1"

TITLE_SYSTEM_PROMPT = """Ты придумываешь названия для чатов сервиса Smart Recipe, где пользователи спрашивают, что приготовить. По первому сообщению пользователя напиши короткое название чата на русском языке.

Правила:
- От двух до пяти слов, не длиннее 40 символов.
- Отрази главное: продукты, вид блюда или повод. Например: «Курица с грибами», «Десерт из яблок», «Быстрый завтрак без яиц».
- Пиши только название: без кавычек, без точки в конце, без слов «Название» и «Чат», без пояснений.
- Если сообщение не про еду или непонятно, всё равно кратко передай его смысл."""

TITLE_LABEL_PREFIX_RE = re.compile(r"^(?:название(?:\s+чата)?|заголовок|тема)\s*[:—–-]\s*", re.IGNORECASE)
TITLE_EDGE = " \t«»\"'“”„`*_#.:;,—–-"
SPACES_RE = re.compile(r"\s+")


def build_title_messages(question: str) -> list[dict]:
    return [
        {"role": "system", "content": TITLE_SYSTEM_PROMPT},
        {"role": "user", "content": f"Сообщение пользователя: {question}\n\nНазвание чата:"},
    ]


def shorten(text: str, max_length: int) -> str:
    text = SPACES_RE.sub(" ", text).strip()
    if len(text) <= max_length:
        return text
    cut = text[:max_length - 1]
    if " " in cut and not text[max_length - 1].isspace():
        cut = cut[:cut.rfind(" ")]
    return cut.rstrip(TITLE_EDGE) + "…"


def parse_title(text: str, max_length: int) -> str:
    cleaned = THINK_RE.sub("", text or "")
    lines = [line.strip(TITLE_EDGE) for line in cleaned.splitlines()]
    lines = [line for line in lines if line]
    if not lines or MARKER_RE.search(lines[0]):
        return ""
    title = TITLE_LABEL_PREFIX_RE.sub("", lines[0]).strip(TITLE_EDGE)
    title = SPACES_RE.sub(" ", title)
    if not title:
        return ""
    title = title[:1].upper() + title[1:]
    return shorten(title, max_length)
