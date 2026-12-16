"""The 12-week agent course and the pre/post quiz, from docs/syllabus-v2.md.

kind: "lab"  = finished by passing every step of the week's browser lab (labs.LABS); no manual submission
      "link" = a URL the learner submits (capstone, deployed agent, demo)
      "code" = a completion code from a notebook (supported by the API; no week uses it in this syllabus)
"""

WEEKS = [
    {"week": 1, "title": "What an LLM actually does", "kind": "lab", "where": "Browser lab",
     "summary": "Your first model call, then a system prompt that gives it a personality."},
    {"week": 2, "title": "Tokens and memory", "kind": "lab", "where": "Browser lab",
     "summary": "A token and cost counter, then a chatbot that trims old messages to fit its memory."},
    {"week": 3, "title": "Prompts that return data", "kind": "lab", "where": "Browser lab",
     "summary": "A spending tracker: paste bank SMS alerts, get a table of amount, merchant and date."},
    {"week": 4, "title": "Tools", "kind": "lab", "where": "Browser lab",
     "summary": "A shop assistant that looks up prices in a product list instead of guessing."},
    {"week": 5, "title": "Loops, memory and limits", "kind": "lab", "where": "Browser lab",
     "summary": "The shop assistant takes an order: checks stock, confirms the price, remembers the customer."},
    {"week": 6, "title": "Meaning as numbers", "kind": "lab", "where": "Browser lab",
     "summary": "A search that finds answers by meaning, over a shop's FAQ."},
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
    3: (120, ["Write prompts that return JSON", "Pull the amount, merchant and date from SMS alerts",
              "Handle replies that aren't valid JSON", "Turn ten alerts into a clean table"]),
    4: (120, ["Write a Python function the model can call", "Describe tools so the model picks the right one",
              "Watch the agent loop, step by step", "Answer with real prices, not guesses"]),
    5: (120, ["Let the agent take several steps", "Remember the customer across messages",
              "Stop runaway loops with a step limit", "Log every step the agent takes"]),
    6: (120, ["Turn sentences into embeddings", "See similar meanings land close together",
              "Search an FAQ by meaning, not keywords", "Match a Pidgin question to an English answer"]),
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
