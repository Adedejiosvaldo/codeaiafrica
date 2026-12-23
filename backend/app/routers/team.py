"""The team's Home page, one page per learner, groups, session notes, and results."""
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import course, jobs, labs, progress
from ..labcontent.themes import THEMES
from ..models import AdminUser, Learner, LearnerNote, SessionNote, Settings, now
from ..security import audit, get_db, require_admin
from .help import help_out
from .learner import passed_code, streak, valid_link

router = APIRouter(prefix="/api/admin", tags=["team"])
GROUP_SIZE = 5


def settings(db):
    return db.scalar(select(Settings))


@router.get("/home")
def home(admin: AdminUser = Depends(require_admin), db: Session = Depends(get_db)):
    s = settings(db)
    plan = progress.schedule(s.start_date)
    todos = [t for t in progress.todos(db, s) if admin.role == "admin" or not t["admin_only"]]
    return {"stage": progress.stage(s), "cohort_name": s.cohort_name, "applications_open": s.applications_open,
            "start_date": s.start_date, **plan, "todos": todos,
            "week_title": course.WEEK_BY_NUMBER[plan["current_week"]]["title"] if 1 <= plan["current_week"] <= 12 else ""}


@router.get("/summary")
def summary(admin: AdminUser = Depends(require_admin), db: Session = Depends(get_db)):
    return progress.weekly_summary(db, settings(db))


@router.get("/results")
def results(admin: AdminUser = Depends(require_admin), db: Session = Depends(get_db)):
    return progress.results(db, settings(db))


@router.get("/at-risk")
def at_risk(admin: AdminUser = Depends(require_admin), db: Session = Depends(get_db)):
    return progress.at_risk(db, settings(db))


# --------------------------------------------------------------------------- one learner

def find(db, learner_id):
    learner = db.get(Learner, learner_id)
    if learner is None:
        raise HTTPException(404, "No learner with that number.")
    return learner


@router.get("/learners/{learner_id}")
def learner_page(learner_id: int, request: Request, admin: AdminUser = Depends(require_admin), db: Session = Depends(get_db)):
    l, s = find(db, learner_id), settings(db)
    plan = progress.schedule(s.start_date)
    done = {sub.week: sub.value for sub in l.submissions}
    reflections = {r.week: r for r in l.reflections}
    attended = {a.week for a in l.attendance}
    code = {(c.week, c.step_id): c for c in l.lab_code}
    weeks = []
    for w in course.WEEKS:
        n = w["week"]
        steps = []
        if n in labs.LABS:
            passed = {st.step_id for st in l.lab_steps if st.week == n}
            for st in labs.render(n, l.theme, l.agent_name)["steps"]:
                c = code.get((n, st["id"]))
                steps.append({"id": st["id"], "title": st["title"], "stretch": st["stretch"], "passed": st["id"] in passed,
                              "fails": c.fails if c else 0, "code": c.draft if c else ""})
        r = reflections.get(n)
        weeks.append({"week": n, "title": w["title"], "done": n in done, "link": done[n] if str(done.get(n, "")).startswith("http") else "",
                      "attended": n in attended, "steps": steps,
                      "reflection": {"id": r.id, "text": r.text, "feedback": r.feedback, "feedback_by": r.feedback_by} if r else None})
    app = l.application
    return {
        "id": l.id, "name": l.name, "email": l.email, "whatsapp": app.whatsapp if app else "", "token": l.token,
        "link": f"{request.app.state.config.public_url.rstrip('/')}/learn/{l.token}",
        "city": app.city if app else "", "device": app.device if app else "", "coded_before": app.coded_before if app else "",
        "problem": app.problem if app else "", "group_no": l.group_no, "weeks": weeks,
        "risks": progress.risk_reasons(l, plan["current_week"], progress.latest_attendance(db)),
        "last_active": progress.last_active(l), "contacted_at": progress.aware(l.contacted_at),
        "streak": streak(l, plan["current_week"]), "current_week": plan["current_week"],
        "quiz": {q.phase: q.score for q in l.quiz_attempts}, "recaps": {r.week: r.score for r in l.recaps},
        "agent": {"name": l.agent_name, "theme": THEMES[l.theme]["label"],
                  "pieces": [p for p in labs.agent_pieces(max(done, default=0), l.theme, l.agent_name, passed_code(l)) if p["mine"]]},
        "capstone": {"title": l.capstone.title, "description": l.capstone.description} if l.capstone else None,
        "help": [help_out(m) for m in sorted(l.help_messages, key=lambda m: -m.id)[:20]],
        "notes": [{"id": n.id, "author": n.author, "text": n.text, "created_at": progress.aware(n.created_at)}
                  for n in sorted(l.notes, key=lambda n: -n.id)],
        "explanation_link": l.explanation_link, "explained_at": progress.aware(l.explained_at),
    }


class LearnerPatch(BaseModel):
    group_no: int | None = Field(None, ge=0, le=200)  # 0 takes them out of their group
    contacted: bool | None = None
    explained: bool | None = None


@router.patch("/learners/{learner_id}")
def update_learner(learner_id: int, body: LearnerPatch, admin: AdminUser = Depends(require_admin), db: Session = Depends(get_db)):
    l = find(db, learner_id)
    if body.group_no is not None:
        l.group_no = body.group_no or None
        audit(db, admin, "changed group", f"{l.name}: {l.group_no or 'none'}")
    if body.contacted is not None:
        l.contacted_at = now() if body.contacted else None
    if body.explained is not None:
        l.explained_at = now() if body.explained else None
        audit(db, admin, "confirmed agent explanation" if body.explained else "removed agent explanation", l.name)
    db.commit()
    return {"message": "Saved."}


class NoteIn(BaseModel):
    text: str = Field(min_length=2, max_length=2000)


@router.post("/learners/{learner_id}/notes", status_code=201)
def add_note(learner_id: int, body: NoteIn, admin: AdminUser = Depends(require_admin), db: Session = Depends(get_db)):
    l = find(db, learner_id)
    l.notes.append(LearnerNote(learner_id=l.id, author=admin.name or admin.email, text=body.text.strip()))
    db.commit()
    return {"message": "Note saved. Only the team can see it."}


@router.get("/explanations")
def explanations(admin: AdminUser = Depends(require_admin), db: Session = Depends(get_db)):
    s = settings(db)
    return [{"id": l.id, "name": l.name, "link": l.explanation_link, "explained_at": progress.aware(l.explained_at),
             "labs_done": len(l.submissions), "eligible": len(l.submissions) >= s.labs_required,
             "agent_name": l.agent_name} for l in progress.load_learners(db)]


# --------------------------------------------------------------------------- groups

@router.post("/groups/auto")
def make_groups(admin: AdminUser = Depends(require_admin), db: Session = Depends(get_db)):
    """Put everyone without a group into one. Fills groups that have space, then makes new ones, and spreads people
    who have coded before (and people with laptops) so every group has someone to ask."""
    learners = progress.load_learners(db)
    sizes = {}
    for l in learners:
        if l.group_no:
            sizes[l.group_no] = sizes.get(l.group_no, 0) + 1
    waiting = [l for l in learners if l.group_no is None]
    experience = {"yes": 0, "a_little": 1, "never": 2}
    waiting.sort(key=lambda l: (experience.get(l.application.coded_before if l.application else "never", 2),
                                bool(l.application and l.application.device == "phone_only"), l.id))
    space = sum(max(0, GROUP_SIZE - n) for n in sizes.values())
    new = -(-max(0, len(waiting) - space) // GROUP_SIZE)
    first = max(sizes, default=0) + 1
    sizes.update({n: 0 for n in range(first, first + new)})
    for l in waiting:
        n = min(sizes, key=lambda g: (sizes[g], g))
        l.group_no = n
        sizes[n] += 1
    audit(db, admin, "made groups", f"{len(waiting)} learners placed")
    db.commit()
    return {"message": f"Placed {len(waiting)} learners in groups." if waiting else "Everyone already has a group."}


# --------------------------------------------------------------------------- Saturday sessions

@router.get("/sessions")
def sessions(admin: AdminUser = Depends(require_admin), db: Session = Depends(get_db)):
    notes = {n.week: n for n in db.scalars(select(SessionNote))}
    return [{"week": w["week"], "title": w["title"], "recording_url": notes[w["week"]].recording_url if w["week"] in notes else "",
             "summary": notes[w["week"]].summary if w["week"] in notes else ""} for w in course.WEEKS]


class SessionIn(BaseModel):
    recording_url: str = Field("", max_length=500)
    summary: str = Field("", max_length=6000)


@router.put("/sessions/{week}")
def save_session(week: int, body: SessionIn, admin: AdminUser = Depends(require_admin), db: Session = Depends(get_db)):
    if week not in course.WEEK_BY_NUMBER:
        raise HTTPException(404, "There's no such week.")
    if body.recording_url.strip() and not valid_link(body.recording_url):
        raise HTTPException(422, "Paste a full link that starts with https://")
    note = db.scalar(select(SessionNote).where(SessionNote.week == week))
    if note is None:
        note = SessionNote(week=week)
        db.add(note)
    note.recording_url, note.summary, note.updated_at = body.recording_url.strip(), body.summary.strip(), now()
    audit(db, admin, "updated session notes", f"week {week}")
    db.commit()
    return {"message": f"Week {week} saved. Learners see it on their week page."}


class RunIn(BaseModel):
    job: Literal["nudges", "summary"]


@router.post("/jobs")
def run_job(body: RunIn, request: Request, admin: AdminUser = Depends(require_admin), db: Session = Depends(get_db)):
    """Send the midweek reminders now, or email the weekly summary to yourself."""
    if not request.app.state.mailer.enabled:
        raise HTTPException(503, "Email isn't set up on this server. Add the SMTP settings to .env (see the deploy guide).")
    if body.job == "summary":
        jobs.send_summary(request.app, db, [admin.email])
        return {"message": f"Sent to {admin.email}."}
    sent = jobs.send_nudges(request.app, db)
    audit(db, admin, "sent reminders", f"{sent} learners")
    db.commit()
    return {"message": f"Sent {sent} reminder{'' if sent == 1 else 's'}." if sent else "Nobody needs a reminder right now."}
