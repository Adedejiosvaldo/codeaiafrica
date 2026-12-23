"""Automatic emails. Run once a day, from /api/cron/daily (see .github/workflows/daily.yml) or `python -m app.cli daily` (a server's cron).

Wednesday and Thursday: a friendly reminder to anyone who hasn't started this week's lab.
Friday: the weekly summary, to every admin and TA.
Three months after the course: the follow-up survey.
Running it twice is safe: each email is recorded, and goes out once.
"""
from datetime import date, timedelta

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from . import course, mailer, progress
from .models import AdminUser, AuditLog, JobRun, Learner, SentEmail, Settings

BATCH = 60  # emails per run, so a run finishes before a hosting time limit; the next run carries on
FOLLOW_UP_AFTER = timedelta(weeks=12 + 13)
FOLLOW_UP_UNTIL = FOLLOW_UP_AFTER + timedelta(weeks=8)


def _send_once(app, db, learner, kind, message):
    """Claim the email first, so two runs at the same time can't both send it."""
    row = SentEmail(learner_id=learner.id, kind=kind)
    db.add(row)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        return False
    try:
        app.state.mailer.send(learner.email, *message)
        return True
    except Exception as error:  # let tomorrow's run try again
        print(f"Email {kind} to learner {learner.id} failed: {type(error).__name__}")
        db.delete(row)
        db.commit()
        return False


def _already(db, kind):
    return set(db.scalars(select(SentEmail.learner_id).where(SentEmail.kind == kind)))


def send_nudges(app, db, today=None):
    s = db.scalar(select(Settings))
    week = progress.schedule(s.start_date, today)["current_week"]
    if not 1 <= week <= 12:
        return 0
    kind, sent = f"nudge-w{week}", 0
    skip = _already(db, kind)
    for l in progress.load_learners(db):
        if sent >= BATCH:
            break
        if l.id in skip or any(x.week == week for x in [*l.lab_steps, *l.submissions]):
            continue
        behind = sum(w not in {x.week for x in l.submissions} for w in range(1, week))
        sent += _send_once(app, db, l, kind, mailer.nudge(app.state.config, l, week, course.WEEK_BY_NUMBER[week]["title"], behind))
    return sent


def send_follow_ups(app, db, today=None):
    s = db.scalar(select(Settings))
    try:
        start = date.fromisoformat(s.start_date)
    except ValueError:
        return 0
    if not start + FOLLOW_UP_AFTER <= (today or progress.lagos_today()) <= start + FOLLOW_UP_UNTIL:
        return 0
    skip, sent = _already(db, "follow-up"), 0
    for l in db.scalars(select(Learner)).all():
        if sent >= BATCH:
            break
        if l.id in skip or l.follow_up or not l.submissions:
            continue
        sent += _send_once(app, db, l, "follow-up", mailer.follow_up(app.state.config, l))
    return sent


def send_summary(app, db, emails, today=None):
    data = progress.weekly_summary(db, db.scalar(select(Settings)), today)
    message = (f"Akada Labs: week {data['week']} summary", progress.summary_text(data, app.state.config.public_url))
    for email in emails:
        app.state.mailer.send(email, *message)


def daily(app, today=None):
    """Everything due today. Returns what was sent."""
    today = today or progress.lagos_today()
    done = {"nudges": 0, "summary": 0, "follow_ups": 0}
    if not app.state.mailer.enabled:
        return {**done, "note": "Email isn't set up, so nothing was sent."}
    with app.state.db.Session() as db:
        s = db.scalar(select(Settings))
        week = progress.schedule(s.start_date, today)["current_week"]
        if s.nudges_on and today.weekday() in (2, 3):
            done["nudges"] = send_nudges(app, db, today)
        if s.nudges_on and today.weekday() == 4 and 1 <= week <= 12:
            db.add(JobRun(key=f"summary-{today.isoformat()}"))
            try:
                db.commit()
                emails = list(db.scalars(select(AdminUser.email)))
                try:
                    send_summary(app, db, emails, today)
                    done["summary"] = len(emails)
                except Exception as error:
                    print(f"Weekly summary failed: {type(error).__name__}")
            except IntegrityError:
                db.rollback()
        done["follow_ups"] = send_follow_ups(app, db, today)
        if any(done.values()):
            db.add(AuditLog(admin_email="system", action="automatic emails",
                            detail=", ".join(f"{v} {k.replace('_', ' ')}" for k, v in done.items() if v)))
            db.commit()
    return done
