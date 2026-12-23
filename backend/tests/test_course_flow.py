"""The learner's journey through the API: saving code, passing steps, their agent, recaps and finishing."""
import io
import subprocess
import sys
import zipfile
from datetime import timedelta
from pathlib import Path

import pytest

from app import labs
from app.progress import lagos_today
from test_community import accepted


@pytest.fixture
def token(client, admin, open_applications):
    return accepted(client, admin)


def start_course(admin, week):
    s = admin.get("/api/admin/settings").json()
    start = lagos_today() - timedelta(weeks=week - 1)
    assert admin.put("/api/admin/settings", json={**s, "start_date": start.isoformat()}).status_code == 200


def finish(client, token, week, only=None):
    for step in labs.render(week)["steps"]:
        if step["stretch"] or (only and step["id"] not in only):
            continue
        body = {"code": step.get("solution", "")}
        if step["kind"] == "predict":
            body = {"choice": step["answer"]}
        if step["kind"] == "explain":
            body = {"code": "Because it predicts likely words and has no real information to look at."}
        r = client.post(f"/api/learner/{token}/labs/{week}/steps/{step['id']}", json=body)
        assert r.status_code == 200 and r.json()["ok"], r.text
    return r.json()


def test_drafts_follow_the_learner(client, token):
    url = f"/api/learner/{token}/labs/1/steps/first-call/code"
    assert client.put(url, json={"code": "print('half done')"}).status_code == 200
    client.put(url, json={"code": "print('half done')", "failed": True})
    saved = client.get(f"/api/learner/{token}/labs/1").json()["code"]["first-call"]
    assert saved["draft"] == "print('half done')" and saved["fails"] == 1 and saved["passed"] == ""
    assert client.put(url, json={"code": "x" * 20_001}).status_code == 422
    assert client.put(f"/api/learner/{token}/labs/1/steps/nope/code", json={"code": ""}).status_code == 404


def test_saving_a_new_draft_keeps_the_version_that_passed(client, token):
    good = 'print(ask("Say hello to Chidi in one short sentence."))'
    client.post(f"/api/learner/{token}/labs/1/steps/first-call", json={"code": good})
    client.put(f"/api/learner/{token}/labs/1/steps/first-call/code", json={"code": "broken("})
    saved = client.get(f"/api/learner/{token}/labs/1").json()["code"]["first-call"]
    assert saved["passed"] == good and saved["draft"] == "broken("


def test_questions_are_marked_on_the_server(client, token):
    lab = client.get(f"/api/learner/{token}/labs/1").json()
    quotes = next(s for s in lab["steps"] if s["id"] == "quotes")
    assert "answer" not in quotes and "why" not in quotes
    url = f"/api/learner/{token}/labs/1/steps/quotes"
    wrong = client.post(url, json={"choice": 0}).json()
    assert not wrong["ok"] and "quotes" not in wrong["passed"] and "answer" not in wrong
    assert not client.post(url, json={}).json()["ok"]
    right = client.post(url, json={"choice": 1}).json()
    assert right["ok"] and right["message"] and "quotes" in right["passed"]
    assert "why" in next(s for s in client.get(f"/api/learner/{token}/labs/1").json()["steps"] if s["id"] == "quotes")


def test_optional_steps_are_not_needed_to_finish(client, token):
    last = finish(client, token, 1)
    assert last["completed"] and last["newly_completed"]
    d = client.get(f"/api/learner/{token}").json()
    assert d["weeks"][0]["done"] and d["agent"]["abilities"][0]["unlocked"] and not d["agent"]["abilities"][1]["unlocked"]


def test_written_answers_reach_the_team_and_replies_come_back(client, admin, token):
    url = f"/api/learner/{token}/labs/1/steps/why"
    assert not client.post(url, json={"code": "idk"}).json()["ok"]
    text = "It predicts likely words, so it made up a price that sounded right."
    assert client.post(url, json={"code": text}).json()["ok"]
    [r] = admin.get("/api/admin/reflections?pending=true").json()
    assert r["text"] == text
    admin.patch(f"/api/admin/reflections/{r['id']}", json={"feedback": "Exactly right."})
    assert client.get(f"/api/learner/{token}").json()["weeks"][0]["reflection"]["feedback"] == "Exactly right."
    client.post(url, json={"code": text + " I will give it a tool."})
    assert len(admin.get("/api/admin/reflections?pending=true").json()) == 1, "a new answer needs a new reply"


def test_the_agents_name_comes_from_their_code(client, token):
    code = 'NAME = "Mama Put"\nPERSONA = f"You are {NAME}, a shop helper. Your style is warm."\n'
    r = client.post(f"/api/learner/{token}/labs/1/steps/identity", json={"code": code}).json()
    assert r["agent_name"] == "Mama Put"
    week2 = client.get(f"/api/learner/{token}/labs/2").json()
    assert "Mama Put" in week2["share"] and all(line in week2["setup"] for line in code.strip().splitlines())
    assert week2["caught_up"] == [1], "the reply step isn't done yet, so week 1 is partly filled in"


def test_theme_can_change_until_the_code_depends_on_it(client, token):
    assert client.put(f"/api/learner/{token}/agent", json={"theme": "money"}).status_code == 200
    assert "NGN15,500" in client.get(f"/api/learner/{token}/labs/3").json()["setup"]
    assert client.put(f"/api/learner/{token}/agent", json={"theme": "cars"}).status_code == 422
    client.post(f"/api/learner/{token}/labs/3/steps/parse", json={"code": "import json\ndef parse_json(t):\n    return json.loads(t)\n"})
    assert client.put(f"/api/learner/{token}/agent", json={"theme": "shop"}).status_code == 409
    assert not client.get(f"/api/learner/{token}").json()["agent"]["can_change_theme"]


def test_recap(client, token):
    lab = client.get(f"/api/learner/{token}/labs/2").json()
    assert len(lab["recap"]) == 3 and all(set(q) == {"id", "text", "options"} for q in lab["recap"]) and lab["recap_score"] is None
    url = f"/api/learner/{token}/labs/2/recap"
    assert client.post(url, json={"answers": [1, 2, 1]}).json()["score"] == 2
    assert client.post(url, json={"answers": [1, 2, 0]}).json()["score"] == 3
    assert client.get(f"/api/learner/{token}/labs/2").json()["recap_score"] == 2, "the first try is kept"
    assert client.post(f"/api/learner/{token}/labs/1/recap", json={"answers": [0, 0, 0]}).status_code == 404
    assert client.post(url, json={"answers": [0]}).status_code == 422


def test_recap_answers_are_valid_and_not_always_in_the_same_place():
    from app import course
    for week, questions in course.RECAPS.items():
        assert len(questions) == 3 and all(0 <= right < len(options) for _, options, right, _ in questions)
        assert len({right for _, _, right, _ in questions}) > 1, week


def test_paste_rule_ends_in_week_9_and_can_be_turned_off(client, admin, token):
    blocked = lambda w: client.get(f"/api/learner/{token}/labs/{w}").json()["block_paste"]  # noqa: E731
    assert blocked(1) and blocked(8) and not blocked(9)
    s = admin.get("/api/admin/settings").json()
    admin.put("/api/admin/settings", json={**s, "block_paste": False})
    assert not blocked(1)


def test_streak_forgives_two_missed_weeks(client, admin, token):
    start_course(admin, 5)
    finish(client, token, 1)
    finish(client, token, 4, only={"returns"})
    assert client.get(f"/api/learner/{token}").json()["streak"] == {"weeks": 2, "passes_left": 0, "this_week": False}
    finish(client, token, 5, only={"while"})
    assert client.get(f"/api/learner/{token}").json()["streak"]["weeks"] == 3
    start_course(admin, 7)
    assert client.get(f"/api/learner/{token}").json()["streak"]["weeks"] == 0


def test_agent_page_and_download(client, admin, token, tmp_path):
    empty = client.get(f"/api/learner/{token}/agent").json()
    assert empty["entry"] is None and not empty["download_ready"]
    assert client.get(f"/api/learner/{token}/agent/download").status_code == 403
    finish(client, token, 1)
    assert client.get(f"/api/learner/{token}/agent").json()["entry"] == "reply"
    finish(client, token, 4)
    assert client.get(f"/api/learner/{token}/agent").json()["entry"] == "run_agent"
    finish(client, token, 9)
    r = client.get(f"/api/learner/{token}/agent/download")
    with zipfile.ZipFile(io.BytesIO(r.content)) as z:
        z.extractall(tmp_path)
    folder = tmp_path / "my-agent"
    assert {"agent.py", "data.py", "app.py", "telegram_bot.py", "provider.py", "safety.py", "README.md"} <= {f.name for f in folder.iterdir()}
    assert "pretend-key" not in "".join(f.read_text() for f in folder.iterdir())
    # It really runs outside the course: load it, block a long message, and fail politely with no key
    test = ("import safety\nm = safety.new_chat()\n"
            "assert 'shorter' in safety.answer('a', 'x' * 2000, m)\n"
            "assert 'trouble' in safety.answer('a', 'hello', m) and len(m) == 1\n"
            "safety.run_agent = lambda text, messages: 'hi'\n"
            "assert [safety.answer('b', 'hello', m) for _ in range(21)][-1].startswith(\"I've reached\")\nprint('fine')")
    env = {"PATH": "/usr/bin:/bin"}
    done = subprocess.run([sys.executable, "-c", test], cwd=folder, env=env, capture_output=True, text=True, timeout=60)
    assert done.returncode == 0 and done.stdout.strip().endswith("fine"), done.stderr


def test_starter_files_are_valid_python():
    for f in (Path(labs.__file__).parent / "starter").glob("*.py"):
        compile(f.read_text(), f.name, "exec")


def test_certificate_needs_an_explanation(client, admin, token):
    s = admin.get("/api/admin/settings").json()
    admin.put("/api/admin/settings", json={**s, "labs_required": 1, "certificates_open": True})
    finish(client, token, 1)
    cert = client.get(f"/api/learner/{token}/certificate").json()
    assert not cert["available"] and cert["needs_explanation"]
    assert client.put(f"/api/learner/{token}/explanation", json={"link": "javascript:alert(1)"}).status_code == 422
    client.put(f"/api/learner/{token}/explanation", json={"link": "https://youtu.be/example"})
    assert "watch it" in client.get(f"/api/learner/{token}/certificate").json()["reason"]
    [row] = admin.get("/api/admin/explanations").json()
    assert row["link"] == "https://youtu.be/example" and row["explained_at"] is None
    admin.patch(f"/api/admin/learners/{row['id']}", json={"explained": True})
    assert client.get(f"/api/learner/{token}/certificate").json()["available"]


def test_follow_up(client, admin, token):
    start_course(admin, 13)
    assert client.get(f"/api/learner/{token}").json()["ask_follow_up"]
    url = f"/api/learner/{token}/follow-up"
    assert client.put(url, json={"agent_in_use": "maybe", "outcome": "job"}).status_code == 422
    client.put(url, json={"agent_in_use": "others", "outcome": "job", "story": "My aunt's shop uses it."})
    client.put(url, json={"agent_in_use": "me", "outcome": "freelance"})
    assert not client.get(f"/api/learner/{token}").json()["ask_follow_up"]
    r = admin.get("/api/admin/results").json()
    assert r["follow_up"]["answered"] == 1 and r["follow_up"]["outcomes"] == {"freelance": 1}


def test_guides_cover_the_weeks_without_labs(client, token):
    weeks = client.get(f"/api/learner/{token}").json()["weeks"]
    for w in weeks:
        assert w["interactive"] or len(w["guide"]) >= 4, w["week"]
    assert "Safety check" in str(weeks[10]["guide"])


def test_old_lab_steps_from_before_the_new_labs_do_no_harm(app, client, token):
    from sqlalchemy import select
    from app.models import LabStep, Learner
    with app.state.db.Session() as db:
        learner = db.scalar(select(Learner).where(Learner.token == token))
        db.add(LabStep(learner_id=learner.id, week=1, step_id="budget"))
        db.commit()
    assert client.get(f"/api/learner/{token}/labs/1").json()["passed"] == []
    assert client.post(f"/api/learner/{token}/labs/1/steps/quotes", json={"choice": 1}).json()["passed"] == ["quotes"]
