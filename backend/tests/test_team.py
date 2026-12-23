"""The team's side: what to do next, one page per learner, groups, and automatic emails."""
from datetime import timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select

from app import jobs, progress
from app.mailer import MemoryMailer
from app.models import Learner, SentEmail, now
from test_community import accepted
from test_course_flow import finish, start_course


@pytest.fixture
def tokens(client, admin, open_applications):
    names = ["Ada Obi", "Bola Ige", "Chidi Eze"]
    return {n.split()[0]: accepted(client, admin, email=f"{n.split()[0].lower()}@x.com", name=n) for n in names}


def ids(admin):
    return {l["name"].split()[0]: l["id"] for l in admin.get("/api/admin/learners").json()["learners"]}


def test_home_follows_the_course(client, admin, tokens):
    assert admin.get("/api/admin/home").json()["stage"] == "applications"
    for week, stage in ((2, "course"), (11, "finish"), (14, "after")):
        start_course(admin, week)
        assert admin.get("/api/admin/home").json()["stage"] == stage


def test_todos_appear_and_clear(client, admin, tokens):
    start_course(admin, 2)
    keys = lambda: {t["key"]: t["count"] for t in admin.get("/api/admin/home").json()["todos"]}  # noqa: E731
    assert keys()["risk"] == 3 and keys()["groups"] == 3 and keys()["attendance"] == 1 and keys()["recording"] == 1
    admin.post("/api/admin/groups/auto")
    admin.put("/api/admin/attendance/2", json={"present": list(ids(admin).values())})
    admin.put("/api/admin/sessions/2", json={"recording_url": "https://youtu.be/x", "summary": "Tokens and memory."})
    assert not {"groups", "attendance", "recording"} & set(keys())
    week2 = client.get(f"/api/learner/{tokens['Ada']}").json()["weeks"][1]
    assert week2["recording_url"] == "https://youtu.be/x" and week2["session_summary"] == "Tokens and memory."
    assert week2["summary"].startswith("A chat that remembers")  # the week's own description is still there


def test_at_risk_list(client, admin, tokens):
    start_course(admin, 2)
    finish(client, tokens["Ada"], 1)
    admin.put("/api/admin/attendance/2", json={"present": [ids(admin)["Ada"]]})
    rows = {r["name"].split()[0]: r["reasons"] for r in admin.get("/api/admin/at-risk").json()}
    assert "Ada" not in rows
    assert rows["Bola"] == ["Hasn't started yet", "Missed the week 2 session"]
    admin.patch(f"/api/admin/learners/{ids(admin)['Bola']}", json={"contacted": True})
    assert [r["name"] for r in admin.get("/api/admin/at-risk").json()] == ["Chidi Eze"]


def test_nobody_is_at_risk_before_the_course(client, admin, tokens):
    assert admin.get("/api/admin/at-risk").json() == []


def test_learner_page(client, admin, tokens):
    start_course(admin, 2)
    finish(client, tokens["Ada"], 1)
    lid = ids(admin)["Ada"]
    admin.post(f"/api/admin/learners/{lid}/notes", json={"text": "Shares a phone with her sister."})
    p = admin.get(f"/api/admin/learners/{lid}").json()
    assert p["weeks"][0]["done"] and p["weeks"][0]["reflection"]["text"] and p["agent"]["pieces"]
    assert p["notes"][0]["text"].startswith("Shares") and p["streak"]["weeks"] == 1
    assert "Shares a phone" not in client.get(f"/api/learner/{tokens['Ada']}").text
    assert admin.get("/api/admin/learners/999").status_code == 404
    assert client.get(f"/api/admin/learners/{lid}").status_code == 401


def test_groups_are_balanced_and_stable(client, admin, open_applications):
    for i in range(11):
        client.post("/api/applications", json={**__import__("conftest").application(email=f"p{i}@x.com", name=f"Person {i:02}"),
                                               "coded_before": "yes" if i < 3 else "never"})
    for row in admin.get("/api/admin/applications").json():
        admin.patch(f"/api/admin/applications/{row['id']}", json={"status": "accepted"})
    admin.post("/api/admin/groups/auto")
    rows = admin.get("/api/admin/learners").json()["learners"]
    groups = {}
    for r in rows:
        groups.setdefault(r["group_no"], []).append(r["name"])
    assert sorted(map(len, groups.values())) == [3, 4, 4]
    assert all(any(int(n.split()[1]) < 3 for n in g) for g in groups.values()), "each group has someone who has coded"
    before = {r["name"]: r["group_no"] for r in rows}
    assert "already" in admin.post("/api/admin/groups/auto").json()["message"]
    assert before == {r["name"]: r["group_no"] for r in admin.get("/api/admin/learners").json()["learners"]}
    g = client.get(f"/api/learner/{rows[0]['token']}").json()["group"]
    assert g["size"] == len(g["names"]) + 1 and "email" not in g


def test_summary_shows_where_people_get_stuck(client, admin, tokens):
    start_course(admin, 1)
    finish(client, tokens["Ada"], 1, only={"first-call", "quotes"})
    client.put(f"/api/learner/{tokens['Ada']}/labs/1/steps/variables/code", json={"code": "x", "failed": True})
    s = admin.get("/api/admin/summary").json()
    assert s["started"] == 1 and s["finished"] == 0
    assert s["stuck"][0]["step"] == "variables" and s["stuck"][0]["stopped_here"] == 1 and s["stuck"][0]["failed_checks"] == 1


def monday(week=3):
    """A Monday, in the given course week, for a course that starts on a Saturday."""
    today = progress.lagos_today()
    start = today - timedelta(days=(today.weekday() - 5) % 7) - timedelta(weeks=30)
    return start, start + timedelta(weeks=week - 1, days=2)


def test_automatic_emails_go_out_once(app, client, admin, tokens):
    app.state.mailer = MemoryMailer()
    start, mon = monday()
    s = admin.get("/api/admin/settings").json()
    admin.put("/api/admin/settings", json={**s, "start_date": start.isoformat()})
    finish(client, tokens["Ada"], 3, only={"dicts"})
    assert jobs.daily(app, mon)["nudges"] == 0
    wednesday = mon + timedelta(days=2)
    assert jobs.daily(app, wednesday)["nudges"] == 2
    assert jobs.daily(app, wednesday + timedelta(days=1))["nudges"] == 0
    assert {m["to"] for m in app.state.mailer.sent} == {"bola@x.com", "chidi@x.com"}
    assert "week 3" in app.state.mailer.sent[0]["subject"] and "/learn/" in app.state.mailer.sent[0]["text"]
    friday = mon + timedelta(days=4)
    assert jobs.daily(app, friday)["summary"] == 1 and jobs.daily(app, friday)["summary"] == 0
    assert "Where people got stuck" in app.state.mailer.sent[-1]["text"]


def test_a_failed_email_is_tried_again(app, client, admin, tokens):
    class Broken(MemoryMailer):
        def send(self, *a):
            raise OSError("no connection")
    start_course(admin, 2)
    app.state.mailer = Broken()
    with app.state.db.Session() as db:
        assert jobs.send_nudges(app, db) == 0
        assert db.scalars(select(SentEmail)).all() == []
        app.state.mailer = MemoryMailer()
        assert jobs.send_nudges(app, db) == 3


def test_follow_up_email_three_months_later(app, client, admin, tokens):
    app.state.mailer = MemoryMailer()
    start, _ = monday()
    s = admin.get("/api/admin/settings").json()
    admin.put("/api/admin/settings", json={**s, "start_date": start.isoformat()})
    finish(client, tokens["Ada"], 1)
    due = start + jobs.FOLLOW_UP_AFTER
    assert jobs.daily(app, due - timedelta(days=1))["follow_ups"] == 0
    assert jobs.daily(app, due)["follow_ups"] == 1, "only people who took part"
    assert jobs.daily(app, due + timedelta(days=1))["follow_ups"] == 0


def test_cron_url_needs_the_secret(app, client):
    assert client.get("/api/cron/daily").status_code == 404
    assert client.get("/api/cron/daily", headers={"Authorization": "Bearer None"}).status_code == 404
    app.state.config.cron_secret = "s3cret"
    assert client.get("/api/cron/daily", headers={"Authorization": "Bearer wrong"}).status_code == 404
    r = client.get("/api/cron/daily", headers={"Authorization": "Bearer s3cret"})
    assert r.status_code == 200 and "isn't set up" in r.json()["note"]


def test_a_ta_can_follow_up_but_not_change_settings(app, client, admin, tokens):
    admin.post("/api/admin/team", json={"email": "ta@x.com", "name": "Temi", "password": "a long password", "role": "ta"})
    ta = TestClient(app)
    ta.post("/api/admin/login", json={"email": "ta@x.com", "password": "a long password"})
    start_course(admin, 2)
    assert all(not t["admin_only"] for t in ta.get("/api/admin/home").json()["todos"])
    assert ta.patch(f"/api/admin/learners/{ids(admin)['Ada']}", json={"contacted": True}).status_code == 200
    assert ta.put("/api/admin/settings", json=admin.get("/api/admin/settings").json()).status_code == 403


def test_deleting_someone_removes_all_the_new_data(app, client, admin, tokens):
    finish(client, tokens["Ada"], 1)
    client.post(f"/api/learner/{tokens['Ada']}/help", json={"week": 1, "step_id": "talk", "question": "Please help me", "for_team": True})
    client.put(f"/api/learner/{tokens['Ada']}/follow-up", json={"agent_in_use": "me", "outcome": "job"})
    lid = ids(admin)["Ada"]
    admin.post(f"/api/admin/learners/{lid}/notes", json={"text": "A note"})
    app_id = next(a["id"] for a in admin.get("/api/admin/applications").json() if a["name"] == "Ada Obi")
    assert admin.delete(f"/api/admin/applications/{app_id}").status_code == 200
    from app.models import FollowUp, HelpMessage, LabCode, LearnerNote
    with app.state.db.Session() as db:
        assert db.get(Learner, lid) is None
        for model in (FollowUp, HelpMessage, LabCode, LearnerNote):
            assert db.scalars(select(model).where(model.learner_id == lid)).all() == [], model


def test_contacted_people_come_back_after_a_week(app, admin, tokens):
    start_course(admin, 2)
    with app.state.db.Session() as db:
        for l in db.scalars(select(Learner)):
            l.contacted_at = now() - timedelta(days=8)
        db.commit()
    assert len(admin.get("/api/admin/at-risk").json()) == 3
