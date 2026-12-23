from .steps import code, explain, gaps, order, predict

WEEK6 = {
    "week": 6,
    "title": "Meaning as numbers",
    "ability": "Finds answers by meaning, not exact words",
    "intro": "Your tool only works when the name matches exactly. People don't talk like that. Today you'll turn meaning into numbers, "
             "so your agent can match a question to the right answer even when the words are different.",
    "share": "I asked <<agent_name>> a question in different words and it still found the answer: ",
    "steps": [
        predict("keywords", "Why exact words fail",
                "This search looks for the exact word `refund` in an answer that uses different words.",
                "What will this show?", ["True", "False", "money back", "An error"], 1,
                "The answer is about refunds, but it never uses that word. Matching letters isn't the same as matching meaning.",
                snippet='answer = "We give your money back within 7 days."\nprint("refund" in answer)', lesson="Meaning as numbers"),
        gaps("embed", "Turn a sentence into numbers",
             """An **embedding** is a list of numbers that represents what a text means. Texts with similar meanings get similar lists.

You don't read the numbers yourself. You compare them.""",
             "Fill the gaps to embed a sentence and count its numbers.",
             'numbers = ____("I am hungry")\nprint(____(numbers), "numbers. The first three:", numbers[:3])\n', ["embed", "len"],
             """assert isinstance(numbers, list) and len(numbers) > 8, "numbers should hold what embed(...) brings back." """,
             "The first gap is the function this step is about. The second counts items in a list.", lesson="Meaning as numbers"),
        order("similarity", "How close are two meanings?",
              """**Cosine similarity** compares two lists of numbers. A score near 1 means a very similar meaning. A score near 0 means unrelated.

- multiply matching numbers and add them up
- divide by the length of each list, so long texts don't win just for being long""",
              "Tap the lines in order to build `similarity`.",
              ["import math", "def similarity(a, b):", "    total = sum(x * y for x, y in zip(a, b))",
               "    lengths = math.sqrt(sum(x * x for x in a)) * math.sqrt(sum(y * y for y in b))", "    return total / lengths if lengths else 0"],
              """for _a, _b, _w in [([1, 2], [2, 4], 1.0), ([1, 0], [0, 1], 0.0), ([3, 4, 0], [4, 3, 0], 0.96)]:
    assert abs(similarity(_a, _b) - _w) < 1e-6, "The lines aren't in the right order yet." """,
              "Import first. Work out the total, then the lengths, then divide.",
              agent="similarity", defines=["similarity"], lesson="Meaning as numbers"),
        code("compare", "Test it on real sentences",
             """`embed` also takes a list of texts and gives you one list of numbers for each. That's one call instead of three.""",
             "Work out `other`: how similar sentence 0 is to sentence 2. Then read both scores. Do they match what you'd expect?",
             'sentences = ["I am very hungry", "I really need to eat something", "The bus is late again"]\nv = embed(sentences)\nclose = similarity(v[0], v[1])\nother = \nprint("hungry / need to eat:", round(close, 2))\nprint("hungry / bus is late:", round(other, 2))\n',
             """assert isinstance(other, (int, float)), "other should be a number from similarity(...)."
assert abs(other - similarity(v[0], v[2])) < 1e-9, "Compare sentence 0 with sentence 2: v[0] and v[2]." """,
             "other = similarity(v[0], v[2])",
             'sentences = ["I am very hungry", "I really need to eat something", "The bus is late again"]\nv = embed(sentences)\nclose = similarity(v[0], v[1])\nother = similarity(v[0], v[2])\nprint("hungry / need to eat:", round(close, 2))\nprint("hungry / bus is late:", round(other, 2))\n', lesson="Meaning as numbers"),
        predict("once", "Prepare once, search many times",
                "`FAQ` is loaded for you: a list of common questions with their answers. Before searching, you need numbers for every question.",
                "When should you embed the FAQ questions?",
                ["Every time someone asks something", "Once, then keep the numbers", "Never, the model knows them"], 1,
                "The FAQ doesn't change between questions, so its numbers don't either. Embed it once, and only embed the new question each time.", lesson="Build the search"),
        gaps("find", "Search by meaning",
             """`max(..., key=...)` finds the item with the highest score.

`FAQ_NUMBERS` starts empty and gets filled the first time you search. After that, it's reused.""",
             "Fill the gaps in `find_answer`.",
             'FAQ_NUMBERS = []\n\ndef find_answer(question):\n    if not FAQ_NUMBERS:\n        FAQ_NUMBERS.extend(embed([q for q, a in FAQ]))\n    numbers = embed(____)\n    scores = [____(numbers, n) for n in FAQ_NUMBERS]\n    best = max(range(len(FAQ)), key=lambda i: scores[i])\n    return FAQ[best][____]\n\nprint(find_answer("<<faq_question>>"))\n',
             ["question", "similarity", "1"],
             """for _q, _a in FAQ:
    assert find_answer(_q) == _a, "Each FAQ question should find its own answer. In each pair, item 0 is the question and item 1 is the answer." """,
             "Embed what the person asked. Compare with the function you built. Then hand back the answer, not the question.",
             agent="find_answer", defines=["FAQ_NUMBERS", "find_answer"], lesson="Build the search"),
        code("pidgin", "Now ask it in Pidgin",
             "Here's the real test: a question with very different words from the FAQ.",
             "Run the first search. Then write the same question your own way, in any language you speak, and save the result in `mine`.",
             'print(find_answer("<<faq_pidgin>>"))\n\nmine = \nprint(mine)\n',
             """assert "find_answer(" in __code__.split("mine", 1)[1], "Use find_answer(...) with your own question."
assert isinstance(mine, str) and mine.strip(), "mine should hold the answer it found." """,
             'mine = find_answer("...")',
             'print(find_answer("<<faq_pidgin>>"))\n\nmine = find_answer("<<faq_question>>")\nprint(mine)\n', lesson="Use it"),
        gaps("tool", "Give the search to your agent",
             "You know this part. A function becomes a tool when you describe it to the model.",
             "Fill the gaps to add `find_answer` to your agent's tools.",
             'TOOLS = [t for t in TOOLS if t["function"]["name"] != "find_answer"] + [{\n    "type": "function",\n    "function": {\n        "name": "____",\n        "description": "Search common questions and answers by meaning. Use for general questions.",\n        "parameters": {\n            "type": "object",\n            "properties": {"question": {"type": "string"}},\n            "required": ["____"],\n        },\n    },\n}]\nFUNCTIONS = {**FUNCTIONS, "find_answer": find_answer}\nprint([t["function"]["name"] for t in TOOLS])\n',
             ["find_answer", "question"],
             """_f = TOOLS[-1]["function"]
assert _f["name"] == "find_answer", "The name must match your function."
assert _f["parameters"]["required"] == ["question"], "The input is called question, as in def find_answer(question):" """,
             "Look at `def find_answer(question):`. Both answers are there.",
             agent="faq_tools", defines=["TOOLS", "FUNCTIONS"], lesson="Use it"),
        code("agent", "Your agent, with better search",
             "Two kinds of question, two different tools. Your agent decides which one to use.",
             "Ask your agent the question below with a `log`, save the reply in `answer`, and look at which tool it chose.",
             'log = []\nquestion = "<<faq_question>>"\nanswer = \nprint(answer)\nprint(log)\n',
             """assert isinstance(answer, str) and answer.strip(), "answer should hold what run_agent brings back."
assert "log=log" in __code__.replace(" ", ""), "Pass log=log so you can see what it did." """,
             "answer = run_agent(question, log=log)",
             'log = []\nquestion = "<<faq_question>>"\nanswer = run_agent(question, log=log)\nprint(answer)\nprint(log)\n', lesson="Use it"),
        explain("why", "When would this go wrong?",
                "`find_answer` always returns the closest answer, even when nothing is really close.",
                "What happens if someone asks about something the FAQ doesn't cover? What would you change?", lesson="Break it"),
        code("threshold", "Admit when nothing fits",
             "The best match can still be a bad match. A **threshold** is the lowest score you'll accept.",
             "Write `is_close(score, limit=0.5)` that returns `True` when the score is at or above the limit.",
             'def is_close(score, limit=0.5):\n    pass\n',
             """assert is_close(0.8) is True and is_close(0.5) is True, "Scores at or above the limit are close enough."
assert is_close(0.2) is False, "Scores below the limit aren't close enough."
assert is_close(0.2, limit=0.1) is True, "Use the limit input, not a fixed number." """,
             "    return score >= limit",
             'def is_close(score, limit=0.5):\n    return score >= limit\n', stretch=True, lesson="Go deeper"),
    ],
}
