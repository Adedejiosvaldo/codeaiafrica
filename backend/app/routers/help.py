"""The "I'm stuck" button in labs, and questions for the team."""
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from .. import helper
from ..models import AdminUser, HelpMessage, Learner, now
from ..progress import LAGOS, aware
from ..ratelimit import limit
from ..security import audit, get_db, require_admin
from .ai import calls_today, record, today, let_go
from .learner import get_learner, get_step

learner_router = APIRouter(prefix="/api/learner", tags=["help"])
admin_router = APIRouter(prefix="/api/admin", tags=["help"])


class HelpIn(BaseModel):
    week: int
    step_id: str = Field(max_length=40)
    question: str = Field(min_length=3, max_length=600)
    code: str = Field("", max_length=20_000)
    error: str = Field("", max_length=4000)
    for_team: bool = False  # skip the AI and ask a person


def help_out(m):
    return {"id": m.id, "week": m.week, "step_id": m.step_id, "question": m.question, "reply": m.reply, "trace": m.trace,
            "for_team": m.for_team, "resolved": m.resolved_at is not None, "created_at": aware(m.created_at)}


def used_today(learner):
    return sum(1 for m in learner.help_messages if m.trace and aware(m.created_at).astimezone(LAGOS).date().isoformat() == today())


@learner_router.get("/{token}/help")
def my_questions(request: Request, week: int, step_id: str, learner: Learner = Depends(get_learner)):
    cfg = request.app.state.config
    mine = [m for m in learner.help_messages if m.week == week and m.step_id == step_id]
    return {"messages": [help_out(m) for m in sorted(mine, key=lambda m: m.id)], "available": bool(cfg.ai_api_key),
            "remaining": max(0, cfg.help_daily_limit - used_today(learner)), "limit": cfg.help_daily_limit}


@learner_router.post("/{token}/help", dependencies=[Depends(limit("help", 40, 600))])
def ask_for_help(body: HelpIn, request: Request, learner: Learner = Depends(get_learner), db: Session = Depends(get_db)):
    cfg = request.app.state.config
    step = get_step(body.week, body.step_id, learner)
    reply, trace = "", []
    if not body.for_team:
        if not cfg.ai_api_key:
            raise HTTPException(503, "The helper isn't available right now. You can send your question to the team instead.")
        if used_today(learner) >= cfg.help_daily_limit:
            raise HTTPException(429, f"You've used today's {cfg.help_daily_limit} hints. Ask your group, or send your question to the team.")
        if calls_today(db, kinds=("chat", "embed", "help")) >= cfg.ai_daily_budget:
            raise HTTPException(429, "The class has used today's AI budget. Ask your group, or send your question to the team.")
        before = sum(1 for m in learner.help_messages if m.week == body.week and m.step_id == body.step_id and m.trace)
        model = cfg.help_model or cfg.ai_models[0]
        let_go(db)
        reply, trace = helper.answer(request.app.state.http, cfg, step, body.week, body.question.strip(), body.code, body.error, before,
                                     on_call=lambda usage, ok: record(db, learner, "help", model, usage, ok))
    m = HelpMessage(learner_id=learner.id, week=body.week, step_id=body.step_id, question=body.question.strip(),
                    reply=reply, trace=trace, for_team=body.for_team)
    learner.help_messages.append(m)
    db.commit()
    return {**help_out(m), "remaining": max(0, cfg.help_daily_limit - used_today(learner))}


@learner_router.post("/{token}/help/{message_id}/send-to-team")
def send_to_team(message_id: int, learner: Learner = Depends(get_learner), db: Session = Depends(get_db)):
    m = next((m for m in learner.help_messages if m.id == message_id), None)
    if m is None:
        raise HTTPException(404, "We couldn't find that question.")
    m.for_team, m.resolved_at = True, None
    db.commit()
    return help_out(m)


# --------------------------------------------------------------------------- team side

@admin_router.get("/help")
def questions(everything: bool = False, admin: AdminUser = Depends(require_admin), db: Session = Depends(get_db)):
    """Questions waiting for a person. `everything` shows what learners asked the helper too."""
    q = (select(HelpMessage, Learner).join(Learner, Learner.id == HelpMessage.learner_id)
         .order_by(HelpMessage.created_at.desc()).limit(200))
    if not everything:
        q = q.where(HelpMessage.for_team.is_(True), HelpMessage.resolved_at.is_(None))
    rows = [{**help_out(m), "learner": l.name, "learner_id": l.id, "whatsapp": l.application.whatsapp if l.application else ""}
            for m, l in db.execute(q)]
    return {"items": rows, "total": db.scalar(select(func.count(HelpMessage.id)))}


class AnswerIn(BaseModel):
    reply: str = Field("", max_length=3000)


@admin_router.post("/help/{message_id}/resolve")
def resolve(message_id: int, body: AnswerIn, admin: AdminUser = Depends(require_admin), db: Session = Depends(get_db)):
    """Answer in the lab, or mark it as sorted out somewhere else (WhatsApp, a call)."""
    m = db.get(HelpMessage, message_id)
    if m is None:
        raise HTTPException(404, "No question with that number.")
    if body.reply.strip():
        name = admin.name or "The team"
        m.reply = (m.reply + "\n\n" if m.reply else "") + f"**{name}:** {body.reply.strip()}"
    m.resolved_at = now()
    audit(db, admin, "answered a question", f"#{m.id}, week {m.week}")
    db.commit()
    return {"message": "Answered. They'll see it in the lab." if body.reply.strip() else "Marked as sorted."}
