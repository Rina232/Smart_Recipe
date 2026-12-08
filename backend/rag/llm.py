import json
import ssl
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid
from urllib.parse import urlparse

from .config import LLMSettings, get_llm_settings

LOCAL_HOSTS = {"localhost", "127.0.0.1", "::1"}
USER_AGENT = "SmartRecipe-RAG/1.0"
TOKEN_REFRESH_MARGIN = 60.0
GIGACHAT_MIN_TEMPERATURE = 0.01

_token_lock = threading.Lock()
_token_cache: dict[tuple[str, str, str], tuple[str, float]] = {}


class LLMError(RuntimeError):
    pass


class LLMNotConfiguredError(LLMError):
    pass


class _Unauthorized(LLMError):
    pass


def _endpoint(settings: LLMSettings) -> str:
    base = settings.base_url.rstrip("/")
    if settings.provider == "ollama":
        return base + "/api/chat"
    return base + "/chat/completions"


def _payload(settings: LLMSettings, messages: list[dict]) -> dict:
    if settings.provider == "ollama":
        options = {"temperature": settings.temperature, "num_ctx": settings.num_ctx, "num_predict": settings.max_tokens}
        if settings.seed is not None:
            options["seed"] = settings.seed
        return {"model": settings.model, "messages": messages, "stream": False, "options": options}
    if settings.provider == "gigachat":
        return {
            "model": settings.model,
            "messages": messages,
            "temperature": max(settings.temperature, GIGACHAT_MIN_TEMPERATURE),
            "max_tokens": settings.max_tokens,
            "stream": False,
        }
    payload = {
        "model": settings.model,
        "messages": messages,
        "temperature": settings.temperature,
        "max_tokens": settings.max_tokens,
    }
    if settings.seed is not None:
        payload["seed"] = settings.seed
    return payload


def _extract_text(settings: LLMSettings, data: object) -> str:
    try:
        if settings.provider == "ollama":
            content = data["message"]["content"]
        else:
            content = data["choices"][0]["message"]["content"]
    except (KeyError, IndexError, TypeError):
        raise LLMError("Ответ LLM имеет неожиданную структуру") from None
    if not isinstance(content, str) or not content.strip():
        raise LLMError("LLM вернула пустой ответ")
    return content


def _ssl_context(settings: LLMSettings) -> ssl.SSLContext | None:
    if not settings.verify_ssl:
        context = ssl.create_default_context()
        context.check_hostname = False
        context.verify_mode = ssl.CERT_NONE
        return context
    if settings.ca_bundle:
        context = ssl.create_default_context()
        context.load_verify_locations(cafile=settings.ca_bundle)
        return context
    return None


def _open(request: urllib.request.Request, url: str, settings: LLMSettings):
    if urlparse(url).hostname in LOCAL_HOSTS:
        opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
        return opener.open(request, timeout=settings.timeout)
    return urllib.request.urlopen(request, timeout=settings.timeout, context=_ssl_context(settings))


def _is_certificate_error(reason: object) -> bool:
    return isinstance(reason, ssl.SSLCertVerificationError) or "CERTIFICATE_VERIFY_FAILED" in str(reason)


def _connection_error(url: str, reason: object) -> LLMError:
    if _is_certificate_error(reason):
        return LLMError(
            f"Не удалось проверить SSL-сертификат {urlparse(url).hostname}. "
            "Для GigaChat установите корневой сертификат НУЦ Минцифры в систему "
            "или укажите путь к нему в RAG_LLM_CA_BUNDLE"
        )
    return LLMError(f"Нет соединения с LLM по адресу {url}: {reason}")


def _request_json(request: urllib.request.Request, url: str, settings: LLMSettings, what: str) -> object:
    try:
        with _open(request, url, settings) as response:
            raw = response.read()
    except urllib.error.HTTPError as exc:
        detail = exc.read()[:300].decode("utf-8", errors="replace").strip()
        if exc.code == 401:
            raise _Unauthorized(f"{what} ответил HTTP 401 ({url}): {detail}") from None
        raise LLMError(f"{what} ответил HTTP {exc.code} ({url}): {detail}") from None
    except urllib.error.URLError as exc:
        raise _connection_error(url, exc.reason) from None
    except ssl.SSLError as exc:
        raise _connection_error(url, exc) from None
    except (TimeoutError, OSError) as exc:
        raise LLMError(f"Ошибка соединения с {what} по адресу {url}: {exc}") from None
    try:
        return json.loads(raw.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError):
        raise LLMError(f"{what} вернул не JSON") from None


def _authorization_key(settings: LLMSettings) -> str:
    key = settings.api_key.strip()
    if key.lower().startswith("basic "):
        key = key[len("basic "):].strip()
    return key


def _expires_at_seconds(value: object) -> float:
    try:
        number = float(value)
    except (TypeError, ValueError):
        return time.time() + 25 * 60
    return number / 1000 if number > 1e11 else number


def _fetch_gigachat_token(settings: LLMSettings) -> tuple[str, float]:
    body = urllib.parse.urlencode({"scope": settings.scope}).encode("ascii")
    headers = {
        "Content-Type": "application/x-www-form-urlencoded",
        "Accept": "application/json",
        "RqUID": str(uuid.uuid4()),
        "Authorization": f"Basic {_authorization_key(settings)}",
        "User-Agent": USER_AGENT,
    }
    request = urllib.request.Request(settings.auth_url, data=body, headers=headers, method="POST")
    try:
        data = _request_json(request, settings.auth_url, settings, "Сервер авторизации GigaChat")
    except _Unauthorized:
        raise LLMError(
            "GigaChat не принял ключ авторизации (HTTP 401). Проверьте RAG_LLM_API_KEY и RAG_GIGACHAT_SCOPE: "
            "для физлиц нужен GIGACHAT_API_PERS"
        ) from None
    token = data.get("access_token") if isinstance(data, dict) else None
    if not isinstance(token, str) or not token:
        raise LLMError("Сервер авторизации GigaChat не вернул access_token")
    return token, _expires_at_seconds(data.get("expires_at"))


def _gigachat_token(settings: LLMSettings, refresh: bool = False) -> str:
    cache_key = (settings.auth_url, _authorization_key(settings), settings.scope)
    with _token_lock:
        cached = _token_cache.get(cache_key)
        if cached and not refresh and cached[1] - TOKEN_REFRESH_MARGIN > time.time():
            return cached[0]
        token, expires_at = _fetch_gigachat_token(settings)
        _token_cache[cache_key] = (token, expires_at)
        return token


def clear_token_cache() -> None:
    with _token_lock:
        _token_cache.clear()


def _send_chat(settings: LLMSettings, messages: list[dict], bearer: str | None) -> object:
    url = _endpoint(settings)
    headers = {"Content-Type": "application/json", "Accept": "application/json", "User-Agent": USER_AGENT}
    if bearer:
        headers["Authorization"] = f"Bearer {bearer}"
    body = json.dumps(_payload(settings, messages), ensure_ascii=False).encode("utf-8")
    request = urllib.request.Request(url, data=body, headers=headers, method="POST")
    return _request_json(request, url, settings, "LLM")


def chat(messages: list[dict], settings: LLMSettings | None = None) -> str:
    settings = settings or get_llm_settings()
    if not settings.configured:
        raise LLMNotConfiguredError("LLM не настроена: " + "; ".join(settings.problems))
    if settings.provider == "gigachat":
        try:
            data = _send_chat(settings, messages, _gigachat_token(settings))
        except _Unauthorized:
            try:
                data = _send_chat(settings, messages, _gigachat_token(settings, refresh=True))
            except _Unauthorized as exc:
                raise LLMError(str(exc)) from None
    else:
        try:
            data = _send_chat(settings, messages, settings.api_key)
        except _Unauthorized as exc:
            raise LLMError(str(exc)) from None
    return _extract_text(settings, data)
