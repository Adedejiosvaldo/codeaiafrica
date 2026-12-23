from .steps import code, explain, gaps, predict

WEEK8 = {
    "week": 8,
    "title": "When your agent is wrong",
    "ability": "Has a test score, in English and in Pidgin",
    "intro": "\"It works when I try it\" isn't good enough. Today you'll write tests for your agent, score it in English and in Pidgin, "
             "and use the score to make it better. Professionals call these **evals**. There's little new code, so use the time to catch up too.",
    "share": "I tested <<agent_name>> in English and in Pidgin. The scores were: ",
    "steps": [
        predict("one-try", "Is one good answer enough?",
                "You ask your agent one question and it gets it right.",
                "What do you know now?",
                ["It works", "It worked once, on that question", "It will always get that question right"], 1,
                "The same question can even get a different answer tomorrow. You need many questions, and a score you can compare.", lesson="Write tests"),
        gaps("test-cases", "Write your tests",
             """A test is a question, plus something a correct answer **must contain**. The first four are done: two questions, each in English and in Pidgin.""",
             "Look up the answers to the first question in the <<doc_name>>, and fill the gaps with the word or number that must appear.",
             'TESTS = [\n    {"lang": "English", "question": "<<t1>>", "must": "____"},\n    {"lang": "Pidgin", "question": "<<t1_pidgin>>", "must": "____"},\n    {"lang": "English", "question": "<<t2>>", "must": "<<t2_key>>"},\n    {"lang": "Pidgin", "question": "<<t2_pidgin>>", "must": "<<t2_key>>"},\n]\nprint(DOC)\n',
             ["<<t1_key>>", "<<t1_key>>"],
             """assert TESTS[0]["must"].replace(",", "").strip().lower() == "<<t1_key>>".lower(), "Read the document again. What must a right answer to the first question contain? Type only that."
assert TESTS[1]["must"] == TESTS[0]["must"], "Both languages ask the same thing, so they need the same answer." """,
             "Run it to read the document. Both gaps have the same answer: just the number.",
             agent="tests", defines=["TESTS"], lesson="Write tests"),
        gaps("passes", "Mark one answer",
             """`in` checks whether one text is inside another. Making both lowercase, and removing commas, stops "1,500" and "1500" from looking different.""",
             "Fill the gaps in `passes`.",
             'def passes(answer, must):\n    answer = (answer or "").lower().replace(",", "")\n    return must.____() ____ answer\n\nprint(passes("It costs 1,500 naira", "1500"))\nprint(passes("I am not sure", "1500"))\n',
             ["lower", "in"],
             """assert passes("It costs 1,500 naira", "1500") is True, "1,500 and 1500 are the same answer."
assert passes("In the CHLOROPLASTS", "Chloroplast") is True, "Capital letters shouldn't matter."
assert passes("I am not sure", "1500") is False and passes(None, "x") is False, "A wrong or empty answer should fail." """,
             "The first gap makes text lowercase. The second asks: is this inside that?",
             agent="passes", defines=["passes"], lesson="Write tests"),
        gaps("score", "Score every test",
             """This runs your agent on every test and counts the passes for each language.

`scores.setdefault(lang, [])` means: if this language isn't here yet, start it with an empty list.""",
             "Fill the gaps in `score_agent`.",
             'def score_agent(agent, tests):\n    scores = {}\n    for t in ____:\n        ok = passes(____(t["question"]), t["must"])\n        scores.setdefault(t["lang"], []).append(ok)\n        print("PASS" if ok else "FAIL", t["lang"], "-", t["question"])\n    return {lang: f"{sum(r)}/{len(r)}" for lang, r in scores.items()}\n',
             ["tests", "agent"],
             """import contextlib as _c, io as _io
_t = [{"lang": "English", "question": "a", "must": "yes"}, {"lang": "Pidgin", "question": "b", "must": "yes"}]
with _c.redirect_stdout(_io.StringIO()):
    _s = score_agent(lambda q: "yes" if q == "a" else "no", _t)
assert _s == {"English": "1/1", "Pidgin": "0/1"}, f"Expected English 1/1 and Pidgin 0/1, but got {_s}." """,
             "Loop over the tests you were given. Call the agent you were given.",
             agent="score_agent", defines=["score_agent"], lesson="Score it"),
        code("baseline", "Your first real score",
             "Before you change anything, write down where you started. That's your **baseline**. This uses several AI calls, so run it once and read it well.",
             "Score `run_agent` on `TESTS`, and save the result in `before`.",
             'before = \nprint(before)\n',
             """assert isinstance(before, dict) and set(before) == {"English", "Pidgin"}, "before should hold score_agent(run_agent, TESTS)." """,
             "before = score_agent(run_agent, TESTS)", 'before = score_agent(run_agent, TESTS)\nprint(before)\n', lesson="Score it"),
        predict("read-failures", "What the failures tell you",
                "Your agent passes in English but fails the same question in Pidgin. The log shows it searched for the right thing and found the right piece.",
                "What's the most likely problem?",
                ["The document is wrong", "The search is broken", "The model found the facts but answered badly, so work on the instructions"], 2,
                "If the right piece was found, the search did its job. Look at how the model was told to answer.", lesson="Make it better"),
        gaps("improve", "Change one thing",
             """Change **one** thing at a time, or you won't know what helped. Start with the instructions.

`BASE_PERSONA` is the personality you wrote in week 1. This adds to it.""",
             "Write one clear instruction that would help your agent with questions in Pidgin and other languages.",
             'EXTRA = " ____"\nPERSONA = BASE_PERSONA + EXTRA\nprint(PERSONA)\n',
             ["If a question is in Pidgin or another language, work out what it means in English before you use a tool, then reply in the same language and include exact numbers."],
             """assert len(EXTRA.strip()) >= 25 and "____" not in EXTRA, "Write a full instruction, not just a word or two." """,
             "For example: tell it to work out the meaning in English before using a tool, then reply in the language it was asked in.",
             agent="improve", defines=["PERSONA"], lesson="Make it better"),
        code("again", "Did it help?",
             "Same tests, new instructions. If the score didn't move, that's a real result too. Go back, change your instruction and try again.",
             "Score your agent again, save it in `after`, and compare it with `before`.",
             'after = \nprint("before:", before)\nprint("after: ", after)\n',
             """assert isinstance(after, dict) and set(after) == {"English", "Pidgin"}, "after should hold score_agent(run_agent, TESTS)." """,
             "after = score_agent(run_agent, TESTS)", 'after = score_agent(run_agent, TESTS)\nprint("before:", before)\nprint("after: ", after)\n', lesson="Make it better"),
        explain("why", "Who does it work for?",
                "A tool that only works well in one language works well for only some people.",
                "What was the difference between your two scores? If this were a real product, would you launch it today? Why?", lesson="Make it better"),
        code("own-tests", "Write a test that fails",
             "The most useful test is one your agent can't pass yet. Swap agents with someone in your group and find one.",
             "Add at least 2 of your own tests to `MY_TESTS`, in the same shape as `TESTS`, then score them.",
             'MY_TESTS = [\n\n]\nprint(score_agent(run_agent, MY_TESTS))\n',
             """assert isinstance(MY_TESTS, list) and len(MY_TESTS) >= 2, "Add at least 2 tests."
assert all({"lang", "question", "must"} <= set(t) for t in MY_TESTS), "Each test needs lang, question and must." """,
             '    {"lang": "English", "question": "...", "must": "..."},',
             'MY_TESTS = [\n    {"lang": "English", "question": "<<doc_question>>", "must": "<<doc_key>>"},\n    {"lang": "English", "question": "<<question>>", "must": "<<value>>"},\n]\nprint(score_agent(run_agent, MY_TESTS))\n',
             stretch=True, lesson="Go deeper"),
    ],
}
