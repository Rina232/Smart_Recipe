import re

from .stemmer import stem

TOKEN_RE = re.compile(r"[a-zа-я0-9]+")

NORMALIZER_MODES = ("auto", "pymorphy3", "stem", "none")

FUNCTION_WORDS = """
и в во не что он на я с со как а то все она так его но да ты к у же вы за бы по только ее мне было вот от
меня еще нет о из ему теперь когда даже ну вдруг ли если уже или ни быть был него до вас нибудь опять уж вам
ведь там потом себя ничего ей может они тут где есть надо ней для мы тебя их чем была сам чтоб без будто чего
раз тоже себе под будет ж тогда кто этот того потому этого какой какая какое какие каких совсем ним здесь этом
почти тем чтобы нее сейчас были куда зачем всех никогда можно при наконец об другой хоть после над больше тот
через эти нас про всего них много разве эту впрочем хорошо этой перед иногда лучше чуть нельзя такой им
более всегда конечно всю между это мой моя мое мои мою свой свою ваш вашей
"""

QUERY_WORDS = """
приготовить приготовлю приготовим готовить сделать сделаю рецепт рецепты рецепта блюдо блюда блюд хочу хочется
хотим подскажите подскажи посоветуйте посоветуй порекомендуйте нужно нужен нужна какую каким
"""

STOPWORDS = frozenset((FUNCTION_WORDS + QUERY_WORDS).split())

LEMMA_FIXES = {
    "лука": "лук",
    "свинин": "свинина",
    "треск": "треска",
    "тест": "тесто",
    "базилика": "базилик",
}

SYNONYMS = {
    "картошка": "картофель", "картофелина": "картофель", "картофельный": "картофель", "картошечка": "картофель",
    "помидор": "томат", "помидорка": "томат", "помидорный": "томат", "томатный": "томат",
    "морковка": "морковь", "морковный": "морковь",
    "лучок": "лук", "луковица": "лук", "луковый": "лук",
    "чесночок": "чеснок", "чесночный": "чеснок",
    "курочка": "курица", "куриный": "курица", "курятина": "курица", "цыпленок": "курица", "цыплёнок": "курица",
    "цыпленка": "курица", "цыплята": "курица", "цыплят": "курица",
    "индюшка": "индейка", "индюшатина": "индейка", "индюшиный": "индейка",
    "говяжий": "говядина", "свиной": "свинина", "бараний": "баранина", "телячий": "телятина",
    "мясной": "мясо", "грибной": "гриб", "грибочек": "гриб", "рыбный": "рыба", "рыбка": "рыба",
    "яичный": "яйцо", "яичко": "яйцо", "яиц": "яйцо", "яички": "яйцо", "сырный": "сыр", "сырок": "сыр",
    "творожный": "творог", "творожок": "творог", "сметанка": "сметана", "молочный": "молоко",
    "яблочный": "яблоко", "яблочко": "яблоко", "банановый": "банан", "вишневый": "вишня", "вишнёвый": "вишня",
    "клубничный": "клубника", "ягодный": "ягода", "ягодка": "ягода", "лимонный": "лимон", "медовый": "мед",
    "шоколадный": "шоколад", "ореховый": "орех", "орешек": "орех",
    "гречневый": "гречка", "греча": "гречка", "рисовый": "рис", "овсяный": "овсянка", "геркулес": "овсянка",
    "геркулесовый": "овсянка", "капустный": "капуста", "тыквенный": "тыква", "свекольный": "свекла",
    "свёкла": "свекла", "кабачковый": "кабачок", "цукини": "кабачок", "огурчик": "огурец", "огуречный": "огурец",
    "перчик": "перец", "колбаска": "колбаса", "макаронный": "макароны", "креветочный": "креветка",
}

SEARCH_STOPWORDS = "ужин ужина ужину ужинать обед обеда обедать перекус перекуса полдник полдника добавить добавь".split()

OFFAL = r"(язык[а-я]*|печен[ьиюя][а-я]*|сердц[а-я]*|сердечк[а-я]*|почк[а-я]*|желуд[а-я]*|рубц[а-я]*|рубец|потрох[а-я]*)"
ANIMAL_ADJECTIVE = r"(?:говяж|свин|курин|баран|теляч|индюш|утин|гусин|кролич)[а-я]*"

PHRASE_RULES = (
    (re.compile(r"(?<![а-я])" + ANIMAL_ADJECTIVE + r"\s+" + OFFAL), r"\1"),
    (re.compile(r"(?<![а-я])" + OFFAL + r"\s+" + ANIMAL_ADJECTIVE), r"\1"),
    (re.compile(r"(?<![а-я])(?:курин|перепелин|утин|гусин)[а-я]*\s+(яйц|яиц|яичк)"), r"\1"),
    (re.compile(r"(?<![а-я])томатн[а-я]*\s+паст[а-я]*"), "томат"),
    (re.compile(r"(?<![а-я])томатн[а-я]*\s+пюре"), "томат"),
    (re.compile(r"(?<![а-я])кокосов[а-я]*\s+(молок[а-я]*|сливк[а-я]*)"), "кокос"),
    (re.compile(r"(?<![а-я])(?:миндальн|овсян|соев|рисов)[а-я]*\s+молок[а-я]*"), "растительное молоко"),
    (re.compile(r"(?<![а-я])печен[а-я]*\s+трески"), "треска"),
)

HYPERNYMS = {
    "гриб": ("шампиньон", "вешенка", "опенок", "опёнок", "лисичка", "подберезовик", "боровик", "шиитаке"),
    "мясо": ("говядина", "свинина", "баранина", "телятина", "фарш", "бекон", "ветчина", "колбаса", "сосиска",
             "грудинка", "корейка", "буженина", "пепперони", "кролик", "курица", "индейка", "утка", "субпродукт",
             "фрикаделька", "сарделька", "сало", "шпик", "салями", "карбонад", "окорок",
             "хамон", "прошутто", "чоризо", "гусь"),
    "рыба": ("лосось", "семга", "сёмга", "форель", "треска", "тилапия", "горбуша", "скумбрия", "судак", "дорадо",
             "тунец", "зубатка", "сельдь", "селедка", "селёдка", "минтай", "хек", "щука", "карп", "кета", "окунь",
             "сазан", "сибас", "камбала", "палтус", "килька", "шпрот"),
    "субпродукт": ("язык", "печень", "сердце", "сердечко", "почка", "желудок", "рубец", "потроха"),
    "морепродукт": ("креветка", "кальмар", "мидия", "краб", "осьминог", "гребешок"),
    "орех": ("миндаль", "фундук", "кешью", "арахис", "фисташка", "пекан"),
    "ягода": ("клубника", "малина", "смородина", "черника", "вишня", "брусника", "клюква", "земляника",
              "облепиха", "ежевика", "голубика", "крыжовник", "черешня"),
}


def simple_tokens(text: str) -> list[str]:
    return TOKEN_RE.findall(text.lower().replace("ё", "е"))


class Normalizer:
    def __init__(self, mode: str = "auto"):
        mode = (mode or "auto").lower()
        if mode not in NORMALIZER_MODES:
            raise ValueError(f"Неизвестный режим нормализации {mode!r}, допустимы: {', '.join(NORMALIZER_MODES)}")
        self.requested_mode = mode
        self._morph = None
        if mode in ("auto", "pymorphy3"):
            try:
                import pymorphy3
            except ImportError:
                if mode == "pymorphy3":
                    raise RuntimeError("Режим pymorphy3 выбран, но пакет не установлен: pip install pymorphy3") from None
                mode = "stem"
            else:
                self._morph = pymorphy3.MorphAnalyzer()
                mode = "pymorphy3"
        self.mode = mode
        self._cache: dict[str, str] = {}
        self.stopwords = frozenset(self.normalize_word(w) for w in STOPWORDS)
        self.synonyms = self._build_synonyms()
        self.hypernyms = self._build_hypernyms()
        self.search_stopwords = frozenset(self._norm(word) for word in SEARCH_STOPWORDS)

    def _norm(self, word: str) -> str:
        return self.normalize_word(word.lower().replace("ё", "е"))

    def _build_synonyms(self) -> dict[str, str]:
        result = {}
        for variant, canonical in SYNONYMS.items():
            source, target = self._norm(variant), self._norm(canonical)
            if source != target:
                result[source] = target
        return result

    def _build_hypernyms(self) -> dict[str, tuple[str, ...]]:
        direct: dict[str, set[str]] = {}
        for parent, children in HYPERNYMS.items():
            parent_term = self.synonyms.get(self._norm(parent), self._norm(parent))
            for child in children:
                child_term = self.synonyms.get(self._norm(child), self._norm(child))
                if child_term != parent_term:
                    direct.setdefault(child_term, set()).add(parent_term)
        result = {}
        for child in direct:
            seen: set[str] = set()
            stack = list(direct[child])
            while stack:
                term = stack.pop()
                if term in seen or term == child:
                    continue
                seen.add(term)
                stack.extend(direct.get(term, ()))
            result[child] = tuple(sorted(seen))
        return result

    def normalize_word(self, word: str) -> str:
        cached = self._cache.get(word)
        if cached is None:
            if self.mode == "pymorphy3":
                cached = self._morph.parse(word)[0].normal_form.replace("ё", "е")
                cached = LEMMA_FIXES.get(cached, cached)
            elif self.mode == "stem":
                cached = stem(word)
            else:
                cached = word
            self._cache[word] = cached
        return cached

    def tokens(self, text: str) -> list[str]:
        result = []
        for word in simple_tokens(text):
            if word.isdigit() or len(word) < 2:
                continue
            term = self.normalize_word(word)
            if len(term) < 2 or term in self.stopwords:
                continue
            result.append(term)
        return result

    def search_tokens(self, text: str) -> list[str]:
        lowered = (text or "").lower().replace("ё", "е")
        for pattern, replacement in PHRASE_RULES:
            lowered = pattern.sub(replacement, lowered)
        return [
            self.synonyms.get(term, term) for term in self.tokens(lowered)
            if term not in self.search_stopwords
        ]

    def expand(self, terms: list[str]) -> list[str]:
        result = list(terms)
        for term in terms:
            result.extend(self.hypernyms.get(term, ()))
        return result

    def describe(self) -> dict:
        return {
            "requested_mode": self.requested_mode,
            "mode": self.mode,
            "lowercase": True,
            "yo_to_ye": True,
            "token_regex": TOKEN_RE.pattern,
            "drops_numbers": True,
            "min_token_length": 2,
            "stopwords_count": len(STOPWORDS),
            "synonyms_count": len(self.synonyms),
            "hypernym_terms_count": len(self.hypernyms),
        }


EXCLUSION_TRIGGER_RE = re.compile(
    r"(?<![а-я])(?:без|кроме|исключая|исключи|исключить|убери|убрать|"
    r"аллергия\s+на|аллергией\s+на|непереносимость|"
    r"не\s+(?:хочу|хочется|люблю|ем|ест|едим|едят|употребляю|переношу|перевариваю|добавляй|добавлять|"
    r"использовать|используй|клади|класть|надо|нужно|нужен|нужна|нужны|могу|можно|подходит|подходят))"
    r"(?![а-я])"
)
EXCLUSION_STOP_RE = re.compile(
    r"[.;!?\n]|(?<![а-я])(?:с|со|на|для|но|а|что|чтобы|который|которая|которые|в|во|из|под|по|как|"
    r"хочу|хочется|нужно|можно|подойдет|подойдёт|подскажи|подскажите|посоветуй|посоветуйте|приготовить|"
    r"сделать|есть|только|зато)(?![а-я])"
)
EXCLUSION_IGNORE = """
продукт продукты ингредиент ингредиенты добавка добавки компонент компоненты всякий всякие любой любые
никакой никаких такой такие лишний лишние разный разные долго долгий острое острый жареное жареный
""".split()


def extract_exclusions(text: str) -> tuple[str, list[str]]:
    lowered = (text or "").lower().replace("ё", "е")
    phrases: list[str] = []
    kept: list[str] = []
    position = 0
    for match in EXCLUSION_TRIGGER_RE.finditer(lowered):
        if match.start() < position:
            continue
        kept.append(lowered[position:match.start()])
        rest = lowered[match.end():]
        stop = EXCLUSION_STOP_RE.search(rest)
        phrase = rest[:stop.start()] if stop else rest
        if phrase.strip(" ,:-—–"):
            phrases.append(phrase.strip(" ,:-—–"))
        position = match.end() + len(phrase)
    kept.append(lowered[position:])
    return " ".join(kept), phrases
