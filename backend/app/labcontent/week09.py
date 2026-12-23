from .steps import code, explain, gaps, order, predict

WEEK9 = {
    "week": 9,
    "title": "Your own key, your capstone",
    "ability": "Runs on your own key, outside this course",
    "intro": "Until now, Akada Labs has paid for your AI calls and kept the key. This week your agent gets ready to leave home. "
             "You'll learn where a key lives, and make your agent handle a busy service. You can paste code from now on.",
    "share": "<<agent_name>> is ready to leave the course and run on its own. I'm going to build: ",
    "steps": [
        predict("where", "Where does a key live?",
                """An **API key** is like a password that spends money. Anyone who has it can use your account.""",
                "Where should you put it?",
                ["In the code, so it's easy to find", "In a secret setting, outside the code", "In the WhatsApp group, so you don't lose it"], 1,
                "Code gets shared, copied and uploaded. A secret (also called an environment variable) stays on the machine that runs your agent.", lesson="Keep a key safe"),
        gaps("read-key", "Read it from a safe place",
             """`os.environ` holds the secrets set on a machine. Your code asks for the key by name, so the key itself never appears in the code.

**Don't put a real key in this lab.** We've set a pretend one.""",
             "Fill the gap to read the secret called `AI_API_KEY`.",
             'import os\n\ndef get_key():\n    key = os.environ.get("____")\n    if not key:\n        raise RuntimeError("Add a secret called AI_API_KEY first.")\n    return key\n\nprint("The key ends with", get_key()[-4:])\n',
             ["AI_API_KEY"],
             """assert get_key() == "pretend-key-1234", "Ask for the secret by its exact name: AI_API_KEY."
_old = os.environ.pop("AI_API_KEY")
try:
    get_key()
    raise AssertionError("When the secret is missing, get_key should stop with a clear message.")
except RuntimeError:
    pass
finally:
    os.environ["AI_API_KEY"] = _old """,
             "The secret's name is in the task.", agent="get_key", defines=["get_key"], lesson="Keep a key safe"),
        predict("leak", "What if it leaks?",
                "You notice your key in a screenshot you posted an hour ago.",
                "What do you do first?",
                ["Delete the post and hope nobody saw it", "Delete the key on the provider's website and make a new one", "Change your email password"], 1,
                "Deleting the post doesn't help if someone already copied it. Deleting the key makes every copy useless. Do that first, then clean up.", lesson="Keep a key safe"),
        gaps("request", "What a call really looks like",
             """`chat(...)` hid this from you. Every call is a web request with three parts: an address, **headers** (including your key) and the messages.

This works with many providers. Only the address, key and model change.""",
             "Fill the gaps: the key goes in the headers, and the conversation goes in the body.",
             'def build_request(messages, tools=None):\n    body = {"model": os.environ.get("AI_MODEL", "your-model"), "messages": ____}\n    if tools:\n        body["tools"] = tools\n    return {\n        "url": os.environ.get("AI_BASE_URL", "https://api.example.com/v1") + "/chat/completions",\n        "headers": {"Authorization": "Bearer " + ____, "Content-Type": "application/json"},\n        "body": body,\n    }\n\nrequest = build_request([{"role": "user", "content": "Hi"}])\nprint(request["url"])\nprint(request["body"])\n',
             ["messages", "get_key()"],
             """_r = build_request([{"role": "user", "content": "x"}], tools=[1])
assert _r["body"]["messages"] == [{"role": "user", "content": "x"}], "Send the messages you were given."
assert _r["headers"]["Authorization"] == "Bearer pretend-key-1234", "Put your key after Bearer. Call get_key()."
assert _r["body"]["tools"] == [1], "Keep the part that adds tools." """,
             "The first gap is the list you were given. The second calls your function from step 2, with brackets.",
             agent="build_request", defines=["build_request"], lesson="Behind the scenes"),
        order("retry", "Be patient when it's busy",
              """Free services limit how often you can call them. When they say "too busy", wait a little and try again, but not forever.

`send` is a function passed in, and `wait` is how long to pause.""",
              "Tap the lines in order to build `try_again`.",
              ["import time", "def try_again(send, tries=3, wait=1):", "    for attempt in range(tries):", "        try:", "            return send()",
               "        except AIError:", "            time.sleep(wait * (attempt + 1))", "    return \"Sorry, I'm very busy right now. Please try again in a minute.\""],
              """_n = []
def _send():
    _n.append(1)
    if len(_n) < 3:
        raise AIError("busy")
    return "ok"
assert try_again(_send, wait=0) == "ok" and len(_n) == 3, "Keep trying until it works, up to the number of tries."
def _never():
    raise AIError("busy")
assert "busy" in try_again(_never, tries=2, wait=0), "After the last try, return a polite message instead of crashing." """,
              "Import, name, then loop. Inside the loop, try to send. If that fails, wait. The apology comes last, outside the loop.",
              agent="try_again", defines=["try_again"], lesson="Behind the scenes"),
        code("one-page", "Describe your capstone",
             """Time to decide what your agent becomes. You can keep improving the one you have, or point it at a new problem.

Small and finished beats big and broken. If you can't explain it in one sentence, make it smaller.""",
             "Fill in the plan. `must_do` should have exactly 3 things your agent must do on demo day.",
             'plan = {\n    "who": "",\n    "problem": "",\n    "must_do": [\n\n    ],\n}\nprint(plan)\n',
             """assert len(plan["who"].strip()) >= 3, "Who is it for? Fill in who."
assert len(plan["problem"].strip()) >= 15, "Describe the problem in a sentence."
assert len(plan["must_do"]) == 3 and all(len(str(x).strip()) >= 5 for x in plan["must_do"]), "List exactly 3 things it must do. Put a comma after each." """,
             '"must_do": ["answer price questions", "take an order with approval", "say so when it does not know"]',
             'plan = {\n    "who": "small shop owners",\n    "problem": "They lose sales because they reply to messages late.",\n    "must_do": [\n        "answer price questions",\n        "take an order, with approval",\n        "say so when it does not know",\n    ],\n}\nprint(plan)\n', lesson="Your capstone"),
        explain("why", "What could go wrong?",
                "Next week you start building for real people.",
                "What's the worst thing your agent could do to someone using it, and what will you put in your code to stop it?", lesson="Your capstone"),
        code("fallback", "Have a plan B",
             "Even big providers go down. Serious agents have a second one ready.",
             "Write `first_that_works(senders)`: try each function in the list, and return the first reply that doesn't raise `AIError`.",
             'def first_that_works(senders):\n    pass\n',
             """def _bad():
    raise AIError("down")
assert first_that_works([_bad, lambda: "ok"]) == "ok", "If the first one fails, try the next."
assert first_that_works([lambda: "one", lambda: "two"]) == "one", "Stop at the first one that works." """,
             "for send in senders:\n    try:\n        return send()\n    except AIError:\n        continue",
             'def first_that_works(senders):\n    for send in senders:\n        try:\n            return send()\n        except AIError:\n            continue\n    return "Everything is busy. Please try later."\n',
             stretch=True, lesson="Go deeper"),
    ],
}
