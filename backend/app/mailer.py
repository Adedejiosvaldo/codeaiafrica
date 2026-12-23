"""Sending email over SMTP. Swappable (app.state.mailer) so tests can collect messages instead."""
from datetime import date
import smtplib
import ssl
from email.message import EmailMessage
from email.utils import formataddr, parseaddr


class SMTPMailer:
    def __init__(self, cfg):
        self.cfg = cfg

    @property
    def enabled(self):
        return self.cfg.email_enabled

    def send(self, to, subject, text):
        cfg = self.cfg
        msg = EmailMessage()
        name, addr = parseaddr(cfg.smtp_from)
        msg["From"] = formataddr((name or "Akada Labs", addr))
        msg["To"] = to
        msg["Subject"] = subject
        msg.set_content(text)
        context = ssl.create_default_context()
        if cfg.smtp_port == 465:
            with smtplib.SMTP_SSL(cfg.smtp_host, cfg.smtp_port, context=context, timeout=20) as s:
                self._login_send(s, msg)
        else:
            with smtplib.SMTP(cfg.smtp_host, cfg.smtp_port, timeout=20) as s:
                s.starttls(context=context)
                self._login_send(s, msg)

    def _login_send(self, s, msg):
        if self.cfg.smtp_user:
            s.login(self.cfg.smtp_user, self.cfg.smtp_password or "")
        s.send_message(msg)


class MemoryMailer:
    """Collects messages instead of sending them (tests and local development)."""
    def __init__(self, enabled=True):
        self.enabled = enabled
        self.sent = []

    def send(self, to, subject, text):
        self.sent.append({"to": to, "subject": subject, "text": text})


def send_many(app, messages, admin_email="system"):
    """Send (to, subject, text) messages one by one; log how it went. Runs as a background task."""
    from .models import AuditLog
    sent = failed = 0
    for to, subject, text in messages:
        try:
            app.state.mailer.send(to, subject, text)
            sent += 1
        except Exception as error:  # one bad address shouldn't stop the rest
            failed += 1
            print(f"Email to {to} failed: {error}")
    with app.state.db.Session() as s:
        s.add(AuditLog(admin_email=admin_email, action="emails sent", detail=f"{sent} sent, {failed} failed"))
        s.commit()


# --------------------------------------------------------------------------- messages

SIGN_OFF = "\n\nAkada Labs\nA practical AI course for Nigerians"


def learner_link(cfg, token):
    return f"{cfg.public_url.rstrip('/')}/learn/{token}"


def application_received(name):
    return ("We've received your Akada Labs application",
            f"Hi {name.split()[0]},\n\nThanks for applying to Akada Labs. We review every application by hand, "
            "and we'll email you and message you on WhatsApp with a decision after applications close.\n\n"
            "The course takes about 2 to 3 hours a week, and it works on a phone until week 9. From week 10, a laptop makes "
            "things much easier, so start asking around if you don't have one." + SIGN_OFF)


def accepted(cfg, name, token, cohort):
    return (f"You're in: welcome to Akada Labs {cohort}",
            f"Hi {name.split()[0]},\n\nCongratulations! You have a place in Akada Labs {cohort}.\n\n"
            f"This is your private learner dashboard. Bookmark it, and don't share it:\n{learner_link(cfg, token)}\n\n"
            "From there you'll find each week's lab, submit your work and take the week 1 knowledge check. "
            "We'll add you to the cohort WhatsApp group before the first live session." + SIGN_OFF)


def _pay(cfg, learner, s):
    from .fees import naira
    due = date.fromisoformat(learner.fee_due_on)
    return (f"Amount: {naira(learner.fee_amount)}\nBank: {s.bank_name}\nAccount number: {s.account_number}\nAccount name: {s.account_name}\n"
            f"Pay by: {due:%A} {due.day} {due:%B}\n\n"
            f"Then open your private link and tell us you've paid. Don't share the link:\n{learner_link(cfg, learner.token)}")


def place_offered(cfg, learner, s):
    use = f" {s.fee_use}" if s.fee_use else ""
    return (f"You have a place in Akada Labs {s.cohort_name}: confirm it",
            f"Hi {learner.name.split()[0]},\n\nCongratulations! We'd like you to join Akada Labs {s.cohort_name}.\n\n"
            f"To confirm your place, pay a one-time commitment fee.{use}\n\n{_pay(cfg, learner, s)}\n\n"
            "If you can't afford the fee, you can ask for a waiver on the same page. Write to us with your reason, and a person will read it "
            "and decide. Please ask before the deadline.\n\nIf we don't hear from you by then, your place may go to someone on the waitlist." + SIGN_OFF)


def waiver_declined(cfg, learner, s):
    return ("About your fee waiver request",
            f"Hi {learner.name.split()[0]},\n\nThank you for writing to us. We read your request carefully, but we can't waive the fee this time. "
            f"We've given you more time to pay, and your place is still held for you.\n\n{_pay(cfg, learner, s)}\n\n"
            "If something has changed, reply to this email." + SIGN_OFF)


def payment_not_found(cfg, learner, s):
    return ("We couldn't find your payment",
            f"Hi {learner.name.split()[0]},\n\nYou told us you'd paid, but we can't see it in our account yet. If your bank shows it went through, "
            f"reply with a screenshot of the receipt. If it failed, here are the details again.\n\n{_pay(cfg, learner, s)}" + SIGN_OFF)


def place_lapsed(name, cohort):
    return (f"Your place in Akada Labs {cohort}",
            f"Hi {name.split()[0]},\n\nWe held a place for you in {cohort}, but it wasn't confirmed in time, so it's going to someone on the "
            "waitlist. Please don't pay the fee now.\n\nIf you've already paid, or we've got this wrong, reply to this email and we'll sort it out. "
            "You're welcome to apply for the next cohort." + SIGN_OFF)


def waitlisted(name, cohort):
    return (f"Akada Labs {cohort}: you're on the waitlist",
            f"Hi {name.split()[0]},\n\nThank you for applying. All places in {cohort} are taken for now, but you're on our "
            "waitlist. If a place opens up in the first week, we'll offer it to you by email and WhatsApp." + SIGN_OFF)


def not_accepted(name, cohort):
    return (f"Your Akada Labs {cohort} application",
            f"Hi {name.split()[0]},\n\nThank you for applying to Akada Labs. We had many more applications than places, "
            f"and we weren't able to offer you a place in {cohort}.\n\nPlease apply again for the next cohort: we'll email "
            "you when applications open. In the meantime, keep building!" + SIGN_OFF)


def still_reviewing(name):
    return ("Your Akada Labs application",
            f"Hi {name.split()[0]},\n\nWe've got your application and we're still reviewing it. "
            "We'll email you with a decision after applications close." + SIGN_OFF)


def applications_open(cfg, cohort, close, extra="", fee=None):
    when = f" Applications close {close}." if close else ""
    cost = "It's free, it's 12 weeks,"
    if fee:
        from .fees import naira
        cost = (f"Applying is free. If you get a place, you confirm it with a one-time commitment fee: {naira(fee['student'])}, or "
                f"{naira(fee['working'])} if you're working. You can ask for a waiver if you can't afford it.\n\nIt's 12 weeks,")
    body = (f"Hello,\n\nYou asked us to tell you when Akada Labs opens. Applications for {cohort} are open now.{when}\n\n"
            f"Apply here (it takes about 5 minutes):\n{cfg.public_url.rstrip('/')}/apply\n\n"
            f"{cost} and you'll finish with an AI tool of your own on the internet.")
    if extra:
        body += f"\n\n{extra}"
    return (f"Akada Labs {cohort} is open for applications", body + SIGN_OFF)


def announcement(title, body):
    return (f"Akada Labs: {title}", f"{body}" + SIGN_OFF)


def nudge(cfg, learner, week, title, behind):
    first = learner.name.split()[0]
    lines = [f"Hi {first},\n\nThis week's lab is ready: {title}. The first step takes about 5 minutes, and you can stop and "
             f"carry on later. Everything you type is saved.\n\n{learner_link(cfg, learner.token)}"]
    if behind > 1:
        lines.append(f"You have a few weeks to catch up on, and that's fine. You can start with week {week} today: we'll fill in the parts of "
                     "your agent that you missed, and you can go back for them later.")
    lines.append("Stuck, or having a hard week? Reply to this email and tell us. We'd rather know than guess.")
    return (f"{first}, your week {week} lab is waiting", "\n\n".join(lines) + SIGN_OFF)


def follow_up(cfg, learner):
    first = learner.name.split()[0]
    return ("Three months later: how is it going?",
            f"Hi {first},\n\nIt's been about three months since you finished Akada Labs. Are you still using your agent? Did anything change for you?\n\n"
            f"It's 3 short questions and takes a minute:\n{learner_link(cfg, learner.token)}/follow-up\n\n"
            "Your answer decides what we keep and what we change for the next group. \"Nothing changed\" helps us too." + SIGN_OFF)
