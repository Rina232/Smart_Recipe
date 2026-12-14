"""Vue `types.ts` chat management routes, keeping old API intact."""
from unittest.mock import patch


def sign_up(client, login="frontend", nickname="Тестовый Пользователь"):
    response = client.post("/api/register", json={
        "login": login, "nickname": nickname, "password": "Supersecret123!",
    })
    assert response.status_code == 201, response.text
    assert client.cookies.get("user_cookie")


def test_chat_title_is_generated_by_rag(client):
    sign_up(client)
    with patch("app.routers.frontend_chats.generate_chat_title", lambda message: "Курица с грибами"):
        r = client.post("/api/create-chat", json={"message": "Что приготовить из курицы и грибов?"})
    assert r.status_code == 201, r.text
    assert r.json()["name"] == "Курица с грибами"


def test_create_list_rename_delete(client):
    assert client.post("/api/get-chat-list", json={}).status_code == 401
    sign_up(client)
    assert client.post("/api/create-chat", json={"message": "   "}).status_code == 422
    r = client.post("/api/create-chat", json={"message": "  Паста с грибами  "})
    assert r.status_code == 201, r.text
    cid = r.json()["chat_id"]
    assert r.json()["name"] == "Паста с грибами"
    second = client.post("/api/create-chat", json={"message": "Гречка с курицей"})
    assert second.status_code == 201, second.text
    lst = client.post("/api/get-chat-list", json={})
    assert lst.status_code == 200 and len(lst.json()["chats"]) == 2, lst.text
    r = client.post("/api/rename-chat", json={"chat_id": cid, "name": "  Ужин  "})
    assert r.status_code == 200 and r.json()["name"] == "Ужин", r.text
    assert client.post("/api/rename-chat", json={"chat_id": cid, "name": " "}).status_code == 422
    deleted = client.post("/api/delete-chat", json={"chat_id": cid})
    assert deleted.status_code == 200 and deleted.json()["name"] == "Ужин", deleted.text
    assert client.post("/api/delete-chat", json={"chat_id": cid}).status_code == 404
    assert len(client.post("/api/get-chat-list", json={}).json()["chats"]) == 1
    assert client.get(f"/chats/{cid}").status_code == 401  # legacy requires Bearer


def test_cross_user_and_bad_origin(client):
    sign_up(client)
    cid = client.post("/api/create-chat", json={"message": "Секретный чат"}).json()["chat_id"]
    assert client.post(
        "/api/rename-chat", json={"chat_id": cid, "name": "Не должен обновиться"},
        headers={"Origin": "https://bad.example"},
    ).status_code == 403
    sign_up(client, login="another", nickname="Другой Пользователь")
    assert client.post("/api/rename-chat", json={"chat_id": cid, "name": "Чужое"}).status_code == 404
    assert client.post("/api/delete-chat", json={"chat_id": cid}).status_code == 404
    assert client.post("/api/get-chat-list", json={}).json()["chats"] == []
