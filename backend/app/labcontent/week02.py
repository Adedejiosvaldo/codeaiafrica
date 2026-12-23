from .steps import code, explain, gaps, order, predict

WEEK2 = {
    "week": 2,
    "title": "Tokens and memory",
    "ability": "Remembers the conversation",
    "intro": "Last week your agent forgot everything after each reply. Today you'll give it a memory, find out what that memory costs, "
             "and stop it from getting too full.",
    "share": "I taught <<agent_name>> to remember. I tested its memory by telling it: ",
    "steps": [
        code("forgets", "Watch it forget",
             """Each call to the model starts from nothing. It doesn't remember the last message unless you send that message again.

Run this and read the second reply.""",
             "Change the message so it tells your agent your real favourite food. Then run it and see if the second reply knows.",
             'print(reply("My favourite food is FOOD. Please remember it."))\nprint(reply("What is my favourite food?"))\n',
             """assert "FOOD" not in __code__, "Change FOOD to something you like to eat."
assert __code__.count("reply(") >= 2, "Keep both lines, so you can see it forget." """,
             "Replace the word FOOD, and keep the quotes.",
             'print(reply("My favourite food is moi moi. Please remember it."))\nprint(reply("What is my favourite food?"))\n', lesson="The problem"),
        predict("lists", "A list keeps things in order",
                """A **list** holds many values, in order, inside square brackets. `.append(...)` adds one to the end, and `len(...)` counts them.""",
                "What will this show?", ["2", "3", "yam", "['rice', 'beans', 'yam']"], 1,
                "The list starts with 2 foods, then `.append` adds a third. `len` counts them, so it shows 3.",
                snippet='foods = ["rice", "beans"]\nfoods.append("yam")\nprint(len(foods))', lesson="Building memory"),
        gaps("messages", "A conversation is a list",
             """A chat is just a list of messages. Each message is a **dictionary**: labels with values, inside curly brackets.

```python
{"role": "user", "content": "Good morning"}
```

There are three roles: `system` (the hidden instructions), `user` (the person) and `assistant` (the model).""",
             "Fill the gaps to start a conversation: first your agent's personality, then a message from the person.",
             'messages = [\n    {"role": "____", "content": PERSONA},\n    {"role": "____", "content": "Hello!"},\n]\nprint(len(messages), "messages")\n',
             ["system", "user"],
             """assert isinstance(messages, list) and len(messages) == 2, "messages should be a list with 2 messages."
assert messages[0]["role"] == "system", "The first message holds the hidden instructions. Its role is system."
assert messages[1]["role"] == "user", "The second message comes from the person. Its role is user." """,
             "One gap is for the hidden instructions, the other is for the person talking.", lesson="Building memory"),
        gaps("chat-turn", "One turn of conversation",
             """To remember, do three things every time someone speaks:

- add their message to the list
- send the **whole list** to the model with `chat(messages)`
- add the model's reply to the list too""",
             "Fill the gaps in `chat_turn`.",
             'def chat_turn(messages, text):\n    messages.____({"role": "user", "content": text})\n    message = chat(messages)\n    messages.append({"role": "assistant", "content": message["____"]})\n    return message["content"]\n',
             ["append", "content"],
             """_m = [{"role": "system", "content": "You are helpful."}]
_out = chat_turn(_m, "Hello there")
assert isinstance(_out, str) and _out, "chat_turn should return the reply's text."
assert [m["role"] for m in _m] == ["system", "user", "assistant"], "After one turn the list should hold: system, user, assistant."
assert _m[2]["content"] == _out, "Save the reply's content in the list." """,
             "The first gap adds to the end of a list. The second gap is the label that holds a message's text.",
             agent="chat_turn", defines=["chat_turn"], lesson="Building memory"),
        code("remember", "Now it remembers",
             "Same test as before, but this time both messages go through the same list.",
             "Tell your agent something about you, then ask about it. Use `chat_turn(memory, ...)` both times.",
             'memory = [{"role": "system", "content": PERSONA}]\nprint(chat_turn(memory, "My favourite food is moi moi."))\n# Ask what your favourite food is\n',
             """assert len(memory) >= 5, "Call chat_turn(memory, ...) a second time to ask your question."
assert "?" in memory[3]["content"] or len(memory[3]["content"]) > 5, "Ask your agent a question about what you told it." """,
             'print(chat_turn(memory, "What is my favourite food?"))',
             'memory = [{"role": "system", "content": PERSONA}]\nprint(chat_turn(memory, "My favourite food is moi moi."))\nprint(chat_turn(memory, "What is my favourite food?"))\n', lesson="Building memory"),
        predict("tokens", "Memory costs tokens",
                """Models read text in small pieces called **tokens**. You pay for every token you send, and a model can only read so many at once. That limit is its **context window**.

Type into the tool below. Try the same sentence in English and in another language you know.""",
                "Your chat now has 50 messages. What happens each time you send one more?",
                ["Only the new message is sent", "All the messages are sent again, so each turn costs more", "The model has already learned them, so it's free"], 1,
                "The model itself remembers nothing. Your code sends the whole list every time, so long chats get slower and cost more.",
                viz="tokenizer", lesson="What memory costs"),
        gaps("count", "Count the cost",
             """For English, one token is roughly 4 characters. That's a rough guess, and it's often too low for other languages, but it's good enough to plan with.

A `for` loop does the same thing for each item in a list:

```python
total = 0
for price in [200, 350]:
    total = total + price
```""",
             "Fill the gaps to add up the rough size of every message.",
             'def size(messages):\n    total = 0\n    for m in ____:\n        total = total + len(m["content"] or "") // 4 + 1\n    return ____\n\nprint(size(memory), "tokens, roughly")\n',
             ["messages", "total"],
             """assert size([]) == 0, "With no messages, the size should be 0. Return total."
assert size([{"role": "user", "content": "abcd" * 10}]) == 11, "Add up the size of every message, then return total after the loop ends."
assert size([{"role": "user", "content": "abcd"}] * 3) == 6, "The return line should be outside the loop, so every message is counted." """,
             "Loop over the list you were given, then hand back the running total.",
             agent="size", defines=["size"], lesson="What memory costs"),
        order("trim", "Forget the oldest first",
              """When the list gets too big, drop the oldest messages. But never drop message 0: that's your agent's personality.

`while` repeats for as long as something is true, and `list.pop(1)` removes the item in position 1. Python counts from 0, so position 1 is the **second** item.""",
              "Tap the lines in order to build `trim`.",
              ["def trim(messages, limit=1500):", "    while size(messages) > limit and len(messages) > 2:", "        messages.pop(1)", "    return messages"],
              """_m = [{"role": "system", "content": "s"}] + [{"role": "user", "content": "x" * 400} for _ in range(10)]
trim(_m, 300)
assert size(_m) <= 300 and _m[0]["role"] == "system", "trim should remove old messages and keep the first one." """,
              "First the name, then the condition, then what to repeat, and last what to hand back.",
              agent="trim", defines=["trim"], lesson="What memory costs"),
        code("talk", "Put it together",
             """Your agent now needs one function that trims its memory, then takes a turn. You already have both pieces.""",
             "Finish `talk` so it calls `trim(messages)` first, then returns `chat_turn(messages, text)`.",
             'def talk(messages, text):\n    # trim the memory\n\n    # take one turn, and return the reply\n\n\nchatting = [{"role": "system", "content": PERSONA}]\nprint(talk(chatting, "<<greeting>>"))\nprint(talk(chatting, "<<follow_up>>"))\n',
             """_m = [{"role": "system", "content": "You are helpful."}] + [{"role": "user", "content": "x" * 4000} for _ in range(6)]
_out = talk(_m, "hello")
assert isinstance(_out, str) and _out, "talk should return the reply. Did you forget return?"
assert len(_m) < 8, "Call trim(messages) before chat_turn, so old messages are dropped." """,
             "    trim(messages)\n    return chat_turn(messages, text)",
             'def talk(messages, text):\n    trim(messages)\n    return chat_turn(messages, text)\n\n\nchatting = [{"role": "system", "content": PERSONA}]\nprint(talk(chatting, "<<greeting>>"))\nprint(talk(chatting, "<<follow_up>>"))\n',
             agent="talk", defines=["talk"], lesson="What memory costs"),
        explain("why", "What did it lose?",
                "Trimming keeps your agent fast and cheap, but something is always lost.",
                "Think of a real chat with your agent. What important thing could it forget when old messages are dropped, and what would go wrong?", lesson="Break it"),
        code("summarise", "Summarise instead of forgetting",
             """A smarter memory asks the model to shorten the old messages, and keeps the summary.""",
             "Finish `summarise` so it returns a short summary of the messages, using `ask(...)`.",
             'def summarise(messages):\n    text = "\\n".join(m["role"] + ": " + (m["content"] or "") for m in messages[1:])\n    # ask the model to summarise text in 2 sentences, keeping names and numbers\n\n\nprint(summarise(chatting))\n',
             """_s = summarise([{"role": "system", "content": "s"}, {"role": "user", "content": "I am Bola and I want 3 bags."}])
assert isinstance(_s, str) and _s.strip(), "Return the text that ask(...) gives you." """,
             '    return ask("Summarise this chat in 2 sentences. Keep names and numbers.\\n" + text, temperature=0)',
             'def summarise(messages):\n    text = "\\n".join(m["role"] + ": " + (m["content"] or "") for m in messages[1:])\n    return ask("Summarise this chat in 2 sentences. Keep names and numbers.\\n" + text, temperature=0)\n\n\nprint(summarise(chatting))\n',
             stretch=True, lesson="Go deeper"),
    ],
}
