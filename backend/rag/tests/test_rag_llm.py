import json
import threading
import time
from http.server import BaseHTTPRequestHandler, HTTPServer

import pytest

from rag.config import LLMSettings, get_llm_settings, load_env_file
from rag.llm import LLMError, LLMNotConfiguredError, chat, clear_token_cache


class FakeServer:
    def __init__(self, status=200, body=None):
        self.requests = []
        outer = self

        class Handler(BaseHTTPRequestHandler):
            def do_POST(self):
                length = int(self.headers["Content-Length"])
                outer.requests.append({
                    "path": self.path,
                    "headers": dict(self.headers),
                    "json": json.loads(self.rfile.read(length).decode("utf-8")),
                })
                payload = json.dumps(body, ensure_ascii=False).encode("utf-8")
                self.send_response(status)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(payload)))
                self.end_headers()
                self.wfile.write(payload)

            def log_message(self, *args):
                pass

        self.httpd = HTTPServer(("127.0.0.1", 0), Handler)
        self.url = f"http://127.0.0.1:{self.httpd.server_address[1]}"
        threading.Thread(target=self.httpd.serve_forever, daemon=True).start()

    def close(self):
        self.httpd.shutdown()
        self.httpd.server_close()


def settings(provider, url, api_key=None):
    return LLMSettings(provider=provider, base_url=url, model="test-model", api_key=api_key, timeout=5,
                       temperature=0.0, seed=42, num_ctx=8192, max_tokens=100)


MESSAGES = [{"role": "system", "content": "s"}, {"role": "user", "content": "Вопрос"}]


def test_ollama_native_api():
    server = FakeServer(body={"message": {"role": "assistant", "content": "Ответ [D01]"}})
    try:
        assert chat(MESSAGES, settings("ollama", server.url)) == "Ответ [D01]"
        request = server.requests[0]
        assert request["path"] == "/api/chat"
        assert request["json"]["stream"] is False
        assert request["json"]["options"]["num_ctx"] == 8192
        assert request["json"]["messages"][1]["content"] == "Вопрос"
    finally:
        server.close()


def test_openai_compatible_api_sends_key_in_header_only():
    server = FakeServer(body={"choices": [{"message": {"role": "assistant", "content": "Ответ"}}]})
    try:
        assert chat(MESSAGES, settings("openai", server.url + "/v1", api_key="secret-key")) == "Ответ"
        request = server.requests[0]
        assert request["path"] == "/v1/chat/completions"
        assert request["headers"]["Authorization"] == "Bearer secret-key"
        assert "secret-key" not in json.dumps(request["json"])
    finally:
        server.close()


def test_http_error_raises_without_leaking_key():
    server = FakeServer(status=500, body={"error": "boom"})
    try:
        with pytest.raises(LLMError) as exc:
            chat(MESSAGES, settings("openai", server.url, api_key="secret-key"))
        assert "500" in str(exc.value) and "secret-key" not in str(exc.value)
    finally:
        server.close()


def test_empty_or_malformed_response_raises():
    server = FakeServer(body={"message": {"content": "  "}})
    try:
        with pytest.raises(LLMError):
            chat(MESSAGES, settings("ollama", server.url))
    finally:
        server.close()
    server = FakeServer(body={"unexpected": True})
    try:
        with pytest.raises(LLMError):
            chat(MESSAGES, settings("ollama", server.url))
    finally:
        server.close()


def test_connection_refused_raises():
    with pytest.raises(LLMError):
        chat(MESSAGES, settings("ollama", "http://127.0.0.1:9"))


def test_not_configured(monkeypatch, tmp_path):
    for name in ("RAG_LLM_PROVIDER", "RAG_LLM_MODEL", "RAG_LLM_BASE_URL", "RAG_LLM_API_KEY"):
        monkeypatch.delenv(name, raising=False)
    monkeypatch.setattr("rag.config.ENV_FILE", tmp_path / "missing.env")
    monkeypatch.setattr("rag.config.load_env_file", lambda path=None: None)
    current = get_llm_settings()
    assert not current.configured
    with pytest.raises(LLMNotConfiguredError):
        chat(MESSAGES, current)


def test_env_file_does_not_override_real_environment(monkeypatch, tmp_path):
    env = tmp_path / ".env"
    env.write_text("# пример\nRAG_LLM_PROVIDER=ollama\nRAG_LLM_MODEL=\"qwen\"\nexport RAG_LLM_TIMEOUT=30\n", encoding="utf-8")
    monkeypatch.setenv("RAG_LLM_MODEL", "from-env")
    monkeypatch.delenv("RAG_LLM_PROVIDER", raising=False)
    monkeypatch.delenv("RAG_LLM_TIMEOUT", raising=False)
    load_env_file(env)
    import os

    assert os.environ["RAG_LLM_PROVIDER"] == "ollama"
    assert os.environ["RAG_LLM_MODEL"] == "from-env"
    assert os.environ["RAG_LLM_TIMEOUT"] == "30"


class FakeGigaChat:
    def __init__(self, chat_statuses=(200,), expires_at=None):
        self.token_requests = []
        self.chat_requests = []
        statuses = list(chat_statuses)
        outer = self

        class Handler(BaseHTTPRequestHandler):
            def do_POST(self):
                length = int(self.headers["Content-Length"])
                raw = self.rfile.read(length).decode("utf-8")
                if self.path == "/api/v2/oauth":
                    outer.token_requests.append({"headers": dict(self.headers), "body": raw})
                    number = len(outer.token_requests)
                    stamp = expires_at if expires_at is not None else int((time.time() + 1800) * 1000)
                    self._reply(200, {"access_token": f"token-{number}", "expires_at": stamp})
                    return
                outer.chat_requests.append({"path": self.path, "headers": dict(self.headers), "json": json.loads(raw)})
                status = statuses.pop(0) if statuses else 200
                if status != 200:
                    self._reply(status, {"status": status, "message": "Unauthorized"})
                    return
                self._reply(200, {"choices": [{"message": {"role": "assistant", "content": "Ответ GigaChat [D01]"}}]})

            def _reply(self, status, body):
                payload = json.dumps(body, ensure_ascii=False).encode("utf-8")
                self.send_response(status)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(payload)))
                self.end_headers()
                self.wfile.write(payload)

            def log_message(self, *args):
                pass

        self.httpd = HTTPServer(("127.0.0.1", 0), Handler)
        self.url = f"http://127.0.0.1:{self.httpd.server_address[1]}"
        threading.Thread(target=self.httpd.serve_forever, daemon=True).start()

    def settings(self, temperature=0.0):
        return LLMSettings(provider="gigachat", base_url=self.url + "/api/v1", model="GigaChat-2-Max",
                           api_key="YXV0aC1rZXk=", timeout=5, temperature=temperature, seed=None, num_ctx=8192,
                           max_tokens=100, auth_url=self.url + "/api/v2/oauth", scope="GIGACHAT_API_PERS")

    def close(self):
        self.httpd.shutdown()
        self.httpd.server_close()


def test_gigachat_gets_token_and_reuses_it():
    clear_token_cache()
    server = FakeGigaChat()
    try:
        assert chat(MESSAGES, server.settings()) == "Ответ GigaChat [D01]"
        assert chat(MESSAGES, server.settings()) == "Ответ GigaChat [D01]"
        assert len(server.token_requests) == 1
        token_request = server.token_requests[0]
        assert token_request["headers"]["Authorization"] == "Basic YXV0aC1rZXk="
        assert token_request["body"] == "scope=GIGACHAT_API_PERS"
        headers = {k.lower(): v for k, v in token_request["headers"].items()}
        assert len(headers["rquid"]) == 36
        request = server.chat_requests[0]
        assert request["path"] == "/api/v1/chat/completions"
        assert request["headers"]["Authorization"] == "Bearer token-1"
        assert request["headers"]["User-Agent"]
        assert request["json"]["model"] == "GigaChat-2-Max"
        assert request["json"]["temperature"] > 0
        assert "seed" not in request["json"]
        assert "YXV0aC1rZXk=" not in json.dumps(request["json"])
    finally:
        server.close()
        clear_token_cache()


def test_gigachat_refreshes_token_after_401():
    clear_token_cache()
    server = FakeGigaChat(chat_statuses=(401, 200))
    try:
        assert chat(MESSAGES, server.settings()) == "Ответ GigaChat [D01]"
        assert len(server.token_requests) == 2
        assert server.chat_requests[1]["headers"]["Authorization"] == "Bearer token-2"
    finally:
        server.close()
        clear_token_cache()


def test_gigachat_expired_token_is_requested_again():
    clear_token_cache()
    server = FakeGigaChat(expires_at=int(time.time()) + 10)
    try:
        chat(MESSAGES, server.settings())
        chat(MESSAGES, server.settings())
        assert len(server.token_requests) == 2
    finally:
        server.close()
        clear_token_cache()


def test_gigachat_settings_from_env(monkeypatch):
    monkeypatch.setattr("rag.config.load_env_file", lambda path=None: None)
    for name in ("RAG_LLM_BASE_URL", "RAG_GIGACHAT_SCOPE", "RAG_GIGACHAT_AUTH_URL", "RAG_LLM_CA_BUNDLE", "RAG_LLM_SEED"):
        monkeypatch.delenv(name, raising=False)
    monkeypatch.setenv("RAG_LLM_PROVIDER", "gigachat")
    monkeypatch.setenv("RAG_LLM_MODEL", "GigaChat-2-Max")
    monkeypatch.delenv("RAG_LLM_API_KEY", raising=False)
    current = get_llm_settings()
    assert current.base_url == "https://api.giga.chat/v1"
    assert current.auth_url == "https://ngw.devices.sberbank.ru:9443/api/v2/oauth"
    assert current.scope == "GIGACHAT_API_PERS"
    assert current.seed is None
    assert not current.configured
    monkeypatch.setenv("RAG_LLM_API_KEY", "secret")
    current = get_llm_settings()
    assert current.configured
    assert "secret" not in json.dumps(current.public_dict())
