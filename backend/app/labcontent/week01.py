from .steps import code, explain, gaps, order, predict

WEEK1 = {
    "week": 1,
    "title": "What an LLM actually does",
    "ability": "Talks, with its own name and personality",
    "intro": "Today you'll make an AI model talk, find out how it chooses its words, then give it a name and a personality. "
             "You don't need to have coded before. Every step is short, and every mistake is safe to make.",
    "share": "I gave my AI agent <<agent_name>> a personality today. Its first words were: ",
    "steps": [
        code("first-call", "Talk to an AI model",
             """This is Python code that sends a message to an AI model and shows its reply:

```python
print(ask("Say hello to Ada in one short sentence."))
```

- `ask(...)` sends your message and brings back the reply.
- `print(...)` shows it on the screen.
- The message sits inside **quotes**, so Python knows it's text.

Press **Run** first and see what happens. You can't break anything.""",
             "Change `YOUR NAME` to your own name. Press **Run** to see the reply, then **Check** to pass the step.",
             'print(ask("Say hello to YOUR NAME in one short sentence."))\n',
             """assert "YOUR NAME" not in __code__, "Swap YOUR NAME for your own name. Keep the quotes around the message."
assert "ask(" in __code__, "Keep ask(...) in your code. It's what talks to the model."
assert __output__.strip(), "Nothing was shown. Put print( ) around ask(...)." """,
             'print(ask("Say hello to Chidi in one short sentence."))',
             'print(ask("Say hello to Chidi in one short sentence."))\n', lesson="Say hello"),
        predict("quotes", "With quotes or without?",
                """A **variable** is a name that holds a value, so you can use it later. You make one with `=`.

Read `city = "Kano"` as: "city now holds the text Kano".""",
                "What will this show on the screen?", ["city", "Kano", '"Kano"', "Nothing"], 1,
                "There are no quotes around `city` inside `print(...)`, so Python looks up what the name holds and shows Kano. "
                "With quotes, `print(\"city\")` would show the word city.",
                snippet='city = "Kano"\nprint(city)', lesson="Say hello"),
        gaps("variables", "Keep the reply",
             """If you save the model's reply in a variable, you can use it again without paying for another call.

```python
dish = ask("Name one Nigerian soup.")
print(dish)
```""",
             "Fill the gaps so the reply is saved in `answer`, then shown.",
             'question = "In one sentence, what is a computer program?"\nanswer = ____(question)\nprint(____)\n', ["ask", "answer"],
             """assert isinstance(answer, str) and answer.strip(), "answer should hold what ask(question) brings back."
assert answer.strip() in __output__, "Show the reply with print(answer)." """,
             "The first gap is the word that talks to the model. The second gap is the variable that holds the reply.",
             lesson="Say hello"),
        predict("next-word", "How it picks each word",
                """A **large language model (LLM)** doesn't look answers up. It guesses the next small piece of text, adds it, then guesses again, until the reply is finished.

Try the tool below. Watch the bars: they show how likely each next word is. **Temperature** changes how adventurous the choice is.""",
                "Why can a model say something false with full confidence?",
                ["It is lying on purpose", "It picks likely words, and likely isn't the same as true", "Its internet connection is slow"], 1,
                "The model is good at text that sounds right. Nothing in that process checks facts. That's why, from week 4, you'll give your agent real information to use.",
                viz="next-word", lesson="How it thinks"),
        gaps("identity", "Give your agent a personality",
             """Every chat can start with hidden instructions called the **system prompt**. It tells the model who to be and how to answer.

An `f` before the opening quote lets you drop a variable into text, using curly brackets:

```python
name = "Bisi"
print(f"My name is {name}")   # My name is Bisi
```""",
             "Name your agent, then describe how it should speak. For example: `warm and funny`, or `calm and very brief`.",
             'NAME = "____"\nPERSONA = f"You are {NAME}, <<role>>. Your style is ____. Answer in 2 sentences or fewer."\nprint(PERSONA)\n',
             ["<<agent_name>>", "warm and helpful"],
             """assert isinstance(NAME, str) and NAME.strip(" _"), "Give your agent a name, inside the quotes."
assert NAME in PERSONA, "Keep {NAME} inside the f-string so your agent knows its own name."
assert "____" not in PERSONA and "is . " not in PERSONA, "Describe your agent's style in a few words." """,
             "Type a name in the first gap, and two or three describing words in the second.",
             agent="identity", defines=["NAME", "PERSONA"], lesson="Make it yours"),
        order("reply", "Build your first function",
              """A **function** is a set of instructions with a name. You write it once, then use it as often as you like.

- `def` starts it, and the line ends with a colon.
- The lines inside are pushed in by 4 spaces.
- `return` hands the result back.""",
              "Tap the lines in the right order to build `reply`. It sends a message to the model with your agent's personality.",
              ["def reply(message):", "    answer = ask(message, system=PERSONA)", "    return answer"],
              """assert callable(reply), "Start with def reply(message):" """,
              "Start with def. You need an answer before you can return it.",
              agent="reply", defines=["reply"], lesson="Make it yours"),
        code("talk", "Meet your agent",
             """Your agent is ready. To use a function, write its name and put the message in brackets:

```python
print(reply("Good morning!"))
```""",
             "Ask your agent two different questions, with one `print(reply(...))` line for each. Change its style in the last step if you don't like how it talks.",
             'print(reply("<<greeting>>"))\n# Add your second question below\n',
             """assert __code__.count("reply(") >= 2, "Add a second line that calls reply(...) with a new question."
assert len(__output__.strip()) > 1, "Show both replies with print(...)." """,
             'Copy the first line, then change the message inside the quotes.',
             'print(reply("<<greeting>>"))\nprint(reply("Tell me one surprising fact about yourself."))\n', lesson="Make it yours"),
        code("break-it", "Catch it guessing",
             """Your agent sounds sure of itself. But you haven't given it any real information yet.

Ask it something only the real records would know, and read the answer carefully.""",
             "Run this, then change it to ask a second thing your agent can't possibly know. Save that reply in `guess`.",
             'print(reply("<<question>>"))\n\nguess = \nprint(guess)\n',
             """assert isinstance(guess, str) and guess.strip(), "guess should hold a reply: guess = reply(\\"...\\")" """,
             'guess = reply("What did I eat this morning?")',
             'print(reply("<<question>>"))\n\nguess = reply("What did I eat this morning?")\nprint(guess)\n', lesson="Break it"),
        explain("why", "Why did that happen?",
                "You've just seen one of the biggest problems with AI models. You'll fix it for your own agent in week 4.",
                "In your own words: why did your agent answer (or refuse) the way it did, when it had no real information?", lesson="Break it"),
        code("temperature", "Calm or wild",
             """`temperature` goes from 0 (the safest next word, most of the time) to about 2 (lots of surprises).

```python
ask("Suggest a slogan.", system=PERSONA, temperature=0)
```""",
             "Ask for a slogan for your agent twice: once with `temperature=0` in `calm`, once with `temperature=1.3` in `wild`.",
             'prompt = "Write a one-line slogan for yourself."\ncalm = \nwild = \nprint("calm:", calm)\nprint("wild:", wild)\n',
             """import re as _re
assert isinstance(calm, str) and calm.strip() and isinstance(wild, str) and wild.strip(), "calm and wild should both come from ask(...)."
_t = [float(t) for t in _re.findall(r"temperature\\s*=\\s*([0-9.]+)", __code__)]
assert any(t == 0 for t in _t), "Use temperature=0 for calm."
assert any(t >= 1 for t in _t), "Use a temperature of 1 or more for wild." """,
             "calm = ask(prompt, system=PERSONA, temperature=0)",
             'prompt = "Write a one-line slogan for yourself."\ncalm = ask(prompt, system=PERSONA, temperature=0)\nwild = ask(prompt, system=PERSONA, temperature=1.3)\nprint("calm:", calm)\nprint("wild:", wild)\n',
             stretch=True, lesson="Go deeper"),
    ],
}
