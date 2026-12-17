"""Frontend guest and admin types.ts routes."""

from datetime import datetime
from types import SimpleNamespace

from sqlalchemy import select

from app.database import get_db
from app.main import app
from app.models import Chat, Message, User
from rag.corpus import RecipeDoc


def register(client, login="teststudent"):
    r = client.post("/api/register", json={"login": login, "nickname": "Тестовый пользователь", "password": "TestPassword123!"})
    assert r.status_code == 201, r.text


def test_guest_is_stateless(client, monkeypatch):
    from app.routers import frontend_guest as routes

    def fake_suggest(question):
        assert question.startswith("Предыдущие запросы:") or question == "Курица и грибы"
        return {
            "answer": "Пара вариантов",
            "options": [{"id": "D01", "title": "Блюдо", "description": "", "recipe": None}],
        }

    monkeypatch.setattr(routes, "suggest_recipes", fake_suggest)
    r = client.post("/api/send-guest-message", json={"content": "Курица и грибы"})
    assert r.status_code == 200, r.text
    assert r.json()["message"]["response_type"] == "suggestion"
    assert r.json()["message"]["message_id"] == 0
    assert r.json()["message"]["options"][0]["option_id"] == 1
    r = client.post("/api/send-guest-message", json={"content": "Курица и грибы", "history": [{"sender": "user", "message_id": 0, "message": "Без лука"}]})
    assert r.status_code == 200, r.text

    db = next(app.dependency_overrides[get_db]())
    assert db.scalars(select(User)).all() == []
    assert db.scalars(select(Chat)).all() == []
    assert db.scalars(select(Message)).all() == []
    db.close()


def test_guest_followup_and_refusal(client, monkeypatch):
    from app.routers import frontend_guest as routes

    monkeypatch.setattr(routes, "suggest_recipes", lambda q: {"answer": "Ничего не нашлось", "options": []})
    r = client.post("/api/send-guest-message", json={"content": "Космическая еда"})
    assert r.status_code == 200
    assert r.json()["message"]["response_type"] == "fail"
    doc = RecipeDoc(id="D01", title="Курица", ingredients=(("Курица", "200 г"),), cooking_time_minutes=20)
    monkeypatch.setattr(routes, "get_engine", lambda: SimpleNamespace(get_recipe=lambda name: doc if name == "D01" else (_ for _ in ()).throw(KeyError())))
    monkeypatch.setattr(routes, "answer_with_recipe", lambda q, docid: {"answer": "Приготовьте курицу", "sources": [docid], "recipe": None})
    ok = client.post("/api/send-guest-follow-up", json={"option_id": 1})
    assert ok.status_code == 200, ok.text
    assert ok.json()["message"]["response_type"] == "recipe"
    assert ok.json()["message"]["nutritional_value"] is None
    assert client.post("/api/send-guest-follow-up", json={"option_id": 9999}).status_code == 404
    assert client.post("/api/send-guest-message", json={"content": "   "}).status_code == 422
    assert client.post("/api/send-guest-message", json={"content": "Курица", "history": [{}] * 21}).status_code == 422
    assert client.post("/api/send-guest-message", json={"content": "Курица"}, headers={"Origin": "https://bad.example"}).status_code == 403


def test_admin_guard_and_statistics(client):
    assert client.post("/api/get-global-user-stats", json={}).status_code == 401
    register(client)
    assert client.post("/api/get-global-user-stats", json={}).status_code == 403
    db = next(app.dependency_overrides[get_db]())
    user = db.scalar(select(User).where(User.username == "teststudent"))
    user.role = "admin"
    db.commit()
    user_id = user.id
    db.close()

    r = client.post("/api/get-global-user-stats", json={})
    assert r.status_code == 200, r.text
    assert r.json()["user_count"] == 1
    assert isinstance(r.json()["growth_percent"], (int, float))

    r = client.post("/api/get-timed-global-stats", json={"time_span": 7})
    assert r.status_code == 200, r.text
    assert set(r.json()) == {"active_user_stats", "new_chat_stats", "new_message_stats"}
    for value in r.json().values():
        assert isinstance(value["growth"], (int, float))

    r = client.post("/api/get-user-details", json={"user_id": user_id})
    assert r.status_code == 200, r.text
    assert r.json()["role"] == "admin"
    datetime.fromisoformat(r.json()["join_date"])
    assert isinstance(r.json()["last_activity_records"], list)

    r = client.post("/api/get-user-chat-list", json={"user_id": user_id, "last_chat_id": 0})
    assert r.status_code == 200, r.text
    assert r.json() == {"chats": [], "records_total": 0}

    filters = {name: "off" for name in ("name", "chats_total", "active_chats", "messages_total", "messages_period", "last_activity")}
    filters["name"] = "asc"
    r = client.post("/api/get-timed-user-stats", json={"time_span": 7, "filters": filters, "last_user_id": 0, "query": ""})
    assert r.status_code == 200, r.text
    assert r.json()["records_total"] == 1
    assert r.json()["records"][0]["user_id"] == user_id

    assert client.post("/api/get-user-details", json={"user_id": 9000}).status_code == 404
    assert client.post("/api/get-timed-global-stats", json={"time_span": 0}).status_code == 422
    assert client.post("/api/get-global-user-stats", json={}, headers={"Origin": "https://bad.example"}).status_code == 403


def test_admin_soft_deleted_chat_in_results(client):
    register(client, "admintest")
    db = next(app.dependency_overrides[get_db]())
    u = db.scalar(select(User).where(User.username == "admintest"))
    u.role = "admin"
    cid = u.id
    db.commit()
    db.close()
    chat_id = client.post("/api/create-chat", json={"message": "Суп из моркови"}).json()["chat_id"]
    assert client.post("/api/delete-chat", json={"chat_id": chat_id}).status_code == 200
    r = client.post("/api/get-user-chat-list", json={"user_id": cid, "last_chat_id": 0})
    assert r.status_code == 200, r.text
    assert r.json()["chats"][0]["status"] == "deleted"
    assert r.json()["records_total"] == 1
