"""The learner's own agent: choose what it does, look at it, chat with it, and take it home."""
import io
import zipfile
from pathlib import Path
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import labs
from ..labcontent.themes import THEMES
from ..models import Learner, Settings
from ..progress import schedule
from ..security import get_db
from .learner import can_change_theme, get_learner, passed_code, theme_options

router = APIRouter(prefix="/api/learner", tags=["agent"])
STARTER = Path(__file__).resolve().parents[1] / "starter"  # the files that go home with the agent
FINAL_WEEK = max(labs.LABS)


def built_up_to(learner):
    """The last week in which they built a piece of their agent, or 0."""
    pieces = {(w, s["id"]) for w, lab in labs.LABS.items() for s in lab["steps"] if s["agent"]}
    return max((w for w, step in passed_code(learner) if (w, step) in pieces), default=0)


def download_ready(learner, s):
    return any(sub.week == FINAL_WEEK for sub in learner.submissions) or schedule(s.start_date)["current_week"] > FINAL_WEEK


@router.get("/{token}/agent")
def read_agent(learner: Learner = Depends(get_learner), db: Session = Depends(get_db)):
    s = db.scalar(select(Settings))
    week = built_up_to(learner)
    code = passed_code(learner)
    pieces = labs.agent_pieces(week, learner.theme, learner.agent_name, code)
    names = {p["name"] for p in pieces}
    return {
        "name": learner.agent_name, "theme": learner.theme, "theme_label": THEMES[learner.theme]["label"],
        "themes": theme_options(), "can_change_theme": can_change_theme(learner),
        "abilities": labs.abilities(learner.theme, learner.agent_name, {sub.week for sub in learner.submissions}),
        "pieces": pieces, "built_up_to": week,
        # How to talk to it: the newest of these that exists
        "entry": next((n for n in ("run_agent", "talk", "reply") if n in names), None),
        "setup": labs.setup_code(week + 1, learner.theme, learner.agent_name, code) if week else "",
        "example": THEMES[learner.theme]["question"] if week >= 4 else THEMES[learner.theme]["greeting"],
        "download_ready": download_ready(learner, s),
    }


class ThemeIn(BaseModel):
    theme: Literal["shop", "study", "money"]


@router.put("/{token}/agent")
def choose_theme(body: ThemeIn, learner: Learner = Depends(get_learner), db: Session = Depends(get_db)):
    if body.theme != learner.theme:
        if not can_change_theme(learner):
            raise HTTPException(409, "Your agent's code is now written for this project, so it can't switch. "
                                     "You can build something completely new from week 9.")
        learner.theme = body.theme
        db.commit()
    return {"message": f"Your agent will be a {THEMES[body.theme]['label'].lower()}.", "theme": learner.theme}


def agent_files(learner):
    pieces = labs.agent_pieces(FINAL_WEEK, learner.theme, learner.agent_name, passed_code(learner))
    name = labs.words_for(learner.theme, learner.agent_name)["agent_name"]
    header = (f'"""{name}: the agent you built at Akada Labs."""\nimport json\n\n'
              "from data import *  # your data: change data.py to make this agent your own\n"
              "from provider import AIError, ask, chat, embed\n\n")
    files = {f.name: f.read_text() for f in sorted(STARTER.iterdir()) if f.is_file()}
    files["README.md"] = files["README.md"].replace("{{AGENT_NAME}}", name)
    files["agent.py"] = header + labs.agent_source(pieces)
    files["data.py"] = '"""Your agent\'s data. Use made-up details for people."""\n' + THEMES[learner.theme]["data"]
    return files


@router.get("/{token}/agent/download")
def download_agent(learner: Learner = Depends(get_learner), db: Session = Depends(get_db)):
    if not download_ready(learner, db.scalar(select(Settings))):
        raise HTTPException(403, "Your agent is ready to download once you finish week 9.")
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        for name, text in agent_files(learner).items():
            z.writestr(f"my-agent/{name}", text)
    return Response(buf.getvalue(), media_type="application/zip",
                    headers={"Content-Disposition": 'attachment; filename="my-agent.zip"'})
