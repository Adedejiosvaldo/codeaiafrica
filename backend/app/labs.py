"""Interactive labs (labcontent/week01.py to week09.py), and the agent each learner builds through them.

A lab is written once with <<placeholders>> and rendered for the learner's theme. Steps marked `agent=` define a
piece of the learner's agent; each week starts with the pieces they've already built. Pieces they haven't built
(a missed week) are filled in with the worked version, so nobody is stuck behind. See docs/agent-design.md.

What a check can use: __output__ (what the learner's code printed) and __code__ (the code they wrote). It raises
AssertionError("what to fix") when the step isn't done.
"""
import ast
import builtins
import hashlib
import symtable
from functools import lru_cache

from .labcontent.themes import DEFAULT_THEME, THEMES, fill
from .labcontent.week01 import WEEK1
from .labcontent.week02 import WEEK2
from .labcontent.week03 import WEEK3
from .labcontent.week04 import WEEK4
from .labcontent.week05 import WEEK5
from .labcontent.week06 import WEEK6
from .labcontent.week07 import WEEK7
from .labcontent.week08 import WEEK8
from .labcontent.week09 import WEEK9

LABS = {lab["week"]: lab for lab in (WEEK1, WEEK2, WEEK3, WEEK4, WEEK5, WEEK6, WEEK7, WEEK8, WEEK9)}
PASTE_FROM_WEEK = 9  # learners type their own code until then
EXPLAIN_MIN = 40  # characters

IMPORTS = "import json\nfrom akada import ask, chat, embed, chunk, usage, AIError\n"
WEEK_SETUP = {9: 'import os\nos.environ["AI_API_KEY"] = "pretend-key-1234"\n'}


def step_ids(week, core_only=False):
    return [s["id"] for s in LABS[week]["steps"] if not (core_only and s["stretch"])]


def find_step(week, step_id):
    return next((s for s in LABS[week]["steps"] if s["id"] == step_id), None)


def words_for(theme, agent_name=""):
    words = {k: v for k, v in THEMES[theme].items() if k != "data"}
    if agent_name:
        words["agent_name"] = agent_name.replace('"', "").replace("\\", "").replace("{", "").replace("}", "")
    return words


@lru_cache(maxsize=256)
def _rendered(week, theme, agent_name):
    return fill(LABS[week], words_for(theme, agent_name))


def render(week, theme=DEFAULT_THEME, agent_name=""):
    """The lab with every placeholder filled in. Shared and cached, so don't change it."""
    return _rendered(week, theme if theme in THEMES else DEFAULT_THEME, agent_name)


def shuffled(step):
    """An order step's lines, mixed up the same way every time, and never already right."""
    lines = step["lines"]
    mixed = sorted(lines, key=lambda line: hashlib.sha256(f"{step['id']}|{line}".encode()).hexdigest())
    return mixed if mixed != lines else mixed[1:] + mixed[:1]


def public_step(step):
    """What the browser gets: no answers to questions, and mixed-up lines."""
    out = {k: v for k, v in step.items() if k not in ("answer", "why", "defines", "lines")}
    if step["kind"] == "order":
        out["lines"] = shuffled(step)
    return out


def grade(step, answer):
    """Check a predict or explain step. Returns (passed, message)."""
    if step["kind"] == "predict":
        right = isinstance(answer, int) and answer == step["answer"]
        return right, step["why"] if right else "Not this one. Read it again, one line at a time, and pick another."
    text = answer.strip() if isinstance(answer, str) else ""
    if len(text) < EXPLAIN_MIN:
        return False, "Write a little more, a sentence or two in your own words."
    return True, "Saved. Thank you for thinking it through."


# --------------------------------------------------------------------------- the learner's agent

def names_in(tree):
    names = set()
    for node in tree.body:
        if isinstance(node, (ast.FunctionDef, ast.ClassDef)):
            names.add(node.name)
        elif isinstance(node, ast.Assign):
            names |= {t.id for t in node.targets if isinstance(t, ast.Name)}
    return names


def definitions(source):
    """Keep only what a piece defines: functions, imports and plain values. Test calls and prints are dropped, so
    loading an agent never spends AI calls. Returns (code, names), or (None, empty) if it can't be read."""
    try:
        tree = ast.parse(source)
    except (SyntaxError, ValueError, RecursionError):
        return None, set()
    kept = []
    for node in tree.body:
        plain_value = isinstance(node, ast.Assign) and not any(isinstance(n, ast.Call) for n in ast.walk(node.value))
        if plain_value or isinstance(node, (ast.FunctionDef, ast.ClassDef, ast.Import, ast.ImportFrom)):
            kept.append(node)
    tree.body = kept
    return "\n\n".join(ast.get_source_segment(source, n) for n in kept), names_in(tree)


def imported(source):
    return {(a.asname or a.name).split(".")[0] for n in ast.walk(ast.parse(source))
            if isinstance(n, (ast.Import, ast.ImportFrom)) for a in n.names}


def outside_names(source):
    """Names a piece expects to find already defined, such as another function."""
    def walk(table):
        for sym in table.get_symbols():
            if sym.is_global() or (table.get_type() == "module" and not sym.is_assigned() and not sym.is_imported()):
                if sym.is_referenced():
                    yield sym.get_name()
        for child in table.get_children():
            yield from walk(child)
    return set(walk(symtable.symtable(source, "<piece>", "exec")))


def names_available(up_to_week, theme):
    """Everything a piece may use: Python itself, the helpers, the theme's data and the other pieces."""
    names = set(dir(builtins)) | {"__name__", "BASE_PERSONA", "ask", "chat", "embed", "chunk", "usage", "AIError", "json", "os"}
    names |= names_in(ast.parse(THEMES[theme]["data"]))
    for week in range(1, min(up_to_week, max(LABS)) + 1):
        for step in render(week, theme)["steps"]:
            names |= set(step["defines"])
    return names


def agent_pieces(up_to_week, theme, agent_name="", passed_code=None):
    """The agent's pieces after `up_to_week`, in order: [{name, week, step, code, mine}].

    passed_code maps (week, step_id) to the learner's own code. A piece they haven't built, or whose code no longer
    defines what later weeks need, uses the worked version (mine=False)."""
    passed_code = passed_code or {}
    theme = theme if theme in THEMES else DEFAULT_THEME
    available = names_available(up_to_week, theme) if passed_code else set()
    pieces = {}
    for week in range(1, min(up_to_week, max(LABS)) + 1):
        for step in render(week, theme, agent_name)["steps"]:
            if not step["agent"]:
                continue
            code, mine = None, False
            own = passed_code.get((week, step["id"]))
            if own:
                code, names = definitions(own)
                # A piece that leans on something that isn't carried over would break every later week
                mine = (code is not None and set(step["defines"]) <= names
                        and outside_names(code) <= available | names | imported(code))
            if not mine:
                code, _ = definitions(step["solution"])
            # A newer version replaces the old one in the same place, so everything after it still works
            pieces[step["agent"]] = {"name": step["agent"], "week": week, "step": step["id"], "code": code, "mine": mine}
    return list(pieces.values())


def agent_source(pieces):
    out = []
    for p in pieces:
        out.append(f"# --- {p['name']} (week {p['week']}) ---\n{p['code']}")
        if p["name"] == "identity":
            out.append("BASE_PERSONA = PERSONA")
    return "\n\n".join(out) + ("\n" if out else "")


def setup_code(week, theme, agent_name="", passed_code=None):
    """Runs before the lab: helpers, the theme's data, and the learner's agent as it stood after last week."""
    data = THEMES[theme if theme in THEMES else DEFAULT_THEME]["data"]
    pieces = agent_pieces(week - 1, theme, agent_name, passed_code)
    return IMPORTS + data + agent_source(pieces) + WEEK_SETUP.get(week, "")


def agent_name_in(source):
    """The name a learner gave their agent in week 1, read from their code without running it."""
    try:
        tree = ast.parse(source)
    except (SyntaxError, ValueError, RecursionError):
        return ""
    for node in tree.body:
        if isinstance(node, ast.Assign) and any(isinstance(t, ast.Name) and t.id == "NAME" for t in node.targets):
            if isinstance(node.value, ast.Constant) and isinstance(node.value.value, str):
                return " ".join("".join(c for c in node.value.value if c.isprintable()).split())[:40]
    return ""


def abilities(theme, agent_name, weeks_done):
    return [{"week": w, "text": render(w, theme, agent_name)["ability"], "unlocked": w in weeks_done} for w in sorted(LABS)]
