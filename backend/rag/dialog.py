import re
from dataclasses import dataclass, field

from .text import Normalizer, extract_exclusions

FILLER_RE = re.compile(
    r"^(?:(?:а|ну|тогда|давай|давайте|можно|пожалуйста|ок|окей|хорошо|теперь|лучше|так|еще\s+раз)[\s,!]+)+"
)
REFINEMENT_START_RE = re.compile(
    r"^(?:добав|еще(?![а-я])|плюс(?![а-я])|и(?![а-я])|также|тоже|с(?![а-я])|со(?![а-я])|убер|убра|без(?![а-я])|"
    r"кроме(?![а-я])|исключ|не(?![а-я])|замен|вместо(?![а-я])|только(?![а-я])|поменьше|побольше)"
)
REFINEMENT_ANYWHERE_RE = re.compile(r"(?<![а-я])(?:добавь|добавить|убери|убрать|замени|заменить|вместо)(?![а-я])")
REPLACE_RE = re.compile(r"(?<![а-я])замени(?:ть|те)?\s+(.+?)\s+на\s+([^.;!?\n]+)")
INSTEAD_RE = re.compile(r"([^.;!?\n,]+?)\s+вместо\s+([^.;!?\n,]+)")
ADD_MARKER_RE = re.compile(
    r"(?<![а-я])(?:добавь(?:те)?|добавить|добавим|еще|плюс|также|тоже|пусть\s+будет|чтобы\s+был[аио]?|"
    r"хочу|давай|давайте|можно|пожалуйста|и|с|со|а|ну|тогда|теперь|только|побольше)(?![а-я])"
)


@dataclass
class DialogQuery:
    base: str = ""
    added: list[str] = field(default_factory=list)
    excluded: list[str] = field(default_factory=list)

    def to_question(self) -> str:
        parts = [self.base.strip(" .,")] if self.base.strip(" .,") else []
        if self.added:
            parts.append("Добавить: " + ", ".join(self.added))
        if self.excluded:
            parts.append("Не использовать: " + ", ".join(self.excluded))
        return ". ".join(parts) + ("." if parts else "")


WORD_RE = re.compile(r"[а-яa-z0-9]+")
DANGLING_RE = (
    (re.compile(r"(?<![а-я])(из|с|со|для|на)\s*(?:,|и|или)(?![а-я])\s*"), r"\1 "),
    (re.compile(r"(?:,|(?<![а-я])и|(?<![а-я])или)\s*(?=(?:,|(?<![а-я])и(?![а-я])|(?<![а-я])или(?![а-я])|[.;!?]|$))"), ""),
    (re.compile(r"(?<![а-я])(из|с|со|для)\s*$"), ""),
)


def _clean(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip(" ,.:;-—–")


def is_refinement(message: str) -> bool:
    lowered = (message or "").lower().replace("ё", "е").strip()
    lowered = FILLER_RE.sub("", lowered)
    return bool(REFINEMENT_START_RE.match(lowered) or REFINEMENT_ANYWHERE_RE.search(lowered))


class DialogComposer:
    def __init__(self, normalizer: Normalizer):
        self.normalizer = normalizer

    def _terms(self, text: str) -> set[str]:
        return set(self.normalizer.search_tokens(text))

    def _drop_overlapping(self, items: list[str], text: str) -> list[str]:
        terms = self._terms(text)
        return [item for item in items if self._terms(item).isdisjoint(terms)]

    def _remove_from_base(self, base: str, terms: set[str]) -> str:
        def replace(match: re.Match) -> str:
            word_terms = set(self.normalizer.expand(self.normalizer.search_tokens(match.group(0))))
            return " " if word_terms & terms else match.group(0)

        result = WORD_RE.sub(replace, base)
        result = re.sub(r"\s+", " ", result)
        for pattern, replacement in DANGLING_RE:
            result = pattern.sub(replacement, result)
        return _clean(result)

    def _exclude(self, state: DialogQuery, phrase: str) -> None:
        phrase = _clean(phrase)
        if not phrase or not self._terms(phrase):
            return
        state.added = self._drop_overlapping(state.added, phrase)
        state.base = self._remove_from_base(state.base, self._terms(phrase))
        if all(self._terms(item) != self._terms(phrase) for item in state.excluded):
            state.excluded.append(phrase)

    def _add(self, state: DialogQuery, phrase: str) -> None:
        phrase = _clean(ADD_MARKER_RE.sub(" ", phrase))
        if not phrase or not self._terms(phrase):
            return
        state.excluded = self._drop_overlapping(state.excluded, phrase)
        if all(self._terms(item) != self._terms(phrase) for item in state.added):
            state.added.append(phrase)

    def _refine(self, state: DialogQuery, message: str) -> None:
        text = (message or "").lower().replace("ё", "е")
        for pattern, old_group, new_group in ((REPLACE_RE, 1, 2), (INSTEAD_RE, 2, 1)):
            match = pattern.search(text)
            if match:
                self._exclude(state, match.group(old_group))
                self._add(state, match.group(new_group))
                text = text[:match.start()] + " " + text[match.end():]
        kept, phrases = extract_exclusions(text)
        for phrase in phrases:
            for part in re.split(r",|(?<![а-я])и(?![а-я])|(?<![а-я])или(?![а-я])", phrase):
                self._exclude(state, part)
        kept = REFINEMENT_ANYWHERE_RE.sub(" ", kept)
        for part in re.split(r",|;", kept):
            self._add(state, part)

    def _start(self, message: str) -> DialogQuery:
        kept, phrases = extract_exclusions(message or "")
        state = DialogQuery(base=_clean(kept))
        for phrase in phrases:
            for part in re.split(r",|(?<![а-я])и(?![а-я])|(?<![а-я])или(?![а-я])", phrase):
                self._exclude(state, part)
        return state

    def compose(self, question: str, history: list[str] | None = None) -> DialogQuery:
        messages = [m for m in (history or []) if isinstance(m, str) and m.strip()] + [question or ""]
        state: DialogQuery | None = None
        for message in messages:
            if state is None or not is_refinement(message):
                state = self._start(message)
            else:
                self._refine(state, message)
        return state or DialogQuery()
