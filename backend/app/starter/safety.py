"""Limits for a public agent, so strangers can't use up your AI calls."""
import time

from agent import PERSONA, run_agent, trim
from provider import AIError

PER_PERSON = 20   # messages per person per day
EVERYONE = 200    # messages per day in total
MAX_LETTERS = 1000  # longest message it will read

_counts = {}


def _allowed(person):
    day = time.strftime("%Y-%m-%d")
    for key in [k for k in _counts if k[0] != day]:
        del _counts[key]
    if _counts.get((day, person), 0) >= PER_PERSON or _counts.get((day, None), 0) >= EVERYONE:
        return False
    for who in (person, None):
        _counts[day, who] = _counts.get((day, who), 0) + 1
    return True


def new_chat():
    return [{"role": "system", "content": PERSONA + " Use your tools for facts. Never guess. "
             "If someone is rude or asks about something else, stay polite and say what you can help with."}]


def answer(person, text, messages):
    """One safe turn. Tools that change things stay off, because run_agent says no unless you approve."""
    text = (text or "").strip()
    if not text:
        return "Send me a message and I'll do my best to help."
    if len(text) > MAX_LETTERS:
        return "That's a bit long for me. Can you make it shorter?"
    if not _allowed(person):
        return "I've reached my limit for today. Please come back tomorrow."
    trim(messages)
    while len(messages) > 1 and messages[1]["role"] != "user":
        messages.pop(1)  # a tool's result makes no sense without the request before it
    before = len(messages)
    try:
        return run_agent(text, messages=messages) or "Sorry, I don't have an answer for that."
    except AIError as error:
        del messages[before:]
        print("AI error:", error)
        return "Sorry, I'm having trouble right now. Please try again in a minute."
    except Exception as error:  # a model can call a tool with the wrong inputs
        del messages[before:]
        print("Error:", type(error).__name__, error)
        return "Sorry, something went wrong with that one. Try asking in a different way."
