# Syllabus v2: build AI agents

The thinking behind the course. It has since been built: `backend/app/course.py` has the weeks as learners see them, and
[`agent-design.md`](agent-design.md) has the code they write. Where this page differs, those are right. The calendar stays 12 weeks with a live Saturday
session, so dates, the certificate rule (9 of 12) and demo day don't change.

## What changes and why

- **Agents are the goal from week 1.** Learners make a real model call in the first session and every week adds
  one piece to an agent they could use themselves.
- **Understand before you build.** Weeks 1-3 explain what an LLM actually does (next-token prediction, tokens,
  context windows, temperature) with interactive visuals, then each idea is used in code the same week.
- **Python is taught when the agent needs it.** Functions arrive with the first tool, dicts and JSON with the
  first structured output. No standalone Python weeks.
- **One track, two lanes.** Every lab has "Python you need" steps (beginners) and one stretch task (people who
  have coded). Q8 on the application form ("Have you written code before?") picks the starting lane; it still
  doesn't affect selection.
- **Agents people have seen around them.** Each build is something a Nigerian learner already meets: bank
  alerts, Instagram shop DMs, lecture notes, voice notes, tenancy questions.
- **Their own key by the end.** Labs use the course's AI proxy (no signup, no card). In week 9 learners get a
  free key of their own so the capstone keeps working after the course.

Dropped from v1: the air quality, food price, rent and cassava notebooks, JupyterLite for weeks 2-5, and the
Kaggle GPU setup. The Pidgin story from v1 week 5 moves to week 8 as an agent eval.

## The 12 weeks

### Phase 1: How LLMs work (weeks 1-3)

| Week | Title | The visual | What they build | Python along the way | Stretch lane |
| --- | --- | --- | --- | --- | --- |
| 1 | What an LLM actually does | **Next-word machine:** type the start of a sentence, see the model's top next words as bars; drag the temperature slider and watch the bars flatten or sharpen; press "generate" to watch it pick one word at a time | A first model call, then a system prompt that changes its personality ("reply like a Lagos bus conductor") | Variables, `print`, calling a function | Compare 2 models on the same prompt |
| 2 | Tokens and memory | **Tokenizer playground:** type English, Pidgin and Yorùbá side by side and see each split into coloured tokens, with the count and cost. **Context bucket:** a chat fills a fixed-size bucket and the oldest messages spill out | A token and cost counter, then a chatbot with memory that trims old messages to fit | Strings, lists, `len`, `for` loops | Summarise old messages instead of dropping them |
| 3 | Prompts that return data | **Prompt anatomy:** system, user and assistant layers stacked; the JSON fields light up in the reply as they're filled | **Spending tracker:** paste bank SMS alerts, get a table of amount, merchant, date and category | Dicts, JSON, `try/except` for bad replies | Validate fields and retry on bad JSON |

### Phase 2: Agents (weeks 4-8)

| Week | Title | The visual | What they build | Python along the way | Stretch lane |
| --- | --- | --- | --- | --- | --- |
| 4 | Tools | **The agent loop:** a question goes in, the model chooses a tool, the tool's result goes back, the model answers. Animated step by step on a real trace | **Shop assistant:** answers "how much is the size 42 sneaker?" by calling a product-list tool | Functions, arguments, return values | Let the model choose between 3 tools |
| 5 | Loops, memory and limits | **Trace timeline:** each step of a run on a timeline; a runaway agent hits the step limit and stops | The shop assistant takes an order: checks stock, confirms the price, remembers the customer's name | `while` loops, step counters, logging | Add a human-approval step before "place order" |
| 6 | Meaning as numbers | **Meaning map:** sentences appear as dots on a 2D map; similar meanings cluster. Do "I dey hungry" and "I'm hungry" land together? | "Find similar" search over a shop's FAQ | Lists of numbers, sorting | Compare two embedding models on Pidgin |
| 7 | Ask your documents (RAG) | **The RAG pipeline:** a document is chunked, embedded, the best chunks are retrieved and dropped into the context bucket from week 2 | **Ask your lecture notes** or **Ask the tenancy law:** answers with citations to the section it used | Reading files, slicing text | Tune chunk size and measure the difference |
| 8 | When your agent is wrong | **Scoreboard:** a grid of test questions, pass or fail, with English and Pidgin columns side by side | An eval set for their own agent. It does well in English, worse in Pidgin; they measure the gap, then improve it | Writing tests, counting results | Use a second model as a grader |

### Phase 3: Make it yours and ship it (weeks 9-12)

| Week | Title | The visual | What they build | Python along the way | Stretch lane |
| --- | --- | --- | --- | --- | --- |
| 9 | Your own key and your capstone | **Where your key lives:** browser, server and secret store; what happens when a key leaks | Sign up for a free provider (guided), store the key as a secret, switch their agent to it, handle rate limits. Pick a capstone | Environment variables, error handling | Fall back to a second provider when the first is rate-limited |
| 10 | Capstone build | None new; TAs review traces | The capstone agent, with its eval set from week 8 | Whatever the capstone needs | Voice notes in (speech-to-text) |
| 11 | Ship it | None new | Deploy on Hugging Face Spaces (Gradio) or as a Telegram bot | Deploy config, secrets | Both |
| 12 | Demo day | None new | A 3-minute live demo | None | None |

## Capstone briefs: agents they'd use themselves

Each one builds on labs they've done. Learners can also propose their own.

| Agent | What it does | Builds on |
| --- | --- | --- |
| Spending tracker | Turns pasted bank SMS alerts into a monthly table and answers "how much did I spend on food?" | Weeks 3, 4 |
| Shop assistant | Answers customer DMs for a small online shop from its product list and takes orders | Weeks 4, 5 |
| Ask your lecture notes | Answers questions from a course's notes or past questions, citing the page | Weeks 6, 7 |
| Tenancy helper | Answers renters' questions from Lagos tenancy law, with sections cited | Weeks 7, 8 |
| Job application helper | Reads a job post and a CV, says what's missing and drafts a cover letter | Weeks 3, 4 |
| Voice note summariser | Turns a long voice note into 3 bullet points and any dates or amounts mentioned | Weeks 3, 10 (stretch) |
| Market price agent | Answers "how has rice price changed in Kano?" with a price-lookup tool | Weeks 4, 5 |

WhatsApp is where most of these would live, but the WhatsApp Business API needs a business verification step
that doesn't fit the course. Telegram bots are free to create, so they're the "real chat app" option in week 11.

## Bring your own key (BYOK)

- **Weeks 1-8:** labs call models through the course proxy (`akada` module), so nobody needs an account or a card.
  Daily limits and the cache already exist.
- **Week 9:** a guided lab walks through getting a free key from a provider with a no-card free tier. Candidates:
  Google AI Studio (Gemini) and Groq. Check each provider's current free tier, card requirement and rate limits
  in the month before cohort 1 starts, and write the guide from screenshots taken then.
- **Where the key goes:** never in a notebook cell or in code. In week 9 it lives in an environment variable or a
  Space secret, the same as on Hugging Face in week 11.
- **Labs keep using the proxy** after week 9. Only the capstone uses the learner's own key, which avoids sending
  learners' keys through our server.

## How the visuals work

Each visual is a small interactive widget shown inside a lab step, next to the text that explains it. Eight
widgets cover the course: next-word machine, tokenizer playground, context bucket, prompt anatomy, agent loop,
trace timeline, meaning map, RAG pipeline (the scoreboard and key diagram can be static).

- **Real where it's cheap, recorded where it isn't.** The tokenizer can run in the browser with a real
  tokenizer, so counts are genuine. Next-word probabilities and the meaning map use data recorded once from a
  real model and labelled with the model's name, so the page costs nothing to replay and works offline after
  loading.
- **Learners connect it to their own code.** After each visual, the lab step asks them to reproduce what they saw
  (for example, count the tokens in their own sentence in Python and match the widget).
- **Built for mid-range Android phones.** SVG and CSS transitions only, no WebGL or video. Every animation
  respects "reduce motion", with a step-by-step "Next" button instead.
- **Accessible.** Each widget has a text description of what it shows and works with a keyboard.

## What has to change in the code

| Area | Change |
| --- | --- |
| `backend/app/course.py` | New `WEEKS`, `DETAILS` and `PHASES` from the tables above |
| `backend/app/labs.py`, `labcontent/` | New labs for weeks 1-9; reuse steps from v1 weeks 7-10; mark steps as core or stretch |
| Lab step Markdown | A way to place a widget in a step (one directive, for example `::: viz tokenizer`) |
| `frontend/src/lab/` | The 8 widgets |
| Quiz (`QUIZ` in `course.py`) | 20 new questions covering tokens, context, prompts, tools, RAG and evals |
| `/try` | "Build your first AI agent in 10 minutes", reusing the week 4 visual and a 3-step lab, with a strict per-visitor limit |
| Homepage copy | Agent focus, the visual approach, "no API key or card needed to start" |
| Tests | `test_labs.py` already runs every solution against its check; new labs get covered the same way |

## Open questions

1. Is a 2D "meaning map" honest enough? Embeddings have hundreds of dimensions; the map squashes them. The lab
   should say so in one sentence.
2. Which document for week 7: Lagos tenancy law, NDPA, or a learner's own notes? Tenancy law is the most useful
   day to day; check its text is freely available.
3. Does the speech-to-text stretch (week 10) fit within a free tier? Check before promising it.
4. Who records the next-word and meaning-map data, with which model, and when?
