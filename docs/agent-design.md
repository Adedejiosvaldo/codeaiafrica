# The agent learners build

Every learner builds one agent, a piece a week, from week 1 to week 9. This page shows the agent's code at the end of
each week, so anyone changing a lab can see what later weeks rely on.

This file is written by `python backend/scripts/agent_doc.py` from the labs' worked answers. Don't edit it by hand: change
the lab, then run the script. A test fails if the two disagree.

## How it fits together

- **One agent, three jobs.** Learners choose a theme at the start of week 1: Shop assistant (Answers customers and takes orders for a small online shop); Study helper (Answers questions from lecture notes and helps plan revision); Money tracker (Makes sense of bank alerts and watches a monthly budget). The code is the same; the name, the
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

The examples below use the Shop assistant theme. A week shows only what it adds or replaces.

### Week 1: What an LLM actually does

**New ability:** Talks, with its own name and personality.

`identity`

```python
NAME = "Tola"

PERSONA = f"You are {NAME}, the assistant for a small Lagos shop that sells bags, sandals and scarves. Your style is warm and helpful. Answer in 2 sentences or fewer."
```

`reply`

```python
def reply(message):
    answer = ask(message, system=PERSONA)
    return answer
```

### Week 2: Tokens and memory

**New ability:** Remembers the conversation.

`chat_turn`

```python
def chat_turn(messages, text):
    messages.append({"role": "user", "content": text})
    message = chat(messages)
    messages.append({"role": "assistant", "content": message["content"]})
    return message["content"]
```

`size`

```python
def size(messages):
    total = 0
    for m in messages:
        total = total + len(m["content"] or "") // 4 + 1
    return total
```

`trim`

```python
def trim(messages, limit=1500):
    while size(messages) > limit and len(messages) > 2:
        messages.pop(1)
    return messages
```

`talk`

```python
def talk(messages, text):
    trim(messages)
    return chat_turn(messages, text)

chatting = [{"role": "system", "content": PERSONA}]
```

### Week 3: Prompts that return data

**New ability:** Turns messy text into clean data.

`instructions`

```python
INSTRUCTIONS = """Read the message and reply with JSON only, no other words.
Use exactly these keys:
- item: the product, singular
- quantity: a whole number
- place: where to deliver
If something is missing, use null."""
```

`parse_json`

```python
import json

def parse_json(text):
    start = text.index("{")
    end = text.rindex("}") + 1
    return json.loads(text[start:end])
```

`extract`

```python
def extract(message):
    raw = ask(message, system=INSTRUCTIONS, temperature=0)
    try:
        return parse_json(raw)
    except ValueError:
        return None
```

### Week 4: Tools

**New ability:** Looks up real information instead of guessing.

`look_up`

```python
def look_up(item):
    found = DATA.get(item.lower().strip(), "Not found. Say you don't have it.")
    return str(found)
```

`tools`

```python
TOOLS = [{
    "type": "function",
    "function": {
        "name": "look_up",
        "description": "Get the price and how many are left for one product. Always use this instead of guessing.",
        "parameters": {
            "type": "object",
            "properties": {"item": {"type": "string", "description": "The product, for example ankara tote bag"}},
            "required": ["item"],
        },
    },
}]

FUNCTIONS = {"look_up": look_up}
```

`run_tool`

```python
def run_tool(call):
    name = call["function"]["name"]
    inputs = json.loads(call["function"]["arguments"] or "{}")
    if name not in FUNCTIONS:
        return "There is no tool called " + name
    return FUNCTIONS[name](**inputs)
```

`run_agent`

```python
def run_agent(question):
    messages = [{"role": "system", "content": PERSONA + " Use your tools for facts. Never guess."}]
    messages.append({"role": "user", "content": question})
    for step in range(6):
        message = chat(messages, tools=TOOLS)
        if not message.get("tool_calls"):
            return message["content"]
        messages.append(message)
        for call in message["tool_calls"]:
            messages.append({"role": "tool", "tool_call_id": call["id"], "content": run_tool(call)})
    return "Stopped: too many steps."
```

### Week 5: Loops, memory and limits

**New ability:** Takes action safely: asks first, keeps a log and knows when to stop.

`run_agent` (replaces the earlier one)

```python
def always_no(name, inputs):
    return False

def run_agent(question, messages=None, max_steps=6, log=None, approve=always_no):
    if messages is None:
        messages = [{"role": "system", "content": PERSONA + " Use your tools for facts. Never guess."}]
    messages.append({"role": "user", "content": question})
    for step in range(max_steps):
        message = chat(messages, tools=TOOLS)
        messages.append(message)
        if not message.get("tool_calls"):
            return message["content"]
        for call in message["tool_calls"]:
            result = safe_run(call, approve)
            if log is not None:
                log.append(f"step {step + 1}: {call['function']['name']} {call['function']['arguments']} -> {result}")
            messages.append({"role": "tool", "tool_call_id": call["id"], "content": result})
    return "Stopped: too many steps."
```

`action`

```python
ORDERS = []

def place_order(item, quantity):
    ORDERS.append({"item": item, "quantity": quantity})
    return f"Done: {item}, {quantity}"
```

`action_tools`

```python
TOOLS = [t for t in TOOLS if t["function"]["name"] != "place_order"] + [{
    "type": "function",
    "function": {
        "name": "place_order",
        "description": "Place an order for a customer. Only use this when the customer clearly asks for it.",
        "parameters": {
            "type": "object",
            "properties": {"item": {"type": "string"}, "quantity": {"type": "integer"}},
            "required": ["item", "quantity"],
        },
    },
}]

FUNCTIONS = {**FUNCTIONS, "place_order": place_order}

NEEDS_APPROVAL = ["place_order"]
```

`safe_run`

```python
def safe_run(call, approve):
    name = call["function"]["name"]
    if name in NEEDS_APPROVAL:
        if not approve(name, call["function"]["arguments"]):
            return "Not allowed. The owner said no. Tell the customer, and don't try again."
    return run_tool(call)
```

### Week 6: Meaning as numbers

**New ability:** Finds answers by meaning, not exact words.

`similarity`

```python
import math

def similarity(a, b):
    total = sum(x * y for x, y in zip(a, b))
    lengths = math.sqrt(sum(x * x for x in a)) * math.sqrt(sum(y * y for y in b))
    return total / lengths if lengths else 0
```

`find_answer`

```python
FAQ_NUMBERS = []

def find_answer(question):
    if not FAQ_NUMBERS:
        FAQ_NUMBERS.extend(embed([q for q, a in FAQ]))
    numbers = embed(question)
    scores = [similarity(numbers, n) for n in FAQ_NUMBERS]
    best = max(range(len(FAQ)), key=lambda i: scores[i])
    return FAQ[best][1]
```

`faq_tools`

```python
TOOLS = [t for t in TOOLS if t["function"]["name"] != "find_answer"] + [{
    "type": "function",
    "function": {
        "name": "find_answer",
        "description": "Search common questions and answers by meaning. Use for general questions.",
        "parameters": {
            "type": "object",
            "properties": {"question": {"type": "string"}},
            "required": ["question"],
        },
    },
}]

FUNCTIONS = {**FUNCTIONS, "find_answer": find_answer}
```

### Week 7: Ask your documents

**New ability:** Answers from a document and says where it found the answer.

`split_doc`

```python
def split_doc(text):
    parts = text.split("\n\n")
    return [p.strip() for p in parts if p.strip()]
```

`retrieve`

```python
PIECES = []

PIECE_NUMBERS = []

def retrieve(question, k=2):
    if not PIECES:
        PIECES.extend(split_doc(DOC))
        PIECE_NUMBERS.extend(embed(PIECES))
    numbers = embed(question)
    scores = [similarity(numbers, n) for n in PIECE_NUMBERS]
    ranked = sorted(range(len(PIECES)), key=lambda i: scores[i], reverse=True)
    return [(i, PIECES[i]) for i in ranked[:k]]
```

`search_doc`

```python
def search_doc(question):
    found = retrieve(question)
    labelled = [f"[{number}] {piece}" for number, piece in found]
    return "\n\n".join(labelled)
```

`doc_tools`

```python
TOOLS = [t for t in TOOLS if t["function"]["name"] != "search_doc"] + [{
    "type": "function",
    "function": {
        "name": "search_doc",
        "description": "Search the shop policy. Answer only from what it returns, and show the number of the piece you used, like [2]. If the answer isn't there, say so.",
        "parameters": {
            "type": "object",
            "properties": {"question": {"type": "string"}},
            "required": ["question"],
        },
    },
}]

FUNCTIONS = {**FUNCTIONS, "search_doc": search_doc}
```

### Week 8: When your agent is wrong

**New ability:** Has a test score, in English and in Pidgin.

`tests`

```python
TESTS = [
    {"lang": "English", "question": "How much does delivery inside Lagos cost?", "must": "1500"},
    {"lang": "Pidgin", "question": "Abeg how much be delivery inside Lagos?", "must": "1500"},
    {"lang": "English", "question": "How many days do I have to return an item?", "must": "7"},
    {"lang": "Pidgin", "question": "How many days I get to return wetin I buy?", "must": "7"},
]
```

`passes`

```python
def passes(answer, must):
    answer = (answer or "").lower().replace(",", "")
    return must.lower() in answer
```

`score_agent`

```python
def score_agent(agent, tests):
    scores = {}
    for t in tests:
        ok = passes(agent(t["question"]), t["must"])
        scores.setdefault(t["lang"], []).append(ok)
        print("PASS" if ok else "FAIL", t["lang"], "-", t["question"])
    return {lang: f"{sum(r)}/{len(r)}" for lang, r in scores.items()}
```

`improve`

```python
EXTRA = " If a question is in Pidgin or another language, work out what it means in English before you use a tool, then reply in the same language and include exact numbers."

PERSONA = BASE_PERSONA + EXTRA
```

### Week 9: Your own key, your capstone

**New ability:** Runs on your own key, outside this course.

`get_key`

```python
import os

def get_key():
    key = os.environ.get("AI_API_KEY")
    if not key:
        raise RuntimeError("Add a secret called AI_API_KEY first.")
    return key
```

`build_request`

```python
def build_request(messages, tools=None):
    body = {"model": os.environ.get("AI_MODEL", "your-model"), "messages": messages}
    if tools:
        body["tools"] = tools
    return {
        "url": os.environ.get("AI_BASE_URL", "https://api.example.com/v1") + "/chat/completions",
        "headers": {"Authorization": "Bearer " + get_key(), "Content-Type": "application/json"},
        "body": body,
    }
```

`try_again`

```python
import time

def try_again(send, tries=3, wait=1):
    for attempt in range(tries):
        try:
            return send()
        except AIError:
            time.sleep(wait * (attempt + 1))
    return "Sorry, I'm very busy right now. Please try again in a minute."
```

## Weeks 10 to 12

No new lab code. Learners download the agent (`GET /api/learner/<token>/agent/download`), run it on their own key,
change it into their capstone, put it online and present it. The download adds `provider.py` (their key, and the same `ask`,
`chat` and `embed` the labs use), `safety.py` (limits per person and per day), `app.py` (a web page for Hugging Face) and
`telegram_bot.py`. These live in `backend/app/starter/`.

- **Week 10, Capstone build:** Your capstone agent, tested with the questions from week 8.
- **Week 11, Ship it:** Your agent online, as a Hugging Face app or a Telegram bot.
- **Week 12, Demo day:** A 3-minute live demo to a public audience.
