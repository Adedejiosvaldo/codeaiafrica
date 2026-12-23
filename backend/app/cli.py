"""Command-line tools.

    python -m app.cli create-admin you@example.org "Your Name"
    python -m app.cli seed-demo        # fills an empty database with demo data for trying the app
    python -m app.cli backup /data/backups [--keep 14]   # safe copy of the live SQLite database
    python -m app.cli migrate          # bring the database schema up to date (run on every start)
    python -m app.cli daily            # send today's automatic emails; run it once a day from cron
"""
import getpass
import random
import secrets
import sys
from datetime import datetime, timedelta, timezone

from sqlalchemy import select

from . import course, labs
from .config import config
from .db import Database
from .labcontent.themes import THEMES
from .main import bootstrap
from .models import (AdminUser, Application, HelpMessage, LabCode, LabStep, Learner, QuizAttempt, Reflection, SessionNote, Settings,
                     Submission, WaitlistEntry, now)
from .security import hash_password


def create_admin(email, name=""):
    db = Database(config.database_url)
    bootstrap(db, config)
    password = getpass.getpass("Password (10+ characters): ")
    if len(password) < 10:
        sys.exit("Use at least 10 characters.")
    with db.Session() as s:
        if s.scalar(select(AdminUser).where(AdminUser.email == email.lower())):
            sys.exit("That admin already exists.")
        s.add(AdminUser(email=email.lower(), name=name, password_hash=hash_password(password)))
        s.commit()
    print(f"Created admin {email}.")


FIRST = ["Chiamaka", "Tunde", "Aisha", "Emeka", "Ngozi", "Ibrahim", "Funmi", "Segun", "Zainab", "Obinna", "Halima",
         "Kelechi", "Bisi", "Musa", "Adaeze", "Femi", "Amina", "Chidi", "Yemi", "Hauwa", "Uche", "Bola", "Sani", "Ify"]
LAST = ["Okafor", "Adeyemi", "Bello", "Eze", "Ogunleye", "Musa", "Nwosu", "Abubakar", "Okeke", "Balogun", "Danjuma",
        "Ibe", "Lawal", "Obi", "Adebayo", "Yusuf"]
CITIES = ["Lagos", "Abuja", "Ibadan", "Kano", "Port Harcourt", "Enugu", "Kaduna", "Benin City", "Jos", "Ilorin"]
PROBLEMS = [
    "Market women in my area don't know when prices will rise. I want a tool that warns them before rice goes up.",
    "Customer complaints at my company come in Pidgin and nobody reads them all. I want to sort them automatically.",
    "Farmers near my village lose cassava to disease. A phone app that spots it early would help them.",
    "I want to help students in my school find past questions by topic, even when they ask in their own words.",
    "Bank alerts are hard to track. I want to turn my SMS alerts into a monthly spending report.",
    "Many people don't understand their rights under the data protection law. A chatbot could explain it simply.",
    "I want to learn AI.",
    "Flooding in Lagos destroys shops every year. I want to predict which streets will flood after heavy rain.",
]


REASONS = [
    "It guesses the next word from what it has seen, so it can sound sure and still be wrong. That is why I check facts.",
    "The model no dey remember anything by itself. We send the whole chat again every time, and that one dey cost tokens.",
    "I tell it exactly the shape I want, then my code checks it, because sometimes the reply is not clean.",
]


def demo_labs(s, rng, learner, done):
    """Lab work for the weeks a demo learner finished, and a half-done next week."""
    learner.theme = rng.choice(list(THEMES))
    learner.agent_name = THEMES[learner.theme]["agent_name"]
    for week in range(1, done + 2):
        if week not in labs.LABS or (week == done + 1 and rng.random() < 0.4):
            continue
        steps = [st for st in labs.render(week, learner.theme, learner.agent_name)["steps"] if not st["stretch"]]
        for st in steps if week <= done else steps[: rng.randint(1, len(steps) - 1)]:
            answer = rng.choice(REASONS) if st["kind"] == "explain" else st.get("solution", "")
            s.add(LabStep(learner_id=learner.id, week=week, step_id=st["id"]))
            s.add(LabCode(learner_id=learner.id, week=week, step_id=st["id"], draft=answer, passed_code=answer,
                          fails=rng.choice([0, 0, 0, 1, 2]) if st["kind"] != "explain" else 0))
            if st["kind"] == "explain":
                s.add(Reflection(learner_id=learner.id, week=week, text=answer,
                                 feedback=rng.choice(["", "Well explained. What would you do if it was wrong?"])))
    if rng.random() < 0.15:
        s.add(HelpMessage(learner_id=learner.id, week=min(done + 1, 9), step_id=steps[0]["id"], for_team=True,
                          question="I run am but e show red error. Which line I go change?"))


def seed_demo():
    db = Database(config.database_url)
    bootstrap(db, config)
    rng = random.Random(7)
    with db.Session() as s:
        if s.scalar(select(Application)):
            sys.exit("The database already has applications; demo data is only for an empty one.")
        settings = s.scalar(select(Settings))
        settings.applications_open = True
        settings.applications_close = "31 January 2027"
        # Start the demo cohort 3 weeks ago (on a Saturday) so the learner pages show a course in progress
        today = now().date()
        start = today - timedelta(days=(today.weekday() - 5) % 7) - timedelta(weeks=3)
        settings.start_date = start.isoformat()
        apps = []
        for i in range(86):
            name = f"{rng.choice(FIRST)} {rng.choice(LAST)}"
            app = Application(
                name=name, email=f"{name.lower().replace(' ', '.')}{i}@example.com",
                whatsapp=f"080{rng.randint(10000000, 99999999)}", is_adult=rng.random() > 0.03,
                city=rng.choice(CITIES), occupation=rng.choice(["student", "student", "working", "looking", "other"]),
                device=rng.choice(["own_laptop", "own_laptop", "shared_laptop", "cyber_cafe", "phone_only"]),
                live_sessions=rng.choice(["yes", "yes", "most_weeks", "no"]),
                lab_hours=rng.choice(["under_2", "2_4", "2_4", "over_4"]),
                coded_before=rng.choice(["never", "never", "a_little", "yes"]),
                problem=rng.choice(PROBLEMS), commits=rng.random() > 0.05,
                q9_score=rng.choice([None, 1, 2, 2, 3, 3]) if i < 70 else None,
                created_at=now() - timedelta(days=rng.randint(0, 28), hours=rng.randint(0, 23)),
            )
            apps.append(app)
            s.add(app)
        for i in range(40):
            s.add(WaitlistEntry(email=f"friend{i}@example.com", name=rng.choice(FIRST),
                                created_at=now() - timedelta(days=rng.randint(0, 40))))
        s.flush()
        s.add(SessionNote(week=1, summary="We talked to a model together, then changed its personality.\n\n- A model guesses the next word\n- The **system prompt** sets who it is\n\nNext week: how it remembers."))
        accepted = [a for a in apps if a.is_adult and a.commits and a.q9_score][:24]
        for a in accepted:
            a.status = "accepted"
            learner = Learner(application=a, name=a.name, email=a.email, token=secrets.token_urlsafe(18))
            s.add(learner)
            s.flush()
            done = rng.randint(1, 4)
            for w in course.WEEKS[:done]:
                value = "https://huggingface.co/spaces/demo/agent" if w["kind"] == "link" else "Lab passed"
                day = start + timedelta(weeks=w["week"] - 1, days=rng.randint(0, 6))
                when = min(datetime.combine(day, datetime.min.time(), timezone.utc) + timedelta(hours=rng.randint(8, 22)), now())
                s.add(Submission(learner_id=learner.id, week=w["week"], value=value, created_at=when))
            demo_labs(s, rng, learner, done)
            learner.group_no = accepted.index(a) // 5 + 1
            answers = [rng.choice([q[2], 0, 1]) for q in course.QUIZ]
            s.add(QuizAttempt(learner_id=learner.id, phase="pre", answers=answers,
                              confidence=[rng.randint(1, 3) for _ in course.CONFIDENCE], score=course.grade(answers)))
        s.commit()
    print("Added 86 demo applications, 24 learners and 40 waitlist sign-ups.")


def migrate():
    """Apply Alembic migrations. A database made before Alembic is brought up to date, then stamped."""
    from pathlib import Path
    from alembic import command
    from alembic.config import Config as AlembicConfig
    from sqlalchemy import inspect

    from .main import add_missing_columns

    ini = AlembicConfig(str(Path(__file__).resolve().parents[1] / "alembic.ini"))
    ini.set_main_option("sqlalchemy.url", config.database_url.replace("%", "%%"))
    db = Database(config.database_url)
    tables = set(inspect(db.engine).get_table_names())
    if tables and "alembic_version" not in tables:
        db.create_all()
        add_missing_columns(db.engine)
        command.stamp(ini, "head")
        print("Existing database brought up to date and stamped.")
    else:
        command.upgrade(ini, "head")
        print("Database is up to date.")
    bootstrap(db, config)


def backup(directory, keep=14):
    """Copy the SQLite database while the app runs (SQLite's online backup), gzip it, keep the newest `keep`."""
    import gzip
    import shutil
    import sqlite3
    from datetime import datetime
    from pathlib import Path

    url = config.database_url
    if not url.startswith("sqlite:///"):
        sys.exit("Backups here are for SQLite. For other databases use their own dump tool.")
    source = url.removeprefix("sqlite:///")
    out_dir = Path(directory)
    out_dir.mkdir(parents=True, exist_ok=True)
    stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
    tmp = out_dir / f"akada-{stamp}.db"
    with sqlite3.connect(source) as src, sqlite3.connect(tmp) as dst:
        src.backup(dst)
    with open(tmp, "rb") as f_in, gzip.open(f"{tmp}.gz", "wb") as f_out:
        shutil.copyfileobj(f_in, f_out)
    tmp.unlink()
    backups = sorted(out_dir.glob("akada-*.db.gz"))
    for old in backups[:-keep]:
        old.unlink()
    print(f"Backed up to {tmp}.gz ({len(backups[-keep:])} kept)")


def daily():
    from . import jobs
    from .main import create_app
    print(jobs.daily(create_app(config)))


if __name__ == "__main__":
    if len(sys.argv) >= 3 and sys.argv[1] == "create-admin":
        create_admin(sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else "")
    elif len(sys.argv) == 2 and sys.argv[1] == "seed-demo":
        seed_demo()
    elif len(sys.argv) == 2 and sys.argv[1] == "migrate":
        migrate()
    elif len(sys.argv) == 2 and sys.argv[1] == "daily":
        daily()
    elif len(sys.argv) >= 3 and sys.argv[1] == "backup":
        keep = int(sys.argv[sys.argv.index("--keep") + 1]) if "--keep" in sys.argv else 14
        backup(sys.argv[2], keep)
    else:
        sys.exit(__doc__)
