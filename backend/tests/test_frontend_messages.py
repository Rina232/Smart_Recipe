"""Frontend typed RAG dialogue contract, with mocked LLM calls."""

from types import SimpleNamespace

from rag.corpus import RecipeDoc


def register(client, login="messtest"):
    r = client.post("/api/register", json={
        "login": login, "nickname": "Тестовый Пользователь", "password": "Supersecret123!",
    })
    assert r.status_code == 201, r.text


def new_chat(client, message="Что приготовить из курицы?"):
    r = client.post("/api/create-chat", json={"message": message})
    assert r.status_code == 201, r.text
    return r.json()["chat_id"]


def fake_suggestions(_question):
    return {
        "answer": "Вот подходящие рецепты:\n1. Курица с грибами",
        "options": [
            {"id": "D01", "title": "Курица с грибами", "description": "Подходит",
             "recipe": {"title": "Курица с грибами", "cooking_time_minutes": 40,
                        "image_url": None, "calories_kcal": None, "protein_g": None,
                        "fat_g": None, "carbs_g": None}},
            {"id": "D02", "title": "Куриный суп", "description": "Суп",
             "recipe": None},
        ],
    }


def fake_recipe(_question, recipe_id):
    assert recipe_id == "D01"
    return {
        "answer": "Курица с грибами\nОбжарьте грибы.\nДобавьте курицу.",
        "sources": ["D01"],
        "recipe": {"title": "Курица с грибами", "cooking_time_minutes": 40,
                   "image_url": None, "calories_kcal": None, "protein_g": None,
                   "fat_g": None, "carbs_g": None, "ingredients": ["Курица — 300 г"]},
    }


def test_send_message_and_history(client, monkeypatch):
    import app.routers.frontend_messages as routes
    assert client.post("/api/get-chat-details", json={"chat_id": 1}).status_code == 401
    register(client)
    cid = new_chat(client)
    monkeypatch.setattr(routes, "suggest_recipes", fake_suggestions)

    r = client.post("/api/send-message", json={"chat_id": cid, "content": "  курица и грибы  "})
    assert r.status_code == 200, r.text
    assistant = r.json()["message"]
    assert assistant["sender"] == "llm" and assistant["response_type"] == "suggestion"
    assert [x["option_id"] for x in assistant["options"]] == [1, 2]
    assert assistant["options"][0]["nutritional_value"] is None
    assert assistant["options"][0]["image_url"] is None
    assert assistant["message_id"] > 0

    history = client.post("/api/get-chat-details", json={"chat_id": cid})
    assert history.status_code == 200, history.text
    messages = history.json()["messages"]
    assert len(messages) == 2
    assert messages[0]["sender"] == "user" and messages[0]["message"] == "курица и грибы"
    assert messages[1] == assistant


def test_send_message_passes_chat_history_to_rag(client, monkeypatch):
    import app.routers.frontend_messages as routes
    register(client)
    cid = new_chat(client)
    seen = []
    monkeypatch.setattr(routes, "compose_question", lambda question, history: f"{' | '.join(history)} || {question}")
    monkeypatch.setattr(routes, "suggest_recipes", lambda question: seen.append(question) or fake_suggestions(question))
    assert client.post("/api/send-message", json={"chat_id": cid, "content": "курица"}).status_code == 200
    assert client.post("/api/send-message", json={"chat_id": cid, "content": "убери лук"}).status_code == 200
    assert seen == ["курица", "курица || убери лук"]


def test_follow_up_persists_without_invented_nutrition(client, monkeypatch):
    import app.routers.frontend_messages as routes
    register(client)
    cid = new_chat(client)
    monkeypatch.setattr(routes, "suggest_recipes", fake_suggestions)
    monkeypatch.setattr(routes, "answer_with_recipe", fake_recipe)
    doc = RecipeDoc(id="D01", title="Курица с грибами", ingredients=(("Курица", "300 г"), ("Соль", "по вкусу")),
                    cooking_time_minutes=40)
    monkeypatch.setattr(routes, "get_engine", lambda: SimpleNamespace(get_recipe=lambda _id: doc))

    assert client.post("/api/send-follow-up", json={"chat_id": cid, "option_id": 1}).status_code == 409
    assert client.post("/api/send-message", json={"chat_id": cid, "content": "Курица"}).status_code == 200
    bad = client.post("/api/send-follow-up", json={"chat_id": cid, "option_id": 15})
    assert bad.status_code == 404
    r = client.post("/api/send-follow-up", json={"chat_id": cid, "option_id": 1})
    assert r.status_code == 200, r.text
    data = r.json()["message"]
    assert data["response_type"] == "recipe" and data["name"] == doc.title
    assert data["ingredient_list"][0] == {"name": "Курица", "quantity": 300.0, "unit": "г", "pluralize": False}
    assert data["ingredient_list"][1]["quantity"] is None
    assert data["ingredient_list"][1]["unit"] == "по вкусу"
    assert data["nutritional_value"] is None and data["image_url"] is None
    history = client.post("/api/get-chat-details", json={"chat_id": cid}).json()["messages"]
    assert len(history) == 3
    assert history[-1] == data
    legacy = client.get(f"/chats/{cid}")
    assert legacy.status_code == 401  # old API remains Bearer-only


def test_refusal_and_no_partial_when_rag_errors(client, monkeypatch):
    import app.routers.frontend_messages as routes
    register(client)
    cid = new_chat(client)
    monkeypatch.setattr(routes, "suggest_recipes", lambda _q: {"answer": "В корпусе нет ответа", "options": []})
    r = client.post("/api/send-message", json={"chat_id": cid, "content": "Неизвестный продукт"})
    assert r.status_code == 200 and r.json()["message"]["response_type"] == "fail", r.text

    def broken(_q):
        raise RuntimeError("Private key should never leak")
    monkeypatch.setattr(routes, "suggest_recipes", broken)
    assert client.post("/api/send-message", json={"chat_id": cid, "content": "Курица"}).status_code == 503
    data = client.post("/api/get-chat-details", json={"chat_id": cid}).json()["messages"]
    assert len(data) == 2

    monkeypatch.setattr(routes, "suggest_recipes", lambda _q: {"answer": "Bad", "options": [{"id": "foo", "title": "Bad"}]})
    assert client.post("/api/send-message", json={"chat_id": cid, "content": "Курица"}).status_code == 502
    data = client.post("/api/get-chat-details", json={"chat_id": cid}).json()["messages"]
    assert len(data) == 2


def test_access_control_and_empty_input(client, monkeypatch):
    import app.routers.frontend_messages as routes
    register(client, "firstuser")
    cid = new_chat(client)
    assert client.post("/api/send-message", json={"chat_id": cid, "content": " "}).status_code == 422
    client.post("/api/logout", json={})
    register(client, "seconduser")
    assert client.post("/api/get-chat-details", json={"chat_id": cid}).status_code == 404
    assert client.post("/api/send-message", json={"chat_id": cid, "content": "Курица"}).status_code == 404
    assert client.post("/api/send-follow-up", json={"chat_id": cid, "option_id": 1}).status_code == 404
    assert client.post("/api/send-message", headers={"Origin": "https://bad.example"}, json={"chat_id": cid, "content": "Курица"}).status_code == 403
