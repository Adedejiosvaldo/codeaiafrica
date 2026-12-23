from .steps import code, explain, gaps, order, predict

WEEK4 = {
    "week": 4,
    "title": "Tools",
    "ability": "Looks up real information instead of guessing",
    "intro": "In week 1 your agent guessed. Today you fix that. You'll give it a **tool**: a function it can ask your code to run. "
             "This is the step that turns a chatbot into an agent.",
    "share": "<<agent_name>> stopped guessing today. I gave it a tool, and it answered: ",
    "steps": [
        predict("returns", "What a function hands back",
                "You've written functions already. The value after `return` is what you get back when you use the function.",
                "What will this show?", ["double", "4", "8", "Nothing"], 2,
                "`double(4)` runs the function with `n` set to 4, and hands back 4 times 2.",
                snippet="def double(n):\n    return n * 2\n\nprint(double(4))", lesson="Make a tool"),
        gaps("look-up", "A tool is just a function",
             """`DATA` is a dictionary that's already loaded. For each <<topic_noun>> it holds the <<field_words>>.

`.get(key, fallback)` looks up a key. If the key isn't there, you get the fallback instead of an error.""",
             "Fill the gaps so `look_up` finds an item in `DATA`, and hands back the result as text.",
             'def look_up(item):\n    found = DATA.____(item.lower().strip(), "Not found. Say you don\'t have it.")\n    ____ str(found)\n\nprint(look_up("<<example_item>>"))\nprint(look_up("<<missing_item>>"))\n',
             ["get", "return"],
             """_a = look_up("<<example_item>>")
assert isinstance(_a, str) and "<<value>>" in _a, "look_up should return the details for <<example_item>>, as text."
assert "Not found" in look_up("<<missing_item>>"), "For an unknown item, return the Not found message." """,
             "The first gap is the dictionary method from the explanation. The second hands the answer back.",
             agent="look_up", defines=["look_up"], lesson="Make a tool"),
        gaps("describe", "Tell the model about it",
             """The model can't see your code. It only sees a description, so write it like instructions for a new worker: what the tool does, and when to use it.

`FUNCTIONS` connects the name the model uses to the real function.""",
             "Fill the gaps: the tool's name, and the label for the one input it needs.",
             'TOOLS = [{\n    "type": "function",\n    "function": {\n        "name": "____",\n        "description": "Get the <<field_words>> for one <<topic_noun>>. Always use this instead of guessing.",\n        "parameters": {\n            "type": "object",\n            "properties": {"____": {"type": "string", "description": "The <<topic_noun>>, for example <<example_item>>"}},\n            "required": ["item"],\n        },\n    },\n}]\nFUNCTIONS = {"look_up": look_up}\nprint("Tool ready:", TOOLS[0]["function"]["name"])\n',
             ["look_up", "item"],
             """_f = TOOLS[0]["function"]
assert _f["name"] == "look_up", "The name must match your function exactly: look_up."
assert "item" in _f["parameters"]["properties"], "Your function takes one input. What did you call it? def look_up(item):" """,
             "Look at the line `def look_up(item):` from the last step. Both answers are there.",
             agent="tools", defines=["TOOLS", "FUNCTIONS"], lesson="Make a tool"),
        code("ask-for-tool", "Watch the model ask for it",
             """When you send `tools=TOOLS`, the model has a choice: answer, or ask you to run a tool.

It doesn't run anything itself. It sends back a **tool call**: the name of a tool and the inputs to use.""",
             "Run this and read what comes back. Then change the question to one that needs your tool in a different way.",
             'message = chat([{"role": "user", "content": "Hello!"}], tools=TOOLS)\nprint("Words:", message.get("content"))\nprint("Tool calls:", message.get("tool_calls"))\n',
             """assert "Hello!" not in __code__, "Change the message to a question that needs the tool, like: <<question>>"
assert message.get("tool_calls"), "The model answered without your tool this time. Ask about something specific in DATA." """,
             'Try: "<<question>>"',
             'message = chat([{"role": "user", "content": "<<question>>"}], tools=TOOLS)\nprint("Words:", message.get("content"))\nprint("Tool calls:", message.get("tool_calls"))\n', lesson="The agent loop"),
        gaps("run-tool", "Do what it asked",
             """A tool call looks like this. The inputs arrive as JSON text, so you need `json.loads` again:

```python
{"id": "call_1", "function": {"name": "look_up", "arguments": "{\\"item\\": \\"<<example_item>>\\"}"}}
```

`**inputs` hands each entry of a dictionary to a function as a named input.""",
             "Fill the gaps in `run_tool`.",
             'def run_tool(call):\n    name = call["function"]["____"]\n    inputs = json.____(call["function"]["arguments"] or "{}")\n    if name not in FUNCTIONS:\n        return "There is no tool called " + name\n    return FUNCTIONS[name](**inputs)\n',
             ["name", "loads"],
             """_c = {"id": "c1", "function": {"name": "look_up", "arguments": '{"item": "<<example_item>>"}'}}
assert "<<value>>" in run_tool(_c), "run_tool should run look_up and return its result."
assert "no tool" in run_tool({"id": "c2", "function": {"name": "fly", "arguments": "{}"}}), "Keep the check for tools that don't exist." """,
             "One gap is the label that holds the tool's name. The other is the JSON function you used last week.",
             agent="run_tool", defines=["run_tool"], lesson="The agent loop"),
        predict("loop-idea", "The agent loop",
                """Press through the example below. The same steps repeat until the model has what it needs:

- the model asks for a tool
- your code runs it and sends back the result
- the model decides again: another tool, or a final answer""",
                "Who actually runs the tool?", ["The model", "Your code", "The internet"], 1,
                "The model only writes a request. Your code decides whether to run it. That's what keeps you in control, and next week you'll use that control.",
                viz="agent-loop", lesson="The agent loop"),
        order("loop", "Build the loop",
              """Here's the heart of every AI agent. Each time round, the model either gives a final answer or asks for tools.

`for step in range(6)` stops after 6 rounds, just in case. Next week you'll see why that matters.""",
              "Tap the lines in order to build `run_agent`.",
              ['def run_agent(question):',
               '    messages = [{"role": "system", "content": PERSONA + " Use your tools for facts. Never guess."}]',
               '    messages.append({"role": "user", "content": question})',
               '    for step in range(6):',
               '        message = chat(messages, tools=TOOLS)',
               '        if not message.get("tool_calls"):',
               '            return message["content"]',
               '        messages.append(message)',
               '        for call in message["tool_calls"]:',
               '            messages.append({"role": "tool", "tool_call_id": call["id"], "content": run_tool(call)})',
               '    return "Stopped: too many steps."'],
              """_g = run_agent.__globals__
_real, _n = _g["chat"], []
def _fake(messages, tools=None, **k):
    _n.append(len(messages))
    if len(_n) == 1:
        return {"role": "assistant", "content": None, "tool_calls": [{"id": "c1", "type": "function", "function": {"name": "look_up", "arguments": '{"item": "<<example_item>>"}'}}]}
    assert messages[-1]["role"] == "tool" and "<<value>>" in messages[-1]["content"], "The tool's result should be added to messages."
    return {"role": "assistant", "content": "done"}
_g["chat"] = _fake
try:
    assert run_agent("test") == "done", "Return the model's words when it stops asking for tools."
finally:
    _g["chat"] = _real """,
              "Set up the messages first. Inside the loop: ask the model, return if it's finished, otherwise save its request and run each tool.",
              agent="run_agent", defines=["run_agent"], lesson="The agent loop"),
        code("for-real", "No more guessing",
             "Ask the same kind of question that fooled your agent in week 1.",
             "Run your agent on the question below and save the reply in `answer`. Then try one of your own.",
             'question = "<<question>>"\nanswer = \nprint(answer)\n',
             """assert "run_agent(" in __code__, "Use run_agent(question)."
assert isinstance(answer, str) and answer.strip(), "answer should hold what run_agent brings back." """,
             "answer = run_agent(question)",
             'question = "<<question>>"\nanswer = run_agent(question)\nprint(answer)\n', lesson="Use it"),
        code("break-it", "Ask for something it doesn't have",
             "A good agent admits what it doesn't know. Does yours?",
             "Ask about something that isn't in `DATA`, and save the reply in `honest`.",
             'honest = \nprint(honest)\n',
             """assert "run_agent(" in __code__, "Use run_agent(...) with a question about something that isn't in DATA."
assert isinstance(honest, str) and honest.strip(), "honest should hold your agent's reply." """,
             'honest = run_agent("<<missing_question>>")',
             'honest = run_agent("<<missing_question>>")\nprint(honest)\n', lesson="Break it"),
        explain("why", "What changed since week 1?",
                "Same model. Very different behaviour.",
                "Why does your agent guess less now? Say what the model does, and what your code does.", lesson="Break it"),
        code("second-tool", "Give it a choice",
             """With two tools, the model has to choose. That's where good descriptions earn their keep.""",
             "Write `list_all()` that returns every key in `DATA` as one line of text, separated by commas.",
             'def list_all():\n    pass\n\nprint(list_all())\n',
             """_l = list_all()
assert isinstance(_l, str), "Return text, not a list. Try joining the names with a comma."
assert all(k in _l for k in DATA), "Every item in DATA should be in the text." """,
             '    return ", ".join(DATA)',
             'def list_all():\n    return ", ".join(DATA)\n\nprint(list_all())\n',
             stretch=True, lesson="Go deeper"),
    ],
}
