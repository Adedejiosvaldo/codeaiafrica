from typing import Literal
from urllib.parse import urlparse

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import course, fees, labs, progress
from ..codes import check_code
from ..labcontent.themes import THEMES
from ..models import (Announcement, FollowUp, LabCode, LabStep, Learner, QuizAttempt, RecapAttempt, Reflection,
                      SessionNote, Settings, Submission, now)
from ..progress import schedule
from ..schemas import QuizIn, SubmissionIn
from ..ratelimit import limit
from ..security import get_db

router = APIRouter(prefix="/api/learner", tags=["learner"])
PHASES = ("pre", "post")


def get_learner(token: str, db: Session = Depends(get_db)):
    learner = db.scalar(select(Learner).where(Learner.token == token))
    if learner is None:
        raise HTTPException(404, "This link isn't valid. Check you copied all of it, or ask the team for yours.")
    if learner.fee_status not in fees.CONFIRMED and fees.owes(db.scalar(select(Settings)), learner):
        raise HTTPException(402, "Your place isn't confirmed yet. Open your learner link to confirm it.")
    return learner


def quiz_state(learner, s):
    attempts = {a.phase: a for a in learner.quiz_attempts}
    state = {}
    for phase in PHASES:
        a = attempts.get(phase)
        state[phase] = {
            "open": phase == "pre" or s.post_quiz_open,
            "done": a is not None,
            "score": a.score if a else None,
            "confidence": a.confidence if a else None,
        }
    return state


def mates(learner, db, week):
    """The learner's group: first names, and how many have finished this week. Never who hasn't."""
    if learner.group_no is None:
        return None
    people = db.scalars(select(Learner).where(Learner.group_no == learner.group_no).order_by(Learner.name)).all()
    finished = sum(any(sub.week == week for sub in p.submissions) for p in people)
    return {"number": learner.group_no, "names": [p.name.split()[0] for p in people if p.id != learner.id],
            "size": len(people), "finished_this_week": finished}


def streak(learner, current_week):
    """Weeks in a row with some lab work. Two missed weeks are forgiven, and catching up fills a gap."""
    active = {s.week for s in learner.lab_steps} | {s.week for s in learner.submissions}
    run, passes = 0, progress.FREE_PASSES
    for week in range(1, min(current_week, 13)):
        if week in active:
            run += 1
        elif passes:
            passes -= 1
        else:
            run = 0
    this_week = current_week in active
    return {"weeks": run + this_week, "passes_left": passes, "this_week": this_week}


@router.get("/{token}")
def dashboard(learner: Learner = Depends(get_learner), db: Session = Depends(get_db)):
    s = db.scalar(select(Settings))
    done = {sub.week: sub for sub in learner.submissions}
    reflections = {r.week: r for r in learner.reflections}
    notes = {n.week: n for n in db.scalars(select(SessionNote))}
    recaps = {r.week: r.score for r in learner.recaps}
    plan = schedule(s.start_date)
    weeks = []
    for w in course.WEEKS:
        sub = done.get(w["week"])
        weeks.append({**w, "done": sub is not None, "value": sub.value if sub else None,
                      "submitted_at": sub.created_at if sub else None, "interactive": w["week"] in labs.LABS,
                      "guide": course.guide(w["week"]), "recap_score": recaps.get(w["week"]),
                      "recording_url": notes[w["week"]].recording_url if w["week"] in notes else "",
                      "session_summary": notes[w["week"]].summary if w["week"] in notes else "",
                      "reflection": ({"text": reflections[w["week"]].text, "feedback": reflections[w["week"]].feedback,
                                      "feedback_by": reflections[w["week"]].feedback_by, "feedback_at": reflections[w["week"]].feedback_at}
                                     if w["week"] in reflections else None)})
    return {
        "name": learner.name,
        "first_name": learner.name.split()[0],
        "email": learner.email,
        "cohort_name": s.cohort_name,
        "labs_required": s.labs_required,
        "labs_done": len(done),
        "demo_day": s.demo_day,
        "weeks": weeks,
        "quiz": quiz_state(learner, s),
        "start_date": s.start_date,
        "session_link": s.session_link,
        "attended": sorted(a.week for a in learner.attendance),
        "capstone": ({"brief": learner.capstone.brief, "title": learner.capstone.title,
                      "description": learner.capstone.description, "public": learner.capstone.public}
                     if learner.capstone else None),
        "certificate": {"eligible": len(done) >= s.labs_required, "open": s.certificates_open,
                        "explanation_required": s.explanation_required, "explained": learner.explained_at is not None,
                        "explanation_link": learner.explanation_link},
        "agent": {"theme": learner.theme, "theme_label": THEMES[learner.theme]["label"], "name": learner.agent_name,
                  "can_change_theme": can_change_theme(learner), "themes": theme_options(),
                  "abilities": labs.abilities(learner.theme, learner.agent_name, set(done))},
        "group": mates(learner, db, plan["current_week"]),
        "streak": streak(learner, plan["current_week"]),
        "community_link": s.community_link,
        "problem": learner.application.problem if learner.application else "",
        "ask_follow_up": plan["current_week"] >= 13 and learner.follow_up is None,
        "session_time": s.session_time,
        "announcements": [{"id": a.id, "title": a.title, "body": a.body, "author": a.author, "created_at": a.created_at}
                          for a in db.scalars(select(Announcement).order_by(Announcement.created_at.desc()).limit(5))],
        **plan,
        # Days with activity, for the heatmap
        "activity": sorted(
            [sub.created_at.date().isoformat() for sub in learner.submissions]
            + [st.created_at.date().isoformat() for st in learner.lab_steps]
            + [q.created_at.date().isoformat() for q in learner.quiz_attempts]),
    }


def valid_link(value):
    parsed = urlparse(value.strip())
    return parsed.scheme in ("http", "https") and "." in parsed.netloc


@router.post("/{token}/submissions", dependencies=[Depends(limit("submit", 60, 600))])
def submit(body: SubmissionIn, learner: Learner = Depends(get_learner), db: Session = Depends(get_db)):
    week = course.WEEK_BY_NUMBER[body.week]
    value = body.value.strip()
    if week["kind"] == "lab":
        raise HTTPException(422, f"Week {body.week} is finished by passing every step of its lab.")
    if week["kind"] == "code":
        problem = check_code(learner.email, body.week, value)
        if problem:
            raise HTTPException(422, problem)
        value = value.upper()
    elif not valid_link(value):
        raise HTTPException(422, "Paste a full link that starts with https://")

    sub = db.scalar(select(Submission).where(Submission.learner_id == learner.id, Submission.week == body.week))
    if sub:
        sub.value, sub.created_at = value, now()
    else:
        db.add(Submission(learner_id=learner.id, week=body.week, value=value))
    db.commit()
    return {"message": f"Week {body.week} done. Nice work!", "week": body.week}


def check_phase(phase, learner, db):
    if phase not in PHASES:
        raise HTTPException(404, "There's no quiz here.")
    if phase == "post" and not db.scalar(select(Settings)).post_quiz_open:
        raise HTTPException(403, "The end-of-course quiz opens in week 12.")


@router.get("/{token}/quiz/{phase}")
def get_quiz(phase: str, learner: Learner = Depends(get_learner), db: Session = Depends(get_db)):
    check_phase(phase, learner, db)
    attempt = next((a for a in learner.quiz_attempts if a.phase == phase), None)
    return {
        **course.public_quiz(),
        "phase": phase,
        "done": attempt is not None,
        "score": attempt.score if attempt else None,
    }


@router.post("/{token}/quiz/{phase}")
def submit_quiz(phase: str, body: QuizIn, learner: Learner = Depends(get_learner), db: Session = Depends(get_db)):
    check_phase(phase, learner, db)
    if any(a.phase == phase for a in learner.quiz_attempts):
        raise HTTPException(409, "You've already taken this quiz.")
    if len(body.answers) != len(course.QUIZ) or len(body.confidence) != len(course.CONFIDENCE):
        raise HTTPException(422, "Answer every question before you submit.")
    if any(not 0 <= a < len(q[1]) for a, q in zip(body.answers, course.QUIZ)):
        raise HTTPException(422, "One of the answers isn't a valid option.")
    score = course.grade(body.answers)
    db.add(QuizAttempt(learner_id=learner.id, phase=phase, answers=body.answers, confidence=body.confidence, score=score))
    db.commit()
    pre = next((a.score for a in learner.quiz_attempts if a.phase == "pre"), None)
    return {"score": score, "out_of": len(course.QUIZ) * course.POINTS_PER_QUESTION,
            "pre_score": pre if phase == "post" else None}


# ---------------------------------------------------------------------------- interactive labs

LAB_DONE = "Completed in the interactive lab"
MAX_CODE = 20_000  # characters


def theme_options():
    return [{"id": k, "label": t["label"], "blurb": t["blurb"], "agent_name": t["agent_name"]} for k, t in THEMES.items()]


def can_change_theme(learner):
    # From week 3 their code is written for their theme's data, so switching would break it
    return not any(c.passed_code and c.week >= 3 for c in learner.lab_code)


def passed_code(learner):
    return {(c.week, c.step_id): c.passed_code for c in learner.lab_code if c.passed_code}


def get_lab(week, learner):
    if week not in labs.LABS:
        raise HTTPException(404, "This week doesn't have an interactive lab. Follow the guide on the week's page.")
    return labs.render(week, learner.theme, learner.agent_name)


def get_step(week, step_id, learner):
    step = next((s for s in get_lab(week, learner)["steps"] if s["id"] == step_id), None)
    if step is None:
        raise HTTPException(404, "There's no step with that name in this lab.")
    return step


def lab_code(db, learner, week, step_id):
    row = next((c for c in learner.lab_code if c.week == week and c.step_id == step_id), None)
    if row is None:
        row = LabCode(learner_id=learner.id, week=week, step_id=step_id, draft="", passed_code="", fails=0)
        learner.lab_code.append(row)
    row.updated_at = now()
    return row


@router.get("/{token}/labs/{week}")
def read_lab(week: int, learner: Learner = Depends(get_learner), db: Session = Depends(get_db)):
    lab = get_lab(week, learner)
    s = db.scalar(select(Settings))
    ids = labs.step_ids(week)
    passed = {st.step_id for st in learner.lab_steps if st.week == week} & set(ids)
    steps = []
    for step in lab["steps"]:
        out = labs.public_step(step)
        if step["kind"] == "predict" and step["id"] in passed:
            out.update(answer=step["answer"], why=step["why"])
        steps.append(out)
    attempt = next((r for r in learner.recaps if r.week == week), None)
    built = {(c.week, c.step_id) for c in learner.lab_code if c.passed_code}
    return {
        **lab, "steps": steps, "passed": sorted(passed, key=ids.index),
        "week_done": any(sub.week == week for sub in learner.submissions),
        "setup": labs.setup_code(week, learner.theme, learner.agent_name, passed_code(learner)),
        # Weeks whose agent pieces come from the worked version because this learner hasn't built them yet
        "caught_up": sorted({w for w in range(1, week) for st in labs.LABS[w]["steps"]
                             if st["agent"] and (w, st["id"]) not in built}),
        "code": {c.step_id: {"draft": c.draft, "passed": c.passed_code, "fails": c.fails, "updated_at": progress.aware(c.updated_at)}
                 for c in learner.lab_code if c.week == week},
        "recap": course.public_recap(week), "recap_score": attempt.score if attempt else None,
        "block_paste": s.block_paste and week < labs.PASTE_FROM_WEEK, "agent_name": learner.agent_name,
        "problem": learner.application.problem if week == 9 and learner.application else "",
    }


class DraftIn(BaseModel):
    code: str = Field("", max_length=MAX_CODE)
    failed: bool = False


@router.put("/{token}/labs/{week}/steps/{step_id}/code", dependencies=[Depends(limit("draft", 600, 600))])
def save_draft(week: int, step_id: str, body: DraftIn, learner: Learner = Depends(get_learner), db: Session = Depends(get_db)):
    """Save what's in the editor. `failed` also counts a check that didn't pass, so the team can see hard steps."""
    get_step(week, step_id, learner)
    row = lab_code(db, learner, week, step_id)
    row.draft = body.code
    row.fails += body.failed
    db.commit()
    return {"saved_at": progress.aware(row.updated_at)}


class PassIn(BaseModel):
    code: str = Field("", max_length=MAX_CODE)
    choice: int | None = None  # predict steps


@router.post("/{token}/labs/{week}/steps/{step_id}", dependencies=[Depends(limit("step", 300, 600))])
def pass_step(week: int, step_id: str, body: PassIn | None = None, learner: Learner = Depends(get_learner),
              db: Session = Depends(get_db)):
    """Record a passed step. Code is checked in the learner's browser; questions and answers are checked here."""
    step, body = get_step(week, step_id, learner), body or PassIn()
    ids = labs.step_ids(week)
    passed = {st.step_id for st in learner.lab_steps if st.week == week} & set(ids)
    message = ""
    row = lab_code(db, learner, week, step_id)
    if step["kind"] in ("predict", "explain"):
        answer = body.choice if step["kind"] == "predict" else body.code
        right, message = labs.grade(step, answer)
        row.draft = body.code
        if not right:
            row.fails += 1
            db.commit()
            return {"ok": False, "message": message, "passed": sorted(passed, key=ids.index), "completed": False,
                    "newly_completed": False}
        row.passed_code = body.code.strip() or str(body.choice)
        if step["kind"] == "explain":  # a TA reads and answers these
            save_reflection_text(db, learner, week, body.code.strip())
    elif body.code.strip():
        row.draft = row.passed_code = body.code
        if step["agent"] == "identity":
            learner.agent_name = labs.agent_name_in(body.code) or learner.agent_name
    if step_id not in passed:
        db.add(LabStep(learner_id=learner.id, week=week, step_id=step_id))
        passed.add(step_id)
    completed = passed >= set(labs.step_ids(week, core_only=True))
    newly_completed = completed and not any(sub.week == week for sub in learner.submissions)
    if newly_completed:
        db.add(Submission(learner_id=learner.id, week=week, value=LAB_DONE))
    db.commit()
    return {"ok": True, "message": message, "answer": step.get("answer"), "passed": sorted(passed, key=ids.index),
            "completed": completed, "newly_completed": newly_completed, "agent_name": learner.agent_name}


def save_reflection_text(db, learner, week, text):
    r = next((r for r in learner.reflections if r.week == week), None)
    if r is None:
        learner.reflections.append(Reflection(learner_id=learner.id, week=week, text=text))
    elif r.text != text:
        # A new answer needs a new reply
        r.text, r.updated_at, r.feedback, r.feedback_by, r.feedback_at = text, now(), "", "", None


class RecapIn(BaseModel):
    answers: list[int] = Field(min_length=3, max_length=3)


@router.post("/{token}/labs/{week}/recap")
def answer_recap(week: int, body: RecapIn, learner: Learner = Depends(get_learner), db: Session = Depends(get_db)):
    if week not in course.RECAPS:
        raise HTTPException(404, "This week doesn't have a recap.")
    score, results = course.grade_recap(week, body.answers)
    if not any(r.week == week for r in learner.recaps):  # the first try is the one that tells us something
        db.add(RecapAttempt(learner_id=learner.id, week=week, score=score))
        db.commit()
    return {"score": score, "results": results}


# ---------------------------------------------------------------------------- certificate explanation, follow-up

class ExplanationIn(BaseModel):
    link: str = Field(max_length=500)


@router.put("/{token}/explanation")
def save_explanation(body: ExplanationIn, learner: Learner = Depends(get_learner), db: Session = Depends(get_db)):
    if not valid_link(body.link):
        raise HTTPException(422, "Paste a full link that starts with https://")
    learner.explanation_link = body.link.strip()
    db.commit()
    return {"message": "Saved. Someone on the team will watch it and confirm."}


class FollowUpIn(BaseModel):
    agent_in_use: Literal["me", "others", "no"]
    outcome: Literal["job", "freelance", "study", "business", "building", "none"]
    story: str = Field("", max_length=1500)


@router.put("/{token}/follow-up")
def save_follow_up(body: FollowUpIn, learner: Learner = Depends(get_learner), db: Session = Depends(get_db)):
    if learner.follow_up:
        for k, v in body.model_dump().items():
            setattr(learner.follow_up, k, v)
    else:
        learner.follow_up = FollowUp(**body.model_dump())
    db.commit()
    return {"message": "Thank you. This helps us improve the course for the next group."}
