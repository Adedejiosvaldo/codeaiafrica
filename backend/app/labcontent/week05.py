from .steps import code, explain, gaps, predict

WEEK5 = {
    "week": 5,
    "title": "Loops, memory and limits",
    "ability": "Takes action safely: asks first, keeps a log and knows when to stop",
    "intro": "Looking things up is safe. Doing things is not. Today your agent learns to act, and you build the controls around it: "
             "approval, a log and a hard stop. All that code around the model has a name: the **harness**.",
    "share": "<<agent_name>> can now take action, but only when I say yes. The first thing it asked my permission for was: ",
    "steps": [
        predict("while", "A loop with no end",
                "`while True` repeats forever, unless something inside stops it.",
                "An agent keeps asking for the same tool again and again. What happens if your loop has no limit?",
                ["The model gets bored and stops", "It runs until your calls or your money run out", "Python stops it after 10 rounds"], 1,
                "Nothing stops it by itself. That's why real agents always have a step limit.",
                snippet="while True:\n    message = chat(messages, tools=TOOLS)\n    # ...run the tool, then go round again", lesson="Taking action"),
        gaps("action", "A tool that changes something",
             """`look_up` only reads. This new tool **writes**: it changes a list. If the agent uses it by mistake, something real goes wrong, such as <<action_risk>>.""",
             "Fill the gaps so `<<action>>` saves a record in `<<action_log>>`.",
             '<<action_log>> = []\n\ndef <<action>>(item, <<action_arg>>):\n    <<action_log>>.____({"item": item, "<<action_arg>>": <<action_arg>>})\n    ____ f"Done: {item}, {<<action_arg>>}"\n\nprint(<<action>>("<<example_item>>", <<action_value>>))\nprint(<<action_log>>)\n',
             ["append", "return"],
             """_n = len(<<action_log>>)
_r = <<action>>("test item", <<action_value>>)
assert len(<<action_log>>) == _n + 1, "Add the record to the list."
assert isinstance(_r, str) and "Done" in _r, "Hand back a message, so the model knows it worked."
<<action_log>>.pop() """,
             "You've used both words before: one adds to a list, one hands back a value.",
             agent="action", defines=["<<action_log>>", "<<action>>"], lesson="Taking action"),
        gaps("describe-action", "Mark it as risky",
             """This makes a longer list of tools: everything you had, plus the new one.

`NEEDS_APPROVAL` is your own list. The model never sees it, and can't argue with it.""",
             "Fill the gaps to add the tool's name to the description and to the approval list.",
             'TOOLS = [t for t in TOOLS if t["function"]["name"] != "<<action>>"] + [{\n    "type": "function",\n    "function": {\n        "name": "____",\n        "description": "<<action_words>>. Only use this when the <<user>> clearly asks for it.",\n        "parameters": {\n            "type": "object",\n            "properties": {"item": {"type": "string"}, "<<action_arg>>": {"type": "<<action_type>>"}},\n            "required": ["item", "<<action_arg>>"],\n        },\n    },\n}]\nFUNCTIONS = {**FUNCTIONS, "<<action>>": <<action>>}\nNEEDS_APPROVAL = ["____"]\nprint([t["function"]["name"] for t in TOOLS])\n',
             ["<<action>>", "<<action>>"],
             """assert TOOLS[-1]["function"]["name"] == "<<action>>", "The tool's name must match your function: <<action>>."
assert "<<action>>" in NEEDS_APPROVAL, "Put <<action>> in the approval list."
assert "look_up" not in NEEDS_APPROVAL, "look_up only reads, so it doesn't need approval." """,
             "Both gaps are the name of the function from the last step.",
             agent="action_tools", defines=["TOOLS", "FUNCTIONS", "NEEDS_APPROVAL"], lesson="Taking action"),
        gaps("approval", "Ask before acting",
             """This function stands between the model and the real world.

`approve` is itself a function, passed in as an input. It gets the tool's name and inputs, and answers `True` or `False`.""",
             "Fill the gaps in `safe_run`: check whether the tool is on the approval list, and block it if the answer is no.",
             'def safe_run(call, approve):\n    name = call["function"]["name"]\n    if name in ____:\n        if ____ approve(name, call["function"]["arguments"]):\n            return "Not allowed. The owner said no. Tell the <<user>>, and don\'t try again."\n    return run_tool(call)\n',
             ["NEEDS_APPROVAL", "not"],
             """import json as _json
_c = {"id": "c1", "function": {"name": "<<action>>", "arguments": _json.dumps({"item": "test", "<<action_arg>>": <<action_value>>})}}
_n = len(<<action_log>>)
assert "Not allowed" in safe_run(_c, lambda n, a: False), "When approve says False, block the tool."
assert len(<<action_log>>) == _n, "A blocked action must not change anything."
assert "Done" in safe_run(_c, lambda n, a: True), "When approve says True, run the tool."
<<action_log>>.pop()
_l = {"id": "c2", "function": {"name": "look_up", "arguments": _json.dumps({"item": "<<example_item>>"})}}
assert "<<value>>" in safe_run(_l, lambda n, a: False), "Safe tools like look_up shouldn't need approval." """,
             "The first gap is your approval list. The second is the word that turns True into False.",
             agent="safe_run", defines=["safe_run"], lesson="Stay in control"),
        gaps("harness", "Your harness",
             """This is `run_agent` again, with everything a real agent needs. Read it slowly. You've built every part of it.

- `messages` lets it remember earlier turns
- `max_steps` is the hard stop
- `log` records what it did and why
- `approve` guards the risky tools. If nobody passes one in, the answer is always no.""",
             "Fill the three gaps.",
             'def always_no(name, inputs):\n    return False\n\ndef run_agent(question, messages=None, max_steps=6, log=None, approve=always_no):\n    if messages is None:\n        messages = [{"role": "system", "content": PERSONA + " Use your tools for facts. Never guess."}]\n    messages.append({"role": "user", "content": question})\n    for step in range(____):\n        message = chat(messages, tools=TOOLS)\n        messages.append(message)\n        if not message.get("tool_calls"):\n            return message["content"]\n        for call in message["tool_calls"]:\n            result = safe_run(call, ____)\n            if log is not None:\n                log.____(f"step {step + 1}: {call[\'function\'][\'name\']} {call[\'function\'][\'arguments\']} -> {result}")\n            messages.append({"role": "tool", "tool_call_id": call["id"], "content": result})\n    return "Stopped: too many steps."\n',
             ["max_steps", "approve", "append"],
             """_g = run_agent.__globals__
_real, _n = _g["chat"], []
def _forever(messages, tools=None, **k):
    _n.append(1)
    if len(_n) > 20:
        raise AssertionError("Your agent never stopped. Use max_steps in the for line.")
    return {"role": "assistant", "content": None, "tool_calls": [{"id": "c1", "type": "function", "function": {"name": "look_up", "arguments": '{"item": "<<example_item>>"}'}}]}
_g["chat"] = _forever
try:
    _log = []
    assert run_agent("loop", max_steps=3, log=_log) == "Stopped: too many steps.", "After max_steps rounds, return the Stopped message."
    assert len(_n) == 3, f"With max_steps=3 the model should be called 3 times, not {len(_n)}."
    assert len(_log) == 3 and "look_up" in _log[0], "Add one line to the log for each tool call."
finally:
    _g["chat"] = _real """,
             "The three gaps are: the limit, the approval function, and the word that adds to a list.",
             agent="run_agent", defines=["always_no", "run_agent"], lesson="Stay in control"),
        code("say-no", "First, say no",
             """Give your agent a job that needs approval, and don't approve it. Then read the log.""",
             "Run this. Then print the log, one line at a time, to see what your agent tried to do.",
             'log = []\nanswer = run_agent("<<action_question>>", log=log)\nprint(answer)\n# Print each line of the log\n',
             """assert isinstance(log, list), "Keep log=log in the call, so the steps are recorded."
assert "for line in" in __code__ or "print(log" in __code__ or "in log" in __code__, "Print the log: for line in log: print(line)" """,
             "for line in log:\n    print(line)",
             'log = []\nanswer = run_agent("<<action_question>>", log=log)\nprint(answer)\nfor line in log:\n    print(line)\n', lesson="Use it"),
        code("say-yes", "Now approve it",
             "Your approval function can look at the inputs and decide. Here, you're the owner.",
             "Finish `ask_owner`: show what the agent wants to do, then return `True`.",
             'def ask_owner(name, inputs):\n    print("The agent wants to run", name, "with", inputs)\n    # say yes\n\n\nanswer = run_agent("<<action_question>>", approve=ask_owner)\nprint(answer)\nprint(<<action_log>>)\n',
             """import contextlib as _c, io as _io
with _c.redirect_stdout(_io.StringIO()):
    _ok = ask_owner("test", "{}")
assert _ok is True, "ask_owner should return True to say yes."
assert "approve=ask_owner" in __code__.replace(" ", ""), "Pass your function in with approve=ask_owner." """,
             "    return True",
             'def ask_owner(name, inputs):\n    print("The agent wants to run", name, "with", inputs)\n    return True\n\n\nanswer = run_agent("<<action_question>>", approve=ask_owner)\nprint(answer)\nprint(<<action_log>>)\n', lesson="Use it"),
        predict("prompt-or-code", "Rules in the prompt, or in code?",
                "You could write \"always ask before acting\" in the system prompt and skip `safe_run` completely.",
                "Why is the check in your code safer?",
                ["Code runs faster", "The model might ignore or be tricked out of a prompt rule, but it can't skip your code", "Prompts can't contain rules"], 1,
                "A prompt is a request. Code is a wall. Use prompts to guide behaviour, and code for anything that must never happen.", lesson="Break it"),
        explain("why", "Where would you draw the line?",
                "Think about an agent working for a real person.",
                "Name one thing your agent could do without asking, and one thing it should never do without approval. Why?", lesson="Break it"),
        code("smart-approval", "Approve the small things",
             "Real systems often approve safe requests automatically, and only stop for unusual ones.",
             "Write `approve_known(name, inputs)` that returns `True` only when the item in `inputs` (JSON text) is a key in `DATA`.",
             'def approve_known(name, inputs):\n    pass\n',
             """import json as _json
assert approve_known("x", _json.dumps({"item": "<<example_item>>"})) is True, "Approve items that are in DATA."
assert approve_known("x", _json.dumps({"item": "<<missing_item>>"})) is False, "Refuse items that aren't in DATA." """,
             '    return json.loads(inputs)["item"].lower() in DATA',
             'def approve_known(name, inputs):\n    return json.loads(inputs)["item"].lower() in DATA\n',
             stretch=True, lesson="Go deeper"),
    ],
}
