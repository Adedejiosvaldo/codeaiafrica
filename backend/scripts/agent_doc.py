"""Write docs/agent-design.md from the labs themselves, so it always matches what learners build.

    python scripts/agent_doc.py          # rewrite the file after changing a lab
"""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))
from app import course, labs  # noqa: E402
from app.labcontent.themes import THEMES  # noqa: E402

FILE = ROOT / "docs" / "agent-design.md"
INTRO = """# The agent learners build

Every learner builds one agent, a piece a week, from week 1 to week 9. This page shows the agent's code at the end of
each week, so anyone changing a lab can see what later weeks rely on.

This file is written by `python backend/scripts/agent_doc.py` from the labs' worked answers. Don't edit it by hand: change
the lab, then run the script. A test fails if the two disagree.

## How it fits together

- **One agent, three jobs.** Learners choose a theme at the start of week 1: {themes}. The code is the same; the name, the
  data and the example questions differ. They can switch until they pass code in week 3, because later code uses the data.
- **Their code is the agent.** The steps marked "in the agent" are saved, and the My agent page and the download are built
  from the version that last passed. Steps that are only practice are left out.
- **Falling behind doesn't lock anyone out.** When a learner opens a week without finishing the ones before it, the missing
  pieces are filled in with the worked answers and marked "filled in for you". Finishing the earlier lab swaps in their own.
- **A broken piece can't break the agent.** If a saved piece no longer fits with the others, the worked answer is used.
- **The harness has a name from week 5.** The model only suggests what to do. The code around it (the loop, the tools, the
  step limit, the approval check, the log) is the harness, and that's what learners write.
- **Risky actions need a person.** From week 5, `safe_run` refuses a risky tool unless `approve` says yes. On the My agent
  page, that becomes an "Allow it this time" button.

## The code, week by week

The examples below use the {default} theme. A week shows only what it adds or replaces.
"""


def build():
    names = [f"{t['label']} ({t['blurb'].rstrip('.')})" for t in THEMES.values()]
    default = THEMES[labs.DEFAULT_THEME]
    out = [INTRO.format(themes="; ".join(names), default=default["label"])]
    seen = {}
    for week in sorted(labs.LABS):
        lab = labs.LABS[week]
        out.append(f"### Week {week}: {lab['title']}\n\n**New ability:** {lab['ability']}.\n")
        for p in labs.agent_pieces(week, labs.DEFAULT_THEME, default["agent_name"]):
            if seen.get(p["name"]) == p["code"]:
                continue
            out.append(f"`{p['name']}`{' (replaces the earlier one)' if p['name'] in seen else ''}\n\n```python\n{p['code'].strip()}\n```\n")
            seen[p["name"]] = p["code"]
    out.append("## Weeks 10 to 12\n\nNo new lab code. Learners download the agent (`GET /api/learner/<token>/agent/download`), run it on their own key,\n"
               "change it into their capstone, put it online and present it. The download adds `provider.py` (their key, and the same `ask`,\n"
               "`chat` and `embed` the labs use), `safety.py` (limits per person and per day), `app.py` (a web page for Hugging Face) and\n"
               "`telegram_bot.py`. These live in `backend/app/starter/`.\n\n"
               + "\n".join(f"- **Week {w['week']}, {w['title']}:** {w['summary']}" for w in course.WEEKS if w["week"] >= 10) + "\n")
    return "\n".join(out)


if __name__ == "__main__":
    FILE.write_text(build(), encoding="utf-8")
    print(f"Wrote {FILE.relative_to(ROOT)}")
