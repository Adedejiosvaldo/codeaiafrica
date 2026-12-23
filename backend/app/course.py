"""The 12-week agent course and the pre/post quiz, from docs/syllabus-v2.md.

kind: "lab"  = finished by passing every step of the week's browser lab (labs.LABS); no manual submission
      "link" = a URL the learner submits (capstone, deployed agent, demo)
      "code" = a completion code from a notebook (supported by the API; no week uses it in this syllabus)
"""

WEEKS = [
    {"week": 1, "title": "What an LLM actually does", "kind": "lab", "where": "Browser lab",
     "summary": "Your first conversation with a model, then a name and a personality for your agent."},
    {"week": 2, "title": "Tokens and memory", "kind": "lab", "where": "Browser lab",
     "summary": "A chat that remembers what you said, and a counter for what it costs."},
    {"week": 3, "title": "Prompts that return data", "kind": "lab", "where": "Browser lab",
     "summary": "Your agent reads messy messages and turns them into a clean table."},
    {"week": 4, "title": "Tools", "kind": "lab", "where": "Browser lab",
     "summary": "Your agent looks things up with a tool you wrote, instead of guessing."},
    {"week": 5, "title": "Loops, memory and limits", "kind": "lab", "where": "Browser lab",
     "summary": "Your agent takes action: it plans several steps, asks before anything risky, and stops when it should."},
    {"week": 6, "title": "Meaning as numbers", "kind": "lab", "where": "Browser lab",
     "summary": "A search that finds the right answer even when the words are different."},
    {"week": 7, "title": "Ask your documents", "kind": "lab", "where": "Browser lab",
     "summary": "An agent that answers from a document, and says which section it used."},
    {"week": 8, "title": "When your agent is wrong", "kind": "lab", "where": "Browser lab",
     "summary": "A test set for your own agent, in English and in Pidgin."},
    {"week": 9, "title": "Your own key, your capstone", "kind": "lab", "where": "Browser lab",
     "summary": "A free key of your own, stored safely, and the agent you'll build."},
    {"week": 10, "title": "Capstone build", "kind": "link", "where": "Your own project",
     "summary": "Your capstone agent, tested with the questions from week 8.",
     "prompt": "Link to your capstone so far (a Hugging Face Space, a repo or a shared notebook)"},
    {"week": 11, "title": "Ship it", "kind": "link", "where": "Hugging Face or Telegram",
     "summary": "Your agent online, as a Hugging Face app or a Telegram bot.",
     "prompt": "Link to your live agent (Hugging Face Space or Telegram bot)"},
    {"week": 12, "title": "Demo day", "kind": "link", "where": "Live online",
     "summary": "A 3-minute live demo to a public audience.",
     "prompt": "Link to your demo (your agent or the recording)"},
]

# What each week covers, a rough time for the week's lab work, and the phase it belongs to
DETAILS = {
    1: (90, ["See how a model picks the next word", "Make your first model call from Python",
             "Give it a personality with a system prompt", "Compare answers at different temperatures"]),
    2: (90, ["Split English, Pidgin and Yorùbá into tokens", "Count tokens and cost in Python",
             "Build a chatbot that remembers the conversation", "Trim old messages when its memory is full"]),
    3: (120, ["Write prompts that return JSON", "Pull the facts you need out of a message",
              "Handle replies that aren't valid JSON", "Turn a pile of messages into a clean table"]),
    4: (120, ["Write a Python function the model can call", "Describe tools so the model picks the right one",
              "Watch the agent loop, step by step", "Answer with real facts, not guesses"]),
    5: (120, ["Let the agent take several steps", "Ask a person before anything risky",
              "Stop runaway loops with a step limit", "Log every step the agent takes"]),
    6: (120, ["Turn sentences into embeddings", "See similar meanings land close together",
              "Search by meaning, not keywords", "Match a Pidgin question to an English answer"]),
    7: (150, ["Split a document into chunks", "Find the best chunks for a question",
              "Answer with the section it came from", "Tune chunk size and measure the difference"]),
    8: (120, ["Write test questions for your agent", "Score it in English and in Pidgin",
              "Find where it fails, and why", "Close the gap and test again"]),
    9: (120, ["Get a free key from an AI provider, step by step", "Keep it in a secret, never in your code",
              "Switch your agent to your own key", "Pick your capstone"]),
    10: (180, ["Build your capstone agent", "Run your week 8 tests against it",
               "Get feedback from a TA", "Fix what fails"]),
    11: (180, ["Put your agent online", "Store your key as a secret",
               "Check it works for someone else", "Share the link"]),
    12: (90, ["Rehearse a 3-minute demo", "Show your agent working, live",
              "Answer questions from the audience", "Take the final knowledge check"]),
}
PHASE_NOTES = {"How LLMs work": "In your browser", "Agents": "In your browser", "Make it yours": "Your own key, live online"}
PHASES = [("How LLMs work", range(1, 4)), ("Agents", range(4, 9)), ("Make it yours", range(9, 13))]
for w in WEEKS:
    w["minutes"], w["objectives"] = DETAILS[w["week"]]
    w["phase"] = next(name for name, weeks in PHASES if w["week"] in weeks)

WEEK_BY_NUMBER = {w["week"]: w for w in WEEKS}

# The same 20 questions in week 1 and week 12. (question, options, index of the right option)
QUIZ = [
    ("A large language model writes a reply by…", ["Looking it up in a database", "Predicting the next piece of text, again and again", "Copying a website"], 1),
    ("A token is…", ["A small piece of text the model reads, often part of a word", "A password for the AI", "One whole sentence"], 0),
    ("The same sentence in Yorùbá often uses more tokens than in English. That means it…", ["Is answered more accurately", "Can't be read by the model", "Costs more and fills the model's memory faster"], 2),
    ("Raising a model's temperature makes its answers…", ["More random and varied", "More accurate", "Shorter"], 0),
    ("A system prompt is used to…", ["Restart the model", "Store your API key", "Set how the model should behave for the whole chat"], 2),
    ("A model's context window is…", ["The website it runs on", "How much text it can consider at once", "Its training data"], 1),
    ("When a chat gets too long for the model's memory, a simple fix is to…", ["Buy a bigger laptop", "Type faster", "Drop or summarise the oldest messages"], 2),
    ("You ask a model for JSON and it replies with something that isn't valid JSON. Your code should…", ["Catch the error and ask again or report it", "Crash", "Assume it's correct"], 0),
    ("A chatbot confidently states a wrong fact. This is called…", ["A syntax error", "A hallucination", "Overfitting"], 1),
    ("In an agent, a tool is…", ["A keyboard shortcut", "A type of model", "A function your code runs when the model asks for it"], 2),
    ("When a model wants to use a tool, it…", ["Says which function to call and with what inputs; your code runs it", "Runs the Python itself on your laptop", "Searches Google"], 0),
    ("Why give an agent a step limit?", ["To make answers longer", "So it can't loop forever and use up calls", "To hide its reasoning"], 1),
    ("An embedding is…", ["A compressed file", "A list of numbers that represents meaning", "An API key"], 1),
    ("Two sentences with similar meaning have embeddings that are…", ["Exactly equal", "Always far apart", "Close together"], 2),
    ("In RAG, the retrieval step…", ["Finds the most relevant text to give the model", "Retrains the model", "Deletes old answers"], 0),
    ("Why split a long document into chunks?", ["To encrypt it", "To save disk space", "So retrieval returns focused passages that fit in the prompt"], 2),
    ("A good answer from a documents agent should…", ["Be as long as possible", "Say which section it came from", "Avoid quoting the document"], 1),
    ("An eval (test set) for your agent is…", ["Questions with expected answers you check it against", "A list of your API keys", "A chart of your spending"], 0),
    ("Where should your API key live?", ["Pasted in the notebook", "In the prompt", "In a secret or environment variable, never in your code"], 2),
    ("Your agent works in English but does worse on Pidgin questions. A good next step is to…", ["Only accept English", "Add Pidgin questions to your tests and improve until it passes them", "Ignore it"], 1),
]
POINTS_PER_QUESTION = 5

# Three quick questions from earlier weeks, asked before each lab from week 2: (question, options, right, why)
RECAPS = {
    2: [
        ("How does a language model write a reply?", ["It searches a database", "It predicts the next piece of text, again and again", "It copies a website"], 1, "It keeps guessing the next small piece until the reply is finished."),
        ("What is a system prompt for?", ["Restarting the model", "Saving the chat", "Telling the model who to be and how to answer"], 2, "It's the hidden instructions at the start of a chat."),
        ("What does `return` do in a function?", ["Hands a value back", "Prints it on the screen", "Starts again"], 0, "Return gives the value back to whoever used the function."),
    ],
    3: [
        ("Why does a chat get more expensive as it grows?", ["The model gets tired", "The whole conversation is sent every time", "Long words cost more"], 1, "The model remembers nothing, so your code resends everything."),
        ("What does `.append(...)` do to a list?", ["Adds to the end", "Empties it", "Sorts it"], 0, "It adds one item to the end."),
        ("Why keep message 0 when trimming?", ["It's the newest", "It's the shortest", "It holds the agent's personality"], 2, "Message 0 is the system prompt."),
    ],
    4: [
        ("What does `order[\"price\"]` do?", ["Sets the price", "Reads the value stored under price", "Deletes the price"], 1, "Square brackets with a key read that key's value."),
        ("Which temperature suits pulling out facts?", ["0", "1", "2"], 0, "You want the same careful answer every time."),
        ("What is `try` / `except` for?", ["Making code faster", "Asking the user again", "Carrying on when something fails"], 2, "If the risky part fails, Python runs the except part."),
    ],
    5: [
        ("Who runs a tool?", ["The model", "Your code", "The internet"], 1, "The model only asks. Your code decides and runs it."),
        ("How does the model know what a tool does?", ["It reads your code", "It guesses from the name only", "It reads the description you wrote"], 2, "Name, description and inputs are all it sees."),
        ("When does the agent loop end?", ["When the model answers without asking for a tool", "After one tool", "When the page closes"], 0, "No tool call means it's ready to answer."),
    ],
    6: [
        ("Why does an agent need a step limit?", ["To make answers longer", "So it can't loop forever and spend all your calls", "To hide mistakes"], 1, "Nothing else would stop it."),
        ("Where should \"ask before acting\" be enforced?", ["In your code", "Only in the prompt", "Nowhere"], 0, "A model can ignore a prompt, but not your code."),
        ("What is the harness?", ["The model's memory", "A type of tool", "All the code around the model"], 2, "Loop, tools, memory, limits, approval and logs."),
    ],
    7: [
        ("What is an embedding?", ["A picture", "A list of numbers that represents meaning", "A password"], 1, "Similar meanings get similar lists."),
        ("A similarity score near 1 means…", ["Very similar meanings", "Nothing in common", "An error"], 0, "Near 1 is very close, near 0 is unrelated."),
        ("How often should you embed an FAQ that doesn't change?", ["For every question", "Every hour", "Once"], 2, "Its numbers don't change either."),
    ],
    8: [
        ("Why split a document into pieces?", ["So you only send the parts that matter", "To hide it", "Models can't read documents"], 0, "It's cheaper, and easier for the model."),
        ("What should a good document answer include?", ["As many words as possible", "Its source", "The whole document"], 1, "A source lets someone check it."),
        ("Right piece found, wrong answer given. What do you fix?", ["The search", "The document", "How the model was told to answer"], 2, "The search did its job."),
    ],
    9: [
        ("Why write down a score before changing anything?", ["So you can tell if the change helped", "To impress people", "It makes the agent faster"], 0, "That's your baseline."),
        ("How many things should you change at a time?", ["As many as you can", "One", "Three"], 1, "Otherwise you won't know which one helped."),
        ("Your agent does worse in Pidgin. What next?", ["Only accept English", "Ignore it", "Test it in Pidgin, improve it and test again"], 2, "Measure the gap, then close it."),
    ],
}

# What to do in the weeks without a lab. Shown on the week page as short sections.
GUIDES = {
    10: [
        ("Get your agent", "On your **My agent** page, press **Download my agent**. You get your own code in a folder, with everything it needs to run on your own key. Unzip it and open `agent.py`: you wrote this."),
        ("Get a free key", "Create an account with an AI provider that has a free plan, and make an API key. We'll do this together on Saturday, because the pages change often.\n\nCopy the key once, and keep it somewhere private. Never paste it into your code, a chat or a screenshot."),
        ("Build one thing at a time", "- Change the data in `data.py` to your own, using made-up details for people\n- Change one tool, run it, and only then move to the next\n- Keep the three things from your week 9 plan. Everything else can wait"),
        ("Run your tests", "Write 10 questions with the words a right answer must contain: 5 in English and 5 in another language your users speak. Run them after every change, and write down the score."),
        ("Ask for a review", "Swap with someone in your group. Ask them to try for 5 minutes and tell you where it confused them. Then submit your link below, even if it isn't finished."),
        ("On a phone?", "You can do this week on a phone with a free online editor, but it's much easier on a laptop. Ask your group or your TA about borrowing one for an afternoon, or use a cyber café. Your code is saved in your account, so you can download it from anywhere. Log out when you finish."),
    ],
    11: [
        ("Choose where it lives", "- **Hugging Face Spaces** gives you a web page anyone can open. Use `app.py`\n- **Telegram** gives you a bot people can message. Use `telegram_bot.py`\n\nIf you're not sure, start with the web page."),
        ("Put it online", "- Create a new Space and choose Gradio\n- Upload every file from your folder\n- Open the Space's settings and add your secrets: `AI_API_KEY`, `AI_BASE_URL` and `AI_MODEL`\n- Wait for it to build, then try it"),
        ("Safety check before you share", "Do not share the link until every line is true:\n\n- My key is a secret. It isn't in any file\n- I set a daily limit, so strangers can't use up my calls\n- Risky tools always need approval, and are off in public\n- There are no real names, phone numbers or account details in my data\n- It says that it's an AI and can be wrong\n- I sent it 5 rude or tricky messages, and it stayed polite and on topic"),
        ("Test it as a stranger", "Open the link in a private window, or on someone else's phone. If it asks you to log in, other people can't use it yet. Then submit the link below."),
    ],
    12: [
        ("Plan 3 minutes", "- **30 seconds:** who has this problem, and what it costs them\n- **90 seconds:** show it working, live, with one real question\n- **30 seconds:** show it saying \"I don't know\", or asking for approval\n- **30 seconds:** what you learned, and what comes next"),
        ("Have a backup", "Record your screen the day before. If your internet or the AI service fails, play the recording and carry on talking."),
        ("Explain your agent", "Your certificate needs one more thing: a 2-minute explanation of how your agent works, live or recorded. Say what happens from the moment someone sends a message until they get a reply, and name one thing you'd improve. Add a link to a recording on your **Certificate** page, or do it live with a TA."),
        ("Practise with your group", "Do it twice, out loud, with a timer. Ask your group one question: what was unclear?"),
    ],
}


def public_recap(week):
    return [{"id": i, "text": q, "options": opts} for i, (q, opts, _, _) in enumerate(RECAPS.get(week, []))]


def grade_recap(week, answers):
    results = [{"right": given == right, "answer": right, "why": why}
               for (_, _, right, why), given in zip(RECAPS[week], answers)]
    return sum(r["right"] for r in results), results


def guide(week):
    return [{"title": t, "body": b} for t, b in GUIDES.get(week, [])]

CONFIDENCE = [
    "I can explain how an AI model reads and writes text",
    "I can write Python that calls an AI model",
    "I could build a small AI agent",
]


def public_quiz():
    return {
        "questions": [{"id": i, "text": q, "options": opts} for i, (q, opts, _) in enumerate(QUIZ)],
        "confidence": CONFIDENCE,
    }


def grade(answers):
    return sum(POINTS_PER_QUESTION for (_, _, right), given in zip(QUIZ, answers) if given == right)
