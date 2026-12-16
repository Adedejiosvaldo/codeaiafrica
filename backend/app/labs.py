"""Interactive labs: step-by-step exercises that run in the learner's browser.

Each step has:
- body: the explanation, in a small Markdown subset (paragraphs, **bold**, `code`,
  fenced ```python blocks and "- " bullet lists)
- task: what to do, shown in a highlighted box
- starter: the code the editor starts with
- check: Python run after the learner's code, in the same namespace. It raises
  AssertionError("hint") when the step isn't done. It can read __output__ (what
  the learner's code printed) and __code__ (the code they wrote).
- hint and solution: shown on request (the solution after a couple of tries)

Passing every step marks the week as submitted.
"""

from .labcontent.week07 import WEEK7  # first AI call, system prompts, JSON, failures
from .labcontent.week08 import WEEK8  # embeddings and search
from .labcontent.week09 import WEEK9  # RAG with citations
from .labcontent.week10 import WEEK10  # tools and the agent loop

# The agent course (course.py) week each lab belongs to, and the title it shows under.
# Weeks with a lab of kind "lab" but no entry here show "lab on the way" until it's written.
_PLACEMENT = [(1, WEEK7, "What an LLM actually does"), (4, WEEK10, "Tools"),
              (6, WEEK8, "Meaning as numbers"), (7, WEEK9, "Ask your documents")]
LABS = {}
for _week, _lab, _title in _PLACEMENT:
    _lab.update(week=_week, title=_title)
    _lab.setdefault("setup", "")
    _lab.setdefault("uses_ai", False)
    _lab.setdefault("completes_week", True)
    LABS[_week] = _lab


def step_ids(week):
    return [step["id"] for step in LABS[week]["steps"]]
