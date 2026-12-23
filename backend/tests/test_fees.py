"""The commitment fee: offered, paid, waived, declined, or released."""
from datetime import timedelta

import pytest

from app.progress import lagos_today
from conftest import application

BANK = {"fee_on": True, "bank_name": "Example Bank", "account_number": "0123456789", "account_name": "Akada Labs"}
REASON = "I'm a final year student paying my own fees, and my family can't help this month."


def settings(admin, **changes):
    return admin.put("/api/admin/settings", json={**admin.get("/api/admin/settings").json(), **changes})


@pytest.fixture
def fee(admin, open_applications):
    assert settings(admin, **BANK).status_code == 200


class Outbox:
    enabled = True

    def __init__(self):
        self.sent = []

    def send(self, to, subject, text):
        self.sent.append((to, subject, text))


@pytest.fixture
def outbox(app):
    app.state.mailer = Outbox()
    return app.state.mailer.sent


def accept(client, admin, email="ngozi@example.com", **kw):
    assert client.post("/api/applications", json=application(email=email, **kw)).status_code == 201
    row = next(r for r in admin.get("/api/admin/applications").json() if r["email"] == email)
    admin.patch(f"/api/admin/applications/{row['id']}", json={"q9_score": 3})
    return admin.patch(f"/api/admin/applications/{row['id']}", json={"status": "accepted"}).json()["learner_token"]


def row(admin, token):
    return next(r for r in admin.get("/api/admin/payments").json()["rows"] if r["token"] == token)


def decide(admin, token, action):
    return admin.post(f"/api/admin/payments/{row(admin, token)['id']}", json={"action": action})


def test_the_fee_needs_bank_details_first(admin, client):
    assert client.get("/api/public/config").json()["fee"] is None
    assert settings(admin, fee_on=True).status_code == 422
    assert settings(admin, **{**BANK, "account_number": "123"}).status_code == 422
    assert settings(admin, **{**BANK, "account_number": "012 345 6789"}).json()["account_number"] == "0123456789"
    public = client.get("/api/public/config").json()
    assert public["fee"]["student"] == 1000 and public["fee"]["working"] == 2500 and "0123456789" not in str(public)


def test_with_the_fee_off_nobody_owes_anything(admin, client, open_applications):
    token = accept(client, admin)
    assert client.get(f"/api/learner/{token}").status_code == 200
    settings(admin, **BANK)  # turning it on later doesn't charge people already in
    assert client.get(f"/api/learner/{token}").status_code == 200


def test_labs_open_once_the_payment_is_confirmed(admin, client, fee, outbox):
    token = accept(client, admin)
    for path in ("", "/labs/1", "/agent", "/quiz/pre", "/ai/usage"):
        assert client.get(f"/api/learner/{token}{path}").status_code == 402, path
    place = client.get(f"/api/learner/{token}/place").json()
    assert place["amount"] == 1000 and place["bank"]["number"] == "0123456789" and not place["confirmed"]
    assert admin.get("/api/admin/learners").json()["learners"] == []
    admin.post("/api/admin/messages/decisions")
    assert "₦1,000" in outbox[-1][2] and "0123456789" in outbox[-1][2] and "waiver" in outbox[-1][2]
    assert client.post(f"/api/learner/{token}/place/paid", json={"payer": " "}).status_code == 422
    assert client.post(f"/api/learner/{token}/place/paid", json={"payer": "N Okafor"}).json()["status"] == "sent"
    assert client.get(f"/api/learner/{token}").status_code == 402  # saying so isn't enough
    assert {"payments"} <= {t["key"] for t in admin.get("/api/admin/home").json()["todos"]}
    assert decide(admin, token, "paid").json()["emailed"]
    assert "You're in" in outbox[-1][1]
    assert client.get(f"/api/learner/{token}").status_code == 200
    assert admin.get("/api/admin/payments").json()["totals"] == {"paid": 1, "received": 1000, "waived": 0}
    assert client.post(f"/api/learner/{token}/place/paid", json={"payer": "Again"}).status_code == 409
    assert decide(admin, token, "paid").status_code == 409  # a second click


def test_people_who_work_pay_more_and_prices_are_fixed_when_accepted(admin, client, fee):
    working = accept(client, admin, occupation="working")
    looking = accept(client, admin, email="l@x.com", occupation="looking")
    settings(admin, fee_student=2000, fee_working=5000)
    assert [row(admin, t)["amount"] for t in (working, looking)] == [2500, 1000]


def test_a_waiver_needs_a_real_reason_and_an_admin(admin, client, fee, outbox):
    token = accept(client, admin)
    assert client.post(f"/api/learner/{token}/place/waiver", json={"reason": "please"}).status_code == 422
    assert client.post(f"/api/learner/{token}/place/waiver", json={"reason": REASON}).json()["status"] == "asked"
    assert client.get(f"/api/learner/{token}").status_code == 402
    assert row(admin, token)["reason"] == REASON
    assert decide(admin, token, "waive").status_code == 200
    assert client.get(f"/api/learner/{token}").status_code == 200 and "You're in" in outbox[-1][1]
    assert row(admin, token)["reason"] == ""  # private, and no longer needed


def test_a_declined_waiver_can_still_be_paid(admin, client, fee, outbox):
    token = accept(client, admin)
    client.post(f"/api/learner/{token}/place/waiver", json={"reason": REASON})
    assert decide(admin, token, "decline").status_code == 200
    assert "can't waive" in outbox[-1][2]
    assert client.post(f"/api/learner/{token}/place/waiver", json={"reason": REASON}).status_code == 409
    assert client.post(f"/api/learner/{token}/place/paid", json={"payer": "N Okafor"}).status_code == 200


def test_tas_never_see_payments_or_reasons(app, admin, client, fee):
    from test_security import make_ta
    token = accept(client, admin)
    client.post(f"/api/learner/{token}/place/waiver", json={"reason": REASON})
    ta = make_ta(admin, app)
    assert ta.get("/api/admin/payments").status_code == 403
    assert "waivers" not in {t["key"] for t in ta.get("/api/admin/home").json()["todos"]}
    app_id = admin.get("/api/admin/applications").json()[0]["id"]
    assert "final year" not in ta.get(f"/api/admin/applications/{app_id}").text


def test_an_unpaid_place_goes_to_the_next_person(app, admin, client, fee, outbox):
    settings(admin, cap=1, waitlist_size=5)
    first = accept(client, admin)
    client.post("/api/applications", json=application(email="next@x.com", device="phone_only"))
    second = next(r for r in admin.get("/api/admin/applications").json() if r["email"] == "next@x.com")
    admin.patch(f"/api/admin/applications/{second['id']}", json={"q9_score": 3})
    admin.post("/api/admin/messages/decisions")
    from app.models import Learner
    with app.state.db.Session() as db:
        db.query(Learner).update({"fee_due_on": (lagos_today() - timedelta(days=1)).isoformat()})
        db.commit()
    assert row(admin, first)["overdue"]
    assert "unpaid" in {t["key"] for t in admin.get("/api/admin/home").json()["todos"]}
    assert decide(admin, first, "release").status_code == 200
    assert "wasn't confirmed in time" in outbox[-1][2]
    admin.post("/api/admin/selection/apply", json={})
    status = {r["email"]: r["status"] for r in admin.get("/api/admin/applications").json()}
    assert status == {"ngozi@example.com": "rejected", "next@x.com": "accepted"}
    sent = len(outbox)
    admin.post("/api/admin/messages/decisions")
    assert [m[0] for m in outbox[sent:]] == ["next@x.com"]  # the first person isn't told twice


def test_selection_never_takes_back_an_offered_or_paid_place(admin, client, fee, outbox):
    settings(admin, cap=1)
    token = accept(client, admin, device="phone_only")
    admin.post("/api/admin/messages/decisions")
    client.post("/api/applications", json=application(email="better@x.com"))
    better = next(r for r in admin.get("/api/admin/applications").json() if r["email"] == "better@x.com")
    admin.patch(f"/api/admin/applications/{better['id']}", json={"q9_score": 3})
    admin.post("/api/admin/selection/apply", json={})
    assert client.get(f"/api/learner/{token}/place").status_code == 200
    decide(admin, token, "paid")
    app_id = row(admin, token)["application_id"]
    r = admin.patch(f"/api/admin/applications/{app_id}", json={"status": "waitlisted"})
    assert r.status_code == 409 and "has paid" in r.json()["detail"]


def test_unconfirmed_people_get_no_course_emails(admin, client, fee, outbox):
    accept(client, admin)
    paid = accept(client, admin, email="paid@x.com")
    decide(admin, paid, "paid")
    sent = len(outbox)
    admin.post("/api/admin/announcements", json={"title": "Hello", "body": "First session", "email": True})
    admin.post("/api/admin/messages/learner-links", json={})
    assert {m[0] for m in outbox[sent:]} == {"paid@x.com"}
    assert [l["name"] for l in admin.get("/api/admin/attendance/1").json()] == ["Ngozi Okafor"]


def test_turning_the_fee_off_lets_everyone_in(admin, client, fee):
    token = accept(client, admin)
    settings(admin, fee_on=False)
    assert client.get(f"/api/learner/{token}").status_code == 200
