"""Interactive labs, for every week and theme: solutions pass, starters don't, and the agent carries over."""
import contextlib
import io
import os
import sys

import pytest

from app import labs
from app.labcontent.themes import THEMES
from app.labs import LABS
from fake_akada import make_module

EVERY = [(w, t) for w in sorted(LABS) for t in THEMES]
RUNS = ("code", "gaps", "order")


@pytest.fixture(autouse=True)
def akada():
    sys.modules["akada"] = make_module()
    yield sys.modules["akada"]
    sys.modules.pop("akada", None)
    os.environ.pop("AI_API_KEY", None)


def run_step(ns, step, code):
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        exec(compile(code, "<your code>", "exec"), ns)
    scope = dict(ns)
    scope["__output__"], scope["__code__"] = out.getvalue(), code
    with contextlib.redirect_stdout(io.StringIO()):
        exec(step["check"], scope)


def fresh(week, theme, passed_code=None):
    ns = {"__name__": "__main__"}
    exec(labs.setup_code(week, theme, "", passed_code), ns)
    return ns


@pytest.mark.parametrize("week,theme", EVERY)
def test_solutions_pass_in_order(week, theme):
    ns = fresh(week, theme)
    for step in labs.render(week, theme)["steps"]:
        if step["kind"] in RUNS:
            try:
                run_step(ns, step, step["solution"])
            except AssertionError as e:
                pytest.fail(f"week {week} ({theme}) step {step['id']}: {e}")


@pytest.mark.parametrize("week,theme", EVERY)
def test_unfinished_code_does_not_pass(week, theme):
    ns = fresh(week, theme)
    for step in labs.render(week, theme)["steps"]:
        if step["kind"] not in RUNS:
            continue
        start = "\n".join(labs.shuffled(step)) if step["kind"] == "order" else step["starter"]
        with pytest.raises(Exception) as err:
            run_step(dict(ns), step, start)
        if isinstance(err.value, AssertionError):
            assert str(err.value).strip(), f"week {week} {step['id']}: a failing check should say why"
        run_step(ns, step, step["solution"])


@pytest.mark.parametrize("week,theme", EVERY)
def test_steps_are_complete(week, theme):
    lab = labs.render(week, theme)
    assert "<<" not in repr(lab) and ">>" not in repr(lab).replace(">>>", ""), "a placeholder wasn't filled in"
    assert len({s["id"] for s in lab["steps"]}) == len(lab["steps"])
    assert lab["ability"] and lab["share"]
    for s in lab["steps"]:
        assert s["title"] and s["body"] and s["task"] and s["lesson"], s["id"]
        if s["kind"] in RUNS:
            assert s["check"] and s["hint"] and s["solution"], s["id"]
        if s["kind"] == "predict":
            assert 0 <= s["answer"] < len(s["options"]) and s["why"], s["id"]
        if s["agent"]:
            code, names = labs.definitions(s["solution"])
            assert set(s["defines"]) <= names, f"{s['id']} doesn't define what it promises"
    core = [s for s in lab["steps"] if not s["stretch"]]
    assert 6 <= len(core) <= 10 and any(s["kind"] == "explain" for s in core)


def test_right_answers_are_not_sent_to_the_browser():
    for week in LABS:
        for s in labs.render(week)["steps"]:
            out = labs.public_step(s)
            assert not {"answer", "why"} & set(out)
            if s["kind"] == "order":
                assert out["lines"] != s["lines"] and sorted(out["lines"]) == sorted(s["lines"])


def test_first_steps_need_no_python_knowledge():
    first = LABS[1]["steps"][0]
    assert len(first["starter"].strip().splitlines()) == 1


def test_a_learners_own_code_carries_into_later_weeks():
    mine = {(1, "identity"): 'NAME = "Zee"\nPERSONA = f"You are {NAME}, very calm."\nprint(ask("spends a call"))'}
    ns = fresh(5, "shop", mine)
    assert ns["PERSONA"] == "You are Zee, very calm."
    pieces = {p["name"]: p for p in labs.agent_pieces(4, "shop", "", mine)}
    assert pieces["identity"]["mine"] and not pieces["look_up"]["mine"]
    assert "ask(" not in pieces["identity"]["code"], "loading an agent must not spend AI calls"


@pytest.mark.parametrize("broken", ["def look_up(item:\n", "look_for = 1", ""])
def test_broken_pieces_fall_back_to_the_worked_version(broken):
    ns = fresh(5, "shop", {(4, "look-up"): broken})
    assert "12500" in ns["look_up"]("ankara tote bag")


@pytest.mark.parametrize("theme", THEMES)
def test_the_finished_agent_works(theme, akada):
    """Week 9's agent looks things up, refuses risky actions by default, and allows them when approved."""
    words, ns = THEMES[theme], {}
    exec(labs.setup_code(9, theme), ns)
    assert akada.calls == 0, "loading the agent should be free"
    log = []
    assert words["value"] in ns["run_agent"](words["question"], log=log)
    assert log and "look_up" in log[0]
    assert "Not allowed" in ns["run_agent"](words["action_question"])
    assert ns[words["action_log"]] == []
    ns["run_agent"](words["action_question"], approve=lambda n, a: True)
    assert len(ns[words["action_log"]]) == 1
    names = [t["function"]["name"] for t in ns["TOOLS"]]
    assert len(names) == len(set(names)) and set(names) == set(ns["FUNCTIONS"])


def test_running_a_tools_step_twice_does_not_duplicate_tools():
    ns = fresh(5, "shop")
    steps = {s["id"]: s for s in labs.render(5)["steps"]}
    run_step(ns, steps["action"], steps["action"]["solution"])
    for _ in range(2):
        run_step(ns, steps["describe-action"], steps["describe-action"]["solution"])
    assert len(ns["TOOLS"]) == 2


def test_agent_names_cannot_break_the_code():
    ns = {}
    exec(labs.setup_code(9, "shop", 'Bo"b\\{x}'), ns)
    assert ns["NAME"] == "Bobx"


def test_every_lab_week_has_a_lab():
    from app.course import WEEKS
    assert sorted(LABS) == [w["week"] for w in WEEKS if w["kind"] == "lab"]


def test_code_that_leans_on_something_missing_falls_back():
    mine = {(4, "look-up"): "def look_up(item):\n    return my_other_function(item)\n"}
    assert not {p["name"]: p for p in labs.agent_pieces(4, "shop", "", mine)}["look_up"]["mine"]
    fine = {(4, "look-up"): "import math\ndef look_up(item):\n    parts = [str(DATA.get(i)) for i in [item.lower()]]\n    return parts[0] + str(math.pi)\n"}
    assert {p["name"]: p for p in labs.agent_pieces(4, "shop", "", fine)}["look_up"]["mine"]


def test_agent_design_doc_matches_the_labs():
    import runpy
    from pathlib import Path
    doc = runpy.run_path(str(Path(__file__).resolve().parents[1] / "scripts" / "agent_doc.py"), run_name="doc")
    assert doc["FILE"].read_text(encoding="utf-8") == doc["build"](), "Run: python backend/scripts/agent_doc.py"


def test_the_homepage_and_learner_area_share_one_syllabus(client):
    from app.course import WEEKS
    public = client.get("/api/public/course").json()
    assert [w["title"] for w in public["weeks"]] == [w["title"] for w in WEEKS]
    assert sorted(n for p in public["phases"] for n in p["weeks"]) == list(range(1, 13))
