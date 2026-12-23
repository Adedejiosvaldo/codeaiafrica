"""The "I'm stuck" helper gives hints, never answers."""
import httpx
import pytest
from fastapi.testclient import TestClient

from app import helper, labs
from app.services import make_client
from conftest import ADMIN
from test_ai import ai_app, token  # noqa: F401  (fixtures)

# ruff: noqa: F811


def reply_with(ai_app, *messages):
    """The fake provider sends these messages in order, then repeats the last one."""
    seen = []

    def handle(request):
        import json
        seen.append(json.loads(request.content))
        m = messages[min(len(seen), len(messages)) - 1]
        return httpx.Response(200, json={"choices": [{"message": m if isinstance(m, dict) else {"role": "assistant", "content": m}}], "usage": {}})
    ai_app.state.http = make_client(httpx.MockTransport(handle))
    return seen


def ask(client, token, **kw):
    body = {"week": 2, "step_id": "chat-turn", "question": "I don't understand the gap", "code": "messages.____(", "error": "NameError", **kw}
    return client.post(f"/api/learner/{token}/help", json=body)


def test_hints_get_stronger_but_the_answer_is_never_sent_to_the_model(ai_app, token):
    seen = reply_with(ai_app, "What do we use to add something to the end of a list?")
    client = TestClient(ai_app)
    for level in range(3):
        r = ask(client, token).json()
        assert "end of a list" in r["reply"] and r["trace"] and r["remaining"] == 14 - level
        assert helper.LEVELS[level] in seen[-1]["messages"][0]["content"]
    step = labs.find_step(2, "chat-turn")
    sent = str(seen)
    assert step["hint"] not in sent and "messages.append({" not in sent


@pytest.mark.parametrize("week,step_id,leak", [
    (4, "for-real", "Sure! Just write `answer = run_agent(question)` and run it."),
    (2, "trim", "def trim(messages, limit=1500): then while size(messages) > limit and len(messages) > 2: then messages.pop(1) then return messages"),
    (1, "quotes", "The answer is that it shows Kano on the screen."),
])
def test_a_reply_that_gives_it_away_is_blocked_in_code(ai_app, token, week, step_id, leak):
    reply_with(ai_app, leak)
    r = ask(TestClient(ai_app), token, week=week, step_id=step_id, code="").json()
    assert leak not in r["reply"] and "question instead" in r["reply"]
    assert any("blocked" in t for t in r["trace"])


def test_it_can_search_the_course_but_cannot_loop_forever(ai_app, token):
    call = {"role": "assistant", "content": None, "tool_calls": [
        {"id": "c", "type": "function", "function": {"name": "search_course", "arguments": '{"idea": "list append"}'}}]}
    seen = reply_with(ai_app, call)
    r = ask(TestClient(ai_app), token).json()
    assert len(seen) == helper.MAX_ROUNDS and r["reply"]
    assert any("Searched the course" in t for t in r["trace"])


def test_search_never_returns_answers():
    for idea in ("list append", "agent loop", "json", "system prompt"):
        found = helper.search_course(idea, 9)
        assert found.startswith("Week") and "def run_agent(question, messages=None" not in found


def test_daily_limit_and_asking_a_person(ai_app, token):
    reply_with(ai_app, "Look at the first gap again.")
    ai_app.state.config.help_daily_limit = 1
    client, admin = TestClient(ai_app), TestClient(ai_app)
    admin.post("/api/admin/login", json=ADMIN)
    first = ask(client, token).json()
    assert ask(client, token).status_code == 429
    assert client.get(f"/api/learner/{token}/ai/usage").json()["used"] == 0, "hints don't use up lab calls"
    # A person can still help
    assert ask(client, token, for_team=True).status_code == 200
    client.post(f"/api/learner/{token}/help/{first['id']}/send-to-team")
    waiting = admin.get("/api/admin/help").json()["items"]
    assert len(waiting) == 2 and waiting[0]["learner"] == "Ngozi Okafor"
    admin.post(f"/api/admin/help/{first['id']}/resolve", json={"reply": "Try the word append."})
    assert len(admin.get("/api/admin/help").json()["items"]) == 1
    mine = client.get(f"/api/learner/{token}/help?week=2&step_id=chat-turn").json()["messages"]
    assert "Try the word append." in mine[0]["reply"] and mine[0]["resolved"]


def test_backup_provider_takes_over(ai_app, token):
    hosts = []

    def handle(request):
        hosts.append(request.url.host)
        if request.url.host == "fake":
            return httpx.Response(429, json={}, headers={"retry-after": "0.01"})
        assert request.headers["authorization"] == "Bearer second-key"
        return httpx.Response(200, json={"choices": [{"message": {"role": "assistant", "content": "from backup"}}]})
    ai_app.state.http = make_client(httpx.MockTransport(handle))
    cfg, client = ai_app.state.config, TestClient(ai_app)
    body = {"messages": [{"role": "user", "content": "hi"}]}
    assert client.post(f"/api/learner/{token}/ai/chat", json=body).status_code == 429
    cfg.ai_backup_base_url, cfg.ai_backup_api_key, cfg.ai_backup_model = "http://second/v1", "second-key", "m2"
    assert client.post(f"/api/learner/{token}/ai/chat", json=body).json()["message"]["content"] == "from backup"
    assert hosts[-1] == "second"
