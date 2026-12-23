from .steps import code, explain, gaps, order, predict

WEEK3 = {
    "week": 3,
    "title": "Prompts that return data",
    "ability": "Turns messy text into clean data",
    "intro": "People write messy messages. Programs need tidy data. Today your agent learns to turn a <<message_noun>> into something a program can use, "
             "and to stay calm when the model gets it wrong.",
    "share": "<<agent_name>> can now turn messy messages into a clean table. The strangest message I tried was: ",
    "steps": [
        predict("dicts", "Look something up by its label",
                "A **dictionary** stores values under labels called **keys**. You read a value by putting its key in square brackets.",
                "What will this show?", ["price", "bag", "4000", "An error"], 2,
                "`order[\"price\"]` means: find the value stored under the key price. That's 4000.",
                snippet='order = {"item": "bag", "price": 4000}\nprint(order["price"])', lesson="Tidy data"),
        gaps("make-dict", "Do it by hand first",
             """Here is a real-looking <<message_noun>>. Before asking the model, decide what the right answer is.

`SAMPLES` is a list of messages that's already loaded, and `SAMPLES[0]` is the first one.""",
             "Run it to read the message, then type the right value for `<<strict_key>>` in the gap. Keep the quotes.",
             'print(SAMPLES[0])\nright = {"<<strict_key>>": "____"}\nprint(right)\n', ["<<strict_value>>"],
             """_v = str(right["<<strict_key>>"]).lower().replace(",", "").strip()
assert _v.startswith("<<strict_value>>"), "Read the message again. What does it say for <<strict_key>>? (<<k2_words>>)" """,
             "It's written in the message. Type only the value itself.", lesson="Tidy data"),
        gaps("prompt", "Ask for exactly what you want",
             """**JSON** is a way of writing data as text. It looks almost the same as a Python dictionary, and every programming language can read it.

To get good JSON from a model, name each key and say what goes in it. Use `temperature=0`, because you want the same careful answer every time.""",
             "Finish the instructions by naming the three keys: `<<k1>>`, `<<k2>>` and `<<k3>>`.",
             'INSTRUCTIONS = """Read the message and reply with JSON only, no other words.\nUse exactly these keys:\n- ____: <<k1_words>>\n- ____: <<k2_words>>\n- ____: <<k3_words>>\nIf something is missing, use null."""\n\nraw = ask(SAMPLES[0], system=INSTRUCTIONS, temperature=0)\nprint(raw)\n',
             ["<<k1>>", "<<k2>>", "<<k3>>"],
             """for _k in ["<<k1>>", "<<k2>>", "<<k3>>"]:
    assert f"- {_k}" in INSTRUCTIONS, f"Your instructions should name the key {_k}."
assert isinstance(raw, str) and "{" in raw, "The reply doesn't look like JSON. Run it again." """,
             "Type one key in each gap, in the same order as the task.",
             agent="instructions", defines=["INSTRUCTIONS"], lesson="Ask for data"),
        order("parse", "From text to a dictionary",
              """The reply is still just text. `json.loads(...)` turns JSON text into a dictionary.

Models sometimes wrap JSON in extra words. This finds the first `{` and the last `}`, and keeps only what's between them.""",
              "Tap the lines in order to build `parse_json`.",
              ["import json", "def parse_json(text):", "    start = text.index(\"{\")", "    end = text.rindex(\"}\") + 1", "    return json.loads(text[start:end])"],
              """assert parse_json('Sure! {"a": 1} Done')["a"] == 1, "parse_json should find the JSON inside the text." """,
              "Import first. Find the start, then the end, then hand back the dictionary.",
              agent="parse_json", defines=["parse_json"], lesson="Ask for data"),
        predict("errors", "When the reply isn't JSON",
                """Sometimes the model replies "Sorry, I can't do that." There's no `{` in that, so `parse_json` fails.

`try` runs some code. If it fails, Python jumps to `except` instead of stopping.""",
                "What will this show?", ["It crashes with a red error", "ok", "try again", "Both ok and try again"], 2,
                "`int(\"hello\")` fails, so Python skips the next line and runs the `except` part.",
                snippet='try:\n    number = int("hello")\n    print("ok")\nexcept ValueError:\n    print("try again")', lesson="Stay calm"),
        gaps("extract", "An extractor that never crashes",
             """`None` is Python's word for "nothing here". Returning it lets the rest of your program carry on and decide what to do.""",
             "Fill the gaps so `extract` returns the dictionary, or `None` if the reply can't be read.",
             'def extract(message):\n    raw = ask(message, system=INSTRUCTIONS, temperature=0)\n    ____:\n        return parse_json(raw)\n    ____ ValueError:\n        return None\n\nprint(extract(SAMPLES[0]))\n',
             ["try", "except"],
             """_d = extract(SAMPLES[0])
assert isinstance(_d, dict), "extract should return a dictionary for a normal message."
for _k in ["<<k1>>", "<<k2>>", "<<k3>>"]:
    assert _k in _d, f"The key {_k} is missing. Go back and check your instructions."
_v = str(_d["<<strict_key>>"]).lower().replace(",", "")
assert _v.startswith("<<strict_value>>"), "The value for <<strict_key>> isn't right yet. Make your instructions clearer."
_real = ask
globals()["ask"] = lambda *a, **k: "Sorry, I can't help with that."
extract.__globals__["ask"] = globals()["ask"]
try:
    assert extract("hello") is None, "When the reply isn't JSON, return None."
except ValueError:
    raise AssertionError("extract crashed on a bad reply. Put parse_json inside try.") from None
finally:
    extract.__globals__["ask"] = _real """,
             "One word starts the risky part. The other says what to do if it fails.",
             agent="extract", defines=["extract"], lesson="Stay calm"),
        code("table", "A whole inbox, one table",
             "One message is a trick. A whole list is a tool. Loop over every sample and keep the good results.",
             "Fill `rows` with the result for each message in `SAMPLES`. Skip any that come back as `None`.",
             'rows = []\nfor message in SAMPLES:\n    row = extract(message)\n    # if row is not None, add it to rows\n\nfor row in rows:\n    print(row)\n',
             """assert isinstance(rows, list) and len(rows) >= 3, "rows should have one dictionary for each message. Use rows.append(row) inside the loop."
assert all(isinstance(r, dict) for r in rows), "Skip results that are None: if row is not None:" """,
             "    if row is not None:\n        rows.append(row)",
             'rows = []\nfor message in SAMPLES:\n    row = extract(message)\n    if row is not None:\n        rows.append(row)\n\nfor row in rows:\n    print(row)\n', lesson="Use it"),
        code("break-it", "Try to fool it",
             "Good builders try to break their own work before someone else does.",
             "Write the messiest <<message_noun>> you can, in `tricky`. Mix languages, leave something out, or add a typo. Use made-up details only.",
             'tricky = ""\nresult = extract(tricky)\nprint(result)\n',
             """assert isinstance(tricky, str) and len(tricky.strip()) >= 15, "Write a longer message in tricky, between the quotes." """,
             'tricky = "Oga I wan ..."',
             'tricky = "Oga I wan two of that thing I buy last week, same place abeg"\nresult = extract(tricky)\nprint(result)\n', lesson="Break it"),
        explain("why", "Would you trust it?",
                "Look at what your extractor did with your tricky message.",
                "What did it get right or wrong? If this ran in real life, which mistake would hurt someone the most?", lesson="Break it"),
        code("retry", "Ask again, better",
             "If the first reply is bad, tell the model what was wrong and let it try once more. Many real systems do exactly this.",
             "Finish `extract_twice`: if the first try is `None`, call `extract` again with a reminder added to the message.",
             'def extract_twice(message):\n    first = extract(message)\n    if first is not None:\n        return first\n    # try again, with a reminder to reply with JSON only\n\n\nprint(extract_twice(SAMPLES[1]))\n',
             """_calls = []
_real = extract_twice.__globals__["extract"]
extract_twice.__globals__["extract"] = lambda m: (_calls.append(m), None if len(_calls) == 1 else {"ok": 1})[1]
try:
    _r = extract_twice("hi")
finally:
    extract_twice.__globals__["extract"] = _real
assert _r == {"ok": 1} and len(_calls) == 2, "Call extract a second time when the first result is None, and return it."
assert _calls[1] != "hi", "Add a reminder to the message the second time." """,
             '    return extract(message + "\\nReply with JSON only.")',
             'def extract_twice(message):\n    first = extract(message)\n    if first is not None:\n        return first\n    return extract(message + "\\nReply with JSON only.")\n\n\nprint(extract_twice(SAMPLES[1]))\n',
             stretch=True, lesson="Go deeper"),
    ],
}
