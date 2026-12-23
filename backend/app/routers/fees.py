"""Confirming a place: the learner's page, and the team's list of payments and waiver requests."""
from typing import Literal

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from .. import fees, mailer
from ..models import AdminUser, Learner, now
from ..progress import lagos_today
from ..ratelimit import limit
from ..security import audit, get_db, require_full_admin

router = APIRouter(prefix="/api/learner", tags=["learner"])
admin_router = APIRouter(prefix="/api/admin", tags=["admin"])


def anyone_with_a_place(token: str, db: Session = Depends(get_db)):
    """Like get_learner, but it also lets in people who haven't confirmed their place yet."""
    learner = db.scalar(select(Learner).where(Learner.token == token))
    if learner is None:
        raise HTTPException(404, "This link isn't valid. Check you copied all of it, or ask the team for yours.")
    return learner


def place_out(s, l):
    return {"first_name": l.name.split()[0], "cohort_name": s.cohort_name, "start_date": s.start_date,
            "confirmed": not fees.owes(s, l), "status": l.fee_status, "amount": l.fee_amount, "due_on": l.fee_due_on,
            "overdue": l.fee_due_on < lagos_today().isoformat(), "use": s.fee_use, "contact_email": s.contact_email,
            "bank": {"name": s.bank_name, "number": s.account_number, "holder": s.account_name}}


@router.get("/{token}/place")
def read_place(learner: Learner = Depends(anyone_with_a_place), db: Session = Depends(get_db)):
    return place_out(fees.settings(db), learner)


def still_owing(s, learner):
    if not fees.owes(s, learner):
        raise HTTPException(409, "Your place is already confirmed.")


class PaidIn(BaseModel):
    payer: str = Field(min_length=2, max_length=120)

    @field_validator("payer")
    @classmethod
    def real_name(cls, v):
        if len(v.strip()) < 2:
            raise ValueError("Enter the name on the account you paid from.")
        return v.strip()


@router.post("/{token}/place/paid", dependencies=[Depends(limit("place", 10, 3600))])
def say_paid(body: PaidIn, learner: Learner = Depends(anyone_with_a_place), db: Session = Depends(get_db)):
    s = fees.settings(db)
    still_owing(s, learner)
    learner.fee_status, learner.fee_payer, learner.fee_reason, learner.fee_updated_at = "sent", body.payer, "", now()
    db.commit()
    return place_out(s, learner)


class WaiverIn(BaseModel):
    reason: str = Field(max_length=1000)

    @field_validator("reason")
    @classmethod
    def a_real_reason(cls, v):
        if len(v.strip()) < 40:
            raise ValueError("Tell us a bit more, at least a sentence or two, so we can decide fairly.")
        return v.strip()


@router.post("/{token}/place/waiver", dependencies=[Depends(limit("place", 10, 3600))])
def ask_for_waiver(body: WaiverIn, learner: Learner = Depends(anyone_with_a_place), db: Session = Depends(get_db)):
    s = fees.settings(db)
    still_owing(s, learner)
    if learner.fee_status == "declined":
        raise HTTPException(409, "We've already looked at your request. Reply to our email if something has changed.")
    if learner.fee_status == "sent":
        raise HTTPException(409, "You told us you've paid, and we're checking it.")
    learner.fee_status, learner.fee_reason, learner.fee_updated_at = "asked", body.reason, now()
    db.commit()
    return place_out(s, learner)


# --------------------------------------------------------------------------- the team's side (admins only: reasons are private)

def payment_out(l, today):
    return {"id": l.id, "application_id": l.application_id, "name": l.name, "email": l.email, "token": l.token,
            "whatsapp": l.application.whatsapp, "occupation": l.application.occupation,
            "amount": l.fee_amount, "status": l.fee_status, "due_on": l.fee_due_on, "payer": l.fee_payer, "reason": l.fee_reason,
            "updated_at": l.fee_updated_at, "told": l.application.notified_status == "accepted", "overdue": l.fee_status in ("due", "declined") and l.fee_due_on < today}


def fee_learners(db):
    return db.scalars(select(Learner).options(selectinload(Learner.application))
                      .where(Learner.fee_status != "none").order_by(Learner.name)).all()


@admin_router.get("/payments")
def payments(admin: AdminUser = Depends(require_full_admin), db: Session = Depends(get_db)):
    today = lagos_today().isoformat()
    rows = [payment_out(l, today) for l in fee_learners(db)]
    paid = [r["amount"] for r in rows if r["status"] == "paid"]
    return {"on": fees.settings(db).fee_on, "rows": rows,
            "totals": {"paid": len(paid), "received": sum(paid), "waived": sum(r["status"] == "waived" for r in rows)}}


class DecisionIn(BaseModel):
    action: Literal["paid", "not_received", "waive", "decline", "undo", "release"]


# What each action is allowed to follow, so two admins working at once can't undo each other by accident
FROM = {"paid": ("due", "declined", "sent", "asked"), "not_received": ("sent",), "waive": ("due", "declined", "asked"),
        "decline": ("asked",), "undo": ("paid", "waived"), "release": ("due", "declined")}
LOG = {"paid": "confirmed payment", "not_received": "payment not found", "waive": "waived the fee", "decline": "declined a waiver",
       "undo": "reopened a payment", "release": "released an unpaid place"}


@admin_router.post("/payments/{learner_id}")
def decide(learner_id: int, body: DecisionIn, request: Request, tasks: BackgroundTasks,
           admin: AdminUser = Depends(require_full_admin), db: Session = Depends(get_db)):
    from .admin import has_activity
    l, s, cfg = db.get(Learner, learner_id), fees.settings(db), request.app.state.config
    if l is None:
        raise HTTPException(404, "No learner with that number.")
    if l.fee_status not in FROM[body.action]:
        raise HTTPException(409, f"{l.name}'s payment has changed since you opened this. Refresh and look again.")
    if body.action == "release" and has_activity(l):
        raise HTTPException(409, f"{l.name} has already started the course, so can't lose their place here.")
    email, message = l.email, None
    audit(db, admin, LOG[body.action], f"{l.name}, {fees.naira(l.fee_amount)}")
    if body.action == "release":
        app = l.application
        db.delete(l)
        app.learner = None
        app.status = app.notified_status = "rejected"
        app.place_lapsed = True
        message = mailer.place_lapsed(app.name, s.cohort_name)
    else:
        l.fee_status = {"paid": "paid", "waive": "waived", "decline": "declined"}.get(body.action, "due")
        l.fee_reason, l.fee_updated_at = "", now()  # a waiver reason is private, so it goes once it's been decided
        if body.action in ("paid", "waive"):
            message = mailer.accepted(cfg, l.name, l.token, s.cohort_name)
            l.application.notified_status = "accepted"
        else:
            l.fee_due_on = fees.deadline(s)
        if body.action == "decline":
            message = mailer.waiver_declined(cfg, l, s)
        if body.action == "not_received":
            message = mailer.payment_not_found(cfg, l, s)
    db.commit()
    mailed = bool(message and request.app.state.mailer.enabled)
    if mailed:
        tasks.add_task(mailer.send_many, request.app, [(email, *message)], admin.email)
    return {"message": "Done. We've emailed them." if mailed else "Done.", "emailed": mailed}
