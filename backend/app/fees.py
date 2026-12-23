"""The commitment fee: accepted learners pay it, or get a waiver, before their labs open.

A learner's fee_status:
  none      nothing to pay (accepted while the fee was off)
  due       waiting for them to pay or ask for a waiver
  declined  their waiver request was declined, so they still have to pay
  sent      they say they've paid; the team checks the bank account
  asked     they've asked for a waiver; an admin decides
  paid / waived   their place is confirmed
"""
from datetime import timedelta

from sqlalchemy import select, true

from .models import Learner, Settings
from .progress import lagos_today

CONFIRMED = ("none", "paid", "waived")


def amount_for(s, occupation):
    return s.fee_working if occupation == "working" else s.fee_student


def deadline(s):
    return (lagos_today() + timedelta(days=s.fee_days)).isoformat()


def charge(s, learner, occupation):
    """Set what a newly accepted learner owes. The amount is fixed now, so later price changes don't affect them."""
    amount = amount_for(s, occupation) if s.fee_on else 0
    if amount:
        learner.fee_amount, learner.fee_status, learner.fee_due_on = amount, "due", deadline(s)


def owes(s, learner):
    return s.fee_on and learner.fee_status not in CONFIRMED


def confirmed(s):
    """An SQL condition for learners whose place is confirmed."""
    return Learner.fee_status.in_(CONFIRMED) if s.fee_on else true()


def naira(amount):
    return f"₦{amount:,}"


def public(s):
    return {"student": s.fee_student, "working": s.fee_working, "days": s.fee_days, "use": s.fee_use} if s.fee_on else None


def settings(db):
    return db.scalar(select(Settings))
