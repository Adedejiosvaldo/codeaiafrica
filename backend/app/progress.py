"""How learners are doing: who needs a message, where people get stuck, and what the team should do next."""
from collections import Counter, defaultdict
from datetime import date, datetime, timedelta, timezone

from sqlalchemy import func, select
from sqlalchemy.orm import selectinload

from . import course, labs, scoring
from .models import (Application, Attendance, Capstone, DemoRegistration, HelpMessage, LabCode, LabStep, Learner,
                     Reflection, SessionNote, now)

LAGOS = timezone(timedelta(hours=1))
QUIET_DAYS = 7
CONTACT_REST = 7  # days before someone we've contacted can come back to the list
FREE_PASSES = 2


def lagos_today():
    return datetime.now(LAGOS).date()


def aware(dt):
    """SQLite gives back times without a zone; they're UTC."""
    return dt if dt is None or dt.tzinfo else dt.replace(tzinfo=timezone.utc)


def schedule(start_date, today=None):
    """Current course week (0 before it starts, 13 after week 12) and the next live session date."""
    try:
        start = date.fromisoformat(start_date)
    except ValueError:
        return {"current_week": 0, "next_session": None, "next_session_week": None}
    today = today or lagos_today()
    days = (today - start).days
    current = 0 if days < 0 else min(13, days // 7 + 1)
    sessions = [start + timedelta(weeks=i) for i in range(12)]
    upcoming = next((d for d in sessions if d >= today), None)
    return {"current_week": current, "next_session": upcoming.isoformat() if upcoming else None,
            "next_session_week": sessions.index(upcoming) + 1 if upcoming else None}


def stage(s, today=None):
    """applications (before week 1), course (weeks 1-9), finish (weeks 10-12) or after."""
    week = schedule(s.start_date, today)["current_week"]
    return "applications" if week == 0 else "course" if week <= 9 else "finish" if week <= 12 else "after"


def load_learners(db):
    """Everyone on the course. People who still have to confirm their place are on the Payments list instead."""
    from . import fees
    return db.scalars(select(Learner).where(fees.confirmed(fees.settings(db))).order_by(Learner.name).options(
        selectinload(Learner.submissions), selectinload(Learner.quiz_attempts), selectinload(Learner.lab_steps),
        selectinload(Learner.lab_code), selectinload(Learner.reflections), selectinload(Learner.attendance),
        selectinload(Learner.application), selectinload(Learner.capstone), selectinload(Learner.follow_up))).all()


def last_active(l):
    times = ([s.created_at for s in l.submissions] + [s.created_at for s in l.lab_steps]
             + [c.updated_at for c in l.lab_code] + [q.created_at for q in l.quiz_attempts]
             + [r.updated_at for r in l.reflections])
    return max((aware(t) for t in times), default=None)


def risk_reasons(l, week, latest_session, at=None):
    """Why this learner may be slipping away. `latest_session` is the last week attendance was taken for, or None."""
    if not 1 <= week <= 12:
        return []
    at = at or now()
    reasons = []
    seen = last_active(l)
    if seen is None:
        # Give new learners until the end of week 1 before worrying
        if week >= 2 or (at - aware(l.created_at)).days >= QUIET_DAYS:
            reasons.append("Hasn't started yet")
    elif (at - seen).days >= QUIET_DAYS:
        reasons.append(f"No lab activity for {(at - seen).days} days")
    if latest_session and latest_session not in {a.week for a in l.attendance}:
        reasons.append(f"Missed the week {latest_session} session")
    done = {s.week for s in l.submissions}
    behind = [w for w in range(1, min(week, 13)) if w not in done]
    if len(behind) >= 2:
        reasons.append(f"{len(behind)} weeks behind")
    return reasons


def latest_attendance(db):
    return db.scalar(select(func.max(Attendance.week)))


def at_risk(db, s, learners=None, today=None):
    """People to message, most reasons first. Someone contacted in the last week drops off the list."""
    week, latest = schedule(s.start_date, today)["current_week"], latest_attendance(db)
    rows = []
    for l in learners if learners is not None else load_learners(db):
        reasons = risk_reasons(l, week, latest)
        rested = l.contacted_at is None or (now() - aware(l.contacted_at)).days >= CONTACT_REST
        if reasons and rested:
            rows.append({"id": l.id, "name": l.name, "whatsapp": l.application.whatsapp if l.application else "",
                         "group_no": l.group_no, "reasons": reasons, "last_active": last_active(l)})
    return sorted(rows, key=lambda r: (-len(r["reasons"]), r["name"]))


def stuck_steps(db, week, limit=5):
    """The steps of a week's lab where learners fail most, and how many are sitting on each one."""
    if week not in labs.LABS:
        return []
    titles = {st["id"]: st["title"] for st in labs.render(week)["steps"]}
    fails, people = Counter(), Counter()
    for step_id, n in db.execute(select(LabCode.step_id, LabCode.fails).where(LabCode.week == week, LabCode.fails > 0)):
        fails[step_id] += n
        people[step_id] += 1
    passed = defaultdict(set)
    for learner_id, step_id in db.execute(select(LabStep.learner_id, LabStep.step_id).where(LabStep.week == week)):
        passed[learner_id].add(step_id)
    waiting = Counter()
    for done in passed.values():
        nxt = next((i for i in labs.step_ids(week, core_only=True) if i not in done), None)
        if nxt:
            waiting[nxt] += 1
    ids = sorted({*fails, *waiting}, key=lambda i: (-waiting[i], -fails[i]))
    return [{"step": i, "title": titles.get(i, i), "failed_checks": fails[i], "learners_failing": people[i],
             "stopped_here": waiting[i]} for i in ids[:limit]]


def weekly_summary(db, s, today=None):
    """One page for Saturday: who's moving, where they got stuck, and what they said."""
    week = min(max(schedule(s.start_date, today)["current_week"], 1), 12)
    learners = load_learners(db)
    done = sum(any(sub.week == week for sub in l.submissions) for l in learners)
    started = sum(any(st.week == week for st in l.lab_steps) for l in learners)
    active = sum(bool(last_active(l) and (now() - last_active(l)).days < 7) for l in learners)
    answers = db.execute(select(LabCode.draft, Learner.name).join(Learner, Learner.id == LabCode.learner_id)
                         .where(LabCode.week == week, LabCode.step_id == "why", LabCode.passed_code != "")
                         .order_by(LabCode.updated_at.desc()).limit(5)).all()
    asked = db.scalars(select(HelpMessage.question).where(HelpMessage.week == week)
                       .order_by(HelpMessage.created_at.desc()).limit(5)).all()
    return {
        "week": week, "title": course.WEEK_BY_NUMBER[week]["title"], "learners": len(learners),
        "active": active, "started": started, "finished": done,
        "stuck": stuck_steps(db, week), "at_risk": at_risk(db, s, learners, today),
        "answers": [{"name": n.split()[0], "text": t} for t, n in answers], "questions": list(asked),
        "waiting_reflections": db.scalar(select(func.count(Reflection.id)).where(Reflection.feedback == "")),
    }


def summary_text(data, base_url=""):
    lines = [f"Week {data['week']}: {data['title']}", "",
             f"{data['active']} of {data['learners']} learners were active this week. {data['started']} started the lab and {data['finished']} finished it.", ""]
    if data["stuck"]:
        lines.append("Where people got stuck:")
        lines += [f"- {s['title']}: {s['stopped_here']} stopped here, {s['failed_checks']} failed checks" for s in data["stuck"]]
        lines.append("")
    if data["at_risk"]:
        lines.append(f"Who needs a message ({len(data['at_risk'])}):")
        lines += [f"- {r['name']}: {', '.join(r['reasons'])}" for r in data["at_risk"]]
        lines.append("")
    if data["waiting_reflections"]:
        lines.append(f"{data['waiting_reflections']} reflections are waiting for a reply.")
    if base_url:
        lines.append(f"Open the dashboard: {base_url.rstrip('/')}/admin")
    return "\n".join(lines)


def todos(db, s, today=None):
    """What needs a person now, for the team's Home page. The most urgent come first."""
    from . import fees
    out = []

    def add(key, count, text, link, admin_only=False):
        if count:
            out.append({"key": key, "count": count, "text": text, "link": link, "admin_only": admin_only})

    plural = lambda n, one, many: one if n == 1 else many  # noqa: E731
    now_stage, plan = stage(s, today), schedule(s.start_date, today)
    apps = db.scalars(select(Application)).all()
    unscored = sum(1 for a in apps if scoring.eligible(a) and a.q9_score is None and a.status == "pending")
    ready = sum(1 for a in apps if a.q9_score is not None and a.status == "pending")
    untold = sum(1 for a in apps if a.status != "pending" and a.status != a.notified_status)
    if now_stage != "applications":
        n = len(at_risk(db, s, today=today))
        add("risk", n, plural(n, "learner needs a message", "learners need a message"), "/admin/learners?tab=risk")
        n = db.scalar(select(func.count(HelpMessage.id)).where(HelpMessage.for_team.is_(True), HelpMessage.resolved_at.is_(None)))
        add("help", n, plural(n, "question for a person", "questions for a person"), "/admin/learners?tab=help")
        n = db.scalar(select(func.count(Reflection.id)).where(Reflection.feedback == ""))
        add("reflections", n, plural(n, "reflection to answer", "reflections to answer"), "/admin/learners?tab=reflections")
        last = min(plan["current_week"], 12)
        taken = db.scalar(select(func.count(Attendance.id)).where(Attendance.week == last))
        if db.scalar(select(func.count(Learner.id)).where(fees.confirmed(s))) and not taken and now_stage != "after":
            add("attendance", 1, f"register to take for week {last}", "/admin/learners?tab=attendance")
        note = db.scalar(select(SessionNote).where(SessionNote.week == last))
        if now_stage != "after" and not (note and (note.recording_url or note.summary)):
            add("recording", 1, f"recording and summary to add for week {last}", "/admin/learners?tab=sessions")
    if now_stage in ("finish", "after"):
        n = db.scalar(select(func.count(Learner.id)).where(Learner.explained_at.is_(None), Learner.explanation_link != ""))
        add("explain", n, plural(n, "agent explanation to check", "agent explanations to check"), "/admin/learners?tab=explanations")
    if s.fee_on:
        waiting = Counter(db.scalars(select(Learner.fee_status)))
        add("payments", waiting["sent"], plural(waiting["sent"], "payment to check", "payments to check"), "/admin/admissions?tab=payments", True)
        add("waivers", waiting["asked"], plural(waiting["asked"], "waiver request to decide", "waiver requests to decide"), "/admin/admissions?tab=payments", True)
        late = db.scalar(select(func.count(Learner.id)).where(Learner.fee_status.in_(("due", "declined")), Learner.fee_due_on < (today or lagos_today()).isoformat()))
        add("unpaid", late, plural(late, "place not paid for in time", "places not paid for in time"), "/admin/admissions?tab=payments", True)
    add("score", unscored, plural(unscored, "application to score", "applications to score"), "/admin/admissions?filter=unscored")
    if not unscored:
        add("select", ready, plural(ready, "scored application to decide", "scored applications to decide"), "/admin/admissions?tab=selection", True)
    add("tell", untold, plural(untold, "decision to email", "decisions to email"), "/admin/messages", True)
    groupless = db.scalar(select(func.count(Learner.id)).where(Learner.group_no.is_(None), fees.confirmed(s)))
    add("groups", groupless, plural(groupless, "learner without a group", "learners without a group"), "/admin/learners?tab=groups")
    return out


def results(db, s):
    """Did it work? The numbers for funders and for planning the next cohort."""
    learners = load_learners(db)
    total = len(learners)
    finished = sum(len(l.submissions) >= s.labs_required for l in learners)
    online = sum(any(sub.week == 11 for sub in l.submissions) for l in learners)
    scores = {p: {q.learner_id: q.score for l in learners for q in l.quiz_attempts if q.phase == p} for p in ("pre", "post")}
    both = set(scores["pre"]) & set(scores["post"])
    gain = round(sum(scores["post"][i] - scores["pre"][i] for i in both) / len(both), 1) if both else None
    follow = [l.follow_up for l in learners if l.follow_up]
    weekly = Counter(sub.week for l in learners for sub in l.submissions)
    current = min(schedule(s.start_date)["current_week"], 12)
    pct = lambda n, of: round(100 * n / of) if of else None  # noqa: E731
    return {
        "learners": total, "finished": finished, "finished_pct": pct(finished, total),
        "agents_online": online, "agents_online_pct": pct(online, total),
        "explained": sum(l.explained_at is not None for l in learners),
        "quiz_gain": gain, "quiz_both": len(both),
        "weekly": [{"week": w, "count": weekly.get(w, 0)} for w in range(1, 13)], "current_week": current,
        "follow_up": {"answered": len(follow), "in_use": sum(f.agent_in_use != "no" for f in follow),
                      "outcomes": Counter(f.outcome for f in follow if f.outcome != "none"),
                      "stories": [f.story for f in follow if f.story][:10]},
        "capstones": db.scalar(select(func.count(Capstone.id))), "guests": db.scalar(select(func.count(DemoRegistration.id))),
        "phone_finished": sum(len(l.submissions) >= s.labs_required for l in learners if l.application and l.application.device == "phone_only"),
        "phone_learners": sum(bool(l.application and l.application.device == "phone_only") for l in learners),
    }
