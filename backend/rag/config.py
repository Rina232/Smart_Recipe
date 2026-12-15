import os
from dataclasses import dataclass
from pathlib import Path

RAG_DIR = Path(__file__).resolve().parent
DATA_DIR = RAG_DIR / "data"
DEFAULT_CORPUS_PATH = DATA_DIR / "corpus.json"
DEFAULT_BENCHMARK_CORPUS_PATH = DATA_DIR / "benchmark_corpus.json"
DEFAULT_QUESTIONS_PATH = DATA_DIR / "benchmark_questions.json"
DEFAULT_RESULTS_PATH = RAG_DIR / "results" / "benchmark_results.json"
ENV_FILE = RAG_DIR / ".env"

BM25_K1 = 1.2
BM25_B = 0.75
DEFAULT_CONTEXT_TOP_K = 3
DEFAULT_BENCHMARK_K = 5
DEFAULT_MRR_DEPTH = 10
MIN_SCORE = 0.0
DEFAULT_SUGGEST_TOP_K = 4
DEFAULT_SUGGEST_MIN_RELATIVE_SCORE = 0.35
DEFAULT_SUGGEST_MIN_COVERAGE = 0.3

REFUSAL_TEXT = "В корпусе рецептов нет достаточной информации для ответа на этот вопрос."
DEFAULT_CHAT_TITLE = "Новый чат"
CHAT_TITLE_MAX_LENGTH = 60
SUGGEST_INTRO_TEXT = "Вот что можно приготовить. Выберите рецепт, и я расскажу, как его готовить:"

PROVIDERS = ("gigachat", "ollama", "openai")
DEFAULT_OLLAMA_URL = "http://localhost:11434"
DEFAULT_GIGACHAT_URL = "https://api.giga.chat/v1"
DEFAULT_GIGACHAT_AUTH_URL = "https://ngw.devices.sberbank.ru:9443/api/v2/oauth"
GIGACHAT_SCOPES = ("GIGACHAT_API_PERS", "GIGACHAT_API_B2B", "GIGACHAT_API_CORP")


def load_env_file(path: Path = ENV_FILE) -> None:
    if not path.is_file():
        return
    for raw in path.read_text(encoding="utf-8-sig").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        if key.startswith("export "):
            key = key[len("export "):].strip()
        value = value.strip()
        if len(value) >= 2 and value[0] == value[-1] and value[0] in "\"'":
            value = value[1:-1]
        if key and key not in os.environ:
            os.environ[key] = value


def _env(name: str, default: str | None = None) -> str | None:
    value = os.environ.get(name)
    if value is None or value.strip() == "":
        return default
    return value.strip()


def _env_float(name: str, default: float) -> float:
    value = _env(name)
    return default if value is None else float(value)


def _env_int(name: str, default: int | None) -> int | None:
    value = _env(name)
    return default if value is None else int(value)


def _env_bool(name: str, default: bool) -> bool:
    value = _env(name)
    if value is None:
        return default
    return value.lower() not in ("0", "false", "no", "off", "нет")


@dataclass(frozen=True)
class LLMSettings:
    provider: str | None
    base_url: str | None
    model: str | None
    api_key: str | None
    timeout: float
    temperature: float
    seed: int | None
    num_ctx: int
    max_tokens: int
    auth_url: str | None = None
    scope: str | None = None
    ca_bundle: str | None = None
    verify_ssl: bool = True

    @property
    def problems(self) -> list[str]:
        found = []
        if self.provider is None:
            found.append("не задан RAG_LLM_PROVIDER (gigachat, ollama или openai)")
        elif self.provider not in PROVIDERS:
            found.append(f"RAG_LLM_PROVIDER={self.provider!r} не поддерживается, нужен gigachat, ollama или openai")
        if not self.model:
            found.append("не задан RAG_LLM_MODEL")
        if self.provider == "openai" and not self.base_url:
            found.append("для provider=openai нужен RAG_LLM_BASE_URL")
        if self.provider == "gigachat":
            if not self.api_key:
                found.append("для provider=gigachat нужен RAG_LLM_API_KEY — ключ авторизации из личного кабинета GigaChat API")
            if self.scope not in GIGACHAT_SCOPES:
                found.append(f"RAG_GIGACHAT_SCOPE={self.scope!r} не поддерживается, нужен один из: {', '.join(GIGACHAT_SCOPES)}")
            if self.ca_bundle and not Path(self.ca_bundle).is_file():
                found.append(f"файл сертификата RAG_LLM_CA_BUNDLE не найден: {self.ca_bundle}")
        return found

    @property
    def configured(self) -> bool:
        return not self.problems

    def public_dict(self) -> dict:
        return {
            "provider": self.provider,
            "base_url": self.base_url,
            "model": self.model,
            "api_key_set": bool(self.api_key),
            "timeout": self.timeout,
            "temperature": self.temperature,
            "seed": self.seed,
            "num_ctx": self.num_ctx if self.provider == "ollama" else None,
            "max_tokens": self.max_tokens,
            "scope": self.scope if self.provider == "gigachat" else None,
            "ca_bundle_set": bool(self.ca_bundle),
            "verify_ssl": self.verify_ssl,
        }


def _resolve_path(value: str | None) -> str | None:
    if not value:
        return None
    path = Path(value).expanduser()
    if path.is_absolute() or path.is_file():
        return str(path)
    for base in (RAG_DIR.parent, RAG_DIR):
        if (base / path).is_file():
            return str(base / path)
    return str(path)


def get_llm_settings() -> LLMSettings:
    load_env_file()
    provider = _env("RAG_LLM_PROVIDER")
    provider = provider.lower() if provider else None
    base_url = _env("RAG_LLM_BASE_URL")
    if provider == "ollama" and base_url is None:
        base_url = DEFAULT_OLLAMA_URL
    if provider == "gigachat" and base_url is None:
        base_url = DEFAULT_GIGACHAT_URL
    scope = _env("RAG_GIGACHAT_SCOPE", "GIGACHAT_API_PERS")
    return LLMSettings(
        provider=provider,
        base_url=base_url,
        model=_env("RAG_LLM_MODEL"),
        api_key=_env("RAG_LLM_API_KEY"),
        timeout=_env_float("RAG_LLM_TIMEOUT", 600.0),
        temperature=_env_float("RAG_LLM_TEMPERATURE", 0.0),
        seed=_env_int("RAG_LLM_SEED", 42 if provider == "ollama" else None),
        num_ctx=_env_int("RAG_LLM_NUM_CTX", 8192),
        max_tokens=_env_int("RAG_LLM_MAX_TOKENS", 800),
        auth_url=_env("RAG_GIGACHAT_AUTH_URL", DEFAULT_GIGACHAT_AUTH_URL) if provider == "gigachat" else None,
        scope=scope.upper() if provider == "gigachat" and scope else None,
        ca_bundle=_resolve_path(_env("RAG_LLM_CA_BUNDLE")),
        verify_ssl=_env_bool("RAG_LLM_VERIFY_SSL", True),
    )


def get_normalizer_mode() -> str:
    load_env_file()
    return (_env("RAG_NORMALIZER", "auto") or "auto").lower()


def get_context_top_k() -> int:
    load_env_file()
    value = _env_int("RAG_CONTEXT_TOP_K", DEFAULT_CONTEXT_TOP_K)
    if value is None or value < 1:
        raise ValueError("RAG_CONTEXT_TOP_K должен быть целым числом >= 1")
    return value


@dataclass(frozen=True)
class SuggestSettings:
    top_k: int
    min_relative_score: float
    min_coverage: float


def get_suggest_settings() -> SuggestSettings:
    load_env_file()
    top_k = _env_int("RAG_SUGGEST_TOP_K", DEFAULT_SUGGEST_TOP_K)
    if top_k is None or top_k < 1:
        raise ValueError("RAG_SUGGEST_TOP_K должен быть целым числом >= 1")
    relative = _env_float("RAG_SUGGEST_MIN_RELATIVE_SCORE", DEFAULT_SUGGEST_MIN_RELATIVE_SCORE)
    coverage = _env_float("RAG_SUGGEST_MIN_COVERAGE", DEFAULT_SUGGEST_MIN_COVERAGE)
    for name, value in (("RAG_SUGGEST_MIN_RELATIVE_SCORE", relative), ("RAG_SUGGEST_MIN_COVERAGE", coverage)):
        if not 0 <= value <= 1:
            raise ValueError(f"{name} должен быть в диапазоне [0, 1]")
    return SuggestSettings(top_k=top_k, min_relative_score=relative, min_coverage=coverage)
