# Akada Labs

The platform and course materials for Akada Labs, a free 12-week practical AI course for Nigerian beginners.
The original plan is in [`docs/build-specs.md`](docs/build-specs.md). See the
[Vercel guide](deploy/VERCEL.md) or the [VPS guide](deploy/DEPLOY.md) for deployment.

## What's here

| Folder | What it is |
| --- | --- |
| `backend/` | The API (FastAPI, SQLite or PostgreSQL, Alembic): applications, learners, labs, AI proxy, helper, email, certificates |
| `frontend/` | The website (React, TypeScript, Tailwind): public site, learner area, labs, team dashboard |
| `backend/app/labcontent/` | The labs for weeks 1 to 9. What learners build is in [`docs/agent-design.md`](docs/agent-design.md) |
| `backend/app/starter/` | The files added to the agent learners download after week 9 |
| `deploy/` | Caddy config, backup script and the step-by-step guides; `docker-compose.yml` is at the root |
| `lab/`, `kaggle/`, `ship-it/`, `scripts/`, `lead-magnet/`, `tests/` | The first version of the course, as notebooks. The platform no longer uses them |

## The platform

**Public site:** landing page with the syllabus, "Train your first AI" at `/try`, the application form, `/find-my-link`,
`/demo-day`, `/showcase`, `/verify` and a privacy notice written for the NDPA 2023.

**Learner area** (each accepted learner gets a private link, `/learn/<token>`)
- **Home:** what to do next, their agent, their group's progress, weeks in a row (with 2 free misses), the next session.
- **Labs** for weeks 1 to 9, and written guides for weeks 10 to 12. Saturday's recording and summary show on each week's page.
- **My agent:** the agent they're building. They can chat with it, read its code, and download it after week 9.
- **I'm stuck:** an AI helper that gives hints, not answers. They can also ask the team, or copy the question for the group chat.
- A knowledge check before and after, and a certificate once they've explained their agent in 2 minutes.

**Team dashboard** (`/admin`)
- **Home** is a to-do list that follows the cohort: applications first, then who needs a message, then finishing.
- **Admissions** (applications, selection, waitlist), **Learners** (progress, questions, reflections, attendance, recordings,
  groups, results, and a page for each person), **Messages**, and **Settings** (course, team, AI usage, activity log).
- **Commitment fee** (optional, set in Settings): accepted people pay by bank transfer, or write in to ask for a waiver. An admin
  confirms each one in **Admissions, Payments**, and only then do their labs open. The statuses are explained in `backend/app/fees.py`.
- **Admins** do everything. **TAs** see Home and Learners, and can score applications.
- Sent automatically, if email is set up: a midweek reminder, the Friday summary, and a survey 3 months after the course.

## Labs

Lessons are above the code on phones and beside it on laptops. Python runs in the learner's browser with
[Pyodide](https://pyodide.org) (about 6 MB, once), so nothing is installed and a stuck loop never freezes the page.

- There are five kinds of step: write code, fill gaps, put lines in order, predict what happens, explain in your own words.
  Steps marked optional go deeper and aren't needed to finish the week.
- **Check** passes the step or says what to fix. A hint is always there; the worked answer opens after 3 failed checks.
- Code saves to the learner's account, so they can move between a phone, a cyber café and a laptop.
- Pasting from outside the lab is off until week 9 (Settings can turn that off). Learners can copy from the lab and from their
  own code. It's a nudge to type, not a lock: someone determined can get round it, which is why the certificate asks them to
  explain their agent.
- Labs call AI models through the server with the `akada` module, so the key is never in the browser:

  ```python
  from akada import ask, chat, embed, chunk, usage, AIError
  ```

  Each learner has a daily limit and the class has a daily budget. The same request on the same day is answered from a
  cache for free. If the main provider is busy or down, the backup is used.

**Changing a lab:** edit `backend/app/labcontent/weekNN.py`. A check is Python that runs after the learner's code and raises
`AssertionError("what to fix")`. It can read `__output__` (what was printed) and `__code__` (what they wrote). Then run
`python backend/scripts/agent_doc.py` and the tests: they run every worked answer against its check, for every theme, and make
sure every starter fails.

## Running it on your computer

```bash
# API, on port 8000
cd backend
python -m venv .venv && . .venv/bin/activate
pip install -r requirements-dev.txt
python -m app.cli migrate
ADMIN_EMAIL=you@example.org ADMIN_PASSWORD='choose-a-password' uvicorn app.main:app --reload

# Website, on port 5173 (second terminal)
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 and sign in at `/admin`. For sample data, run `python -m app.cli seed-demo` on an
empty database (it uses example.com addresses).

To try the labs without a real key, run the fake provider (`python tests/fake_provider.py 9000` in `backend/`)
and start the API with `AI_BASE_URL=http://127.0.0.1:9000/v1 AI_API_KEY=x EMBED_BASE_URL=http://127.0.0.1:9000/v1
EMBED_MODEL=fake-embed EMBED_API_KEY=x CHUNKER_URL=http://127.0.0.1:9000`. The real chunker is
[rag-chunker](https://github.com/Adedejiosvaldo/rag-chunker).

### Changing the database

Models are in `backend/app/models.py`. After changing them:

```bash
cd backend
alembic revision --autogenerate -m "describe the change"
python -m app.cli migrate
```

The Docker image runs `migrate` on every start. A test fails if the models and migrations disagree.

## Tests

| What | Command | Covers |
| --- | --- | --- |
| API | `cd backend && python -m pytest tests` | Every endpoint, roles, limits, email, AI proxy and helper (fake provider), migrations, every lab's answers and starters |
| Browser | `cd frontend && npm run build && npm run e2e` | Applying, review, every step of all 9 labs in real Python, pasting, the phone layout, the agent chat, the certificate (set `E2E_PYTHON` to your backend Python) |
| Class size | `cd backend && python scripts/load_test.py` | 30 learners at once, on the machine you run it on |
| Old notebooks | `python -m pytest tests` (repo root) | The first version of the course |

## Before a cohort starts

1. **Deploy** with [`deploy/DEPLOY.md`](deploy/DEPLOY.md) or [`deploy/VERCEL.md`](deploy/VERCEL.md). An existing database needs
   `python -m app.cli migrate` (Docker runs it for you).
2. **Fill in Settings:** dates, live session link, community chat link, privacy contact email.
   For the commitment fee, add the bank details, then turn it on before you accept anyone: people already accepted aren't charged.
3. **Check the AI provider's limits, not just ours.** A class pressing Run together can send 30 calls in a few seconds, and free
   plans often allow about that many a minute. Use a paid plan or set up `AI_BACKUP_*`, then do week 1 yourself with the real key.
4. **Turn on daily emails:** a server cron job, or the two secrets in `.github/workflows/daily.yml`.
5. **Run the load test** on the server.
6. **Read the privacy notice** and check its retention periods suit you.

Worked answers live in `backend/app/labcontent/`, and the browser needs them too, so learners who go looking can find them.
