"""Helpers for writing lab steps. Every text may use <<key>> placeholders, filled in from the learner's theme.

Kinds of step:
- code:    write or change Python in the editor; `check` runs after it
- gaps:    fill the ____ gaps in working code (easy on a phone); `check` runs on the finished code
- order:   tap lines into the right order; the finished code runs so later steps can use it
- predict: read some code or an idea, choose what happens, then see why
- explain: write a sentence or two in your own words; a TA can read it

`agent="name"` marks a step whose code becomes part of the learner's agent, and `defines` lists the names it must
create. Later weeks start from those pieces. `stretch=True` marks optional "Go deeper" steps.
"""


def _step(kind, id, title, body, **kw):
    return {"kind": kind, "id": id, "title": title, "body": body, "stretch": False, "agent": None, "defines": [],
            "viz": None, "lesson": "", **kw}


def code(id, title, body, task, starter, check, hint, solution, **kw):
    return _step("code", id, title, body, task=task, starter=starter, check=check, hint=hint, solution=solution, **kw)


def gaps(id, title, body, task, template, fills, check, hint, **kw):
    parts = template.split("____")
    if len(parts) != len(fills) + 1:
        raise ValueError(f"{id}: {len(parts) - 1} gaps but {len(fills)} answers")
    solution = parts[0] + "".join(f + p for f, p in zip(fills, parts[1:]))
    return _step("gaps", id, title, body, task=task, starter=template, check=check, hint=hint, solution=solution, **kw)


def order(id, title, body, task, lines, check, hint, **kw):
    return _step("order", id, title, body, task=task, lines=lines, starter="", check=check, hint=hint,
                 solution="\n".join(lines) + "\n", **kw)


def predict(id, title, body, question, options, answer, why, snippet="", **kw):
    return _step("predict", id, title, body, task=question, snippet=snippet, options=options, answer=answer, why=why, **kw)


def explain(id, title, body, question, **kw):
    return _step("explain", id, title, body, task=question, **kw)
