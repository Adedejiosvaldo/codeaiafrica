import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, CalendarDays, CheckCircle2, ChevronRight, Circle, Clock, Laptop, Lock, Play } from "lucide-react";
import { useLearner } from "../../components/LearnerLayout";
import { STATUS_LABEL, SubmitForm } from "../../components/learner-widgets";
import { CapstoneCard, ReflectionCard } from "../../components/week-extras";
import { Badge, Card, LinkButton } from "../../components/ui";
import { formatDate } from "../../lib/labels";
import { hours, prettyDate, weekStatus } from "../../lib/learner";

const HOW_TO: Record<"lab" | "link" | "code", string[]> = {
  lab: [
    "Join Saturday's live session, where we build the first piece together.",
    "Open the lab. Python runs in your browser, nothing to install.",
    "Work through each step. Check says PASS or tells you what to fix.",
    "Pass the last step and the week is done.",
  ],
  code: [
    "Open the notebook and put the email you applied with in the first cell.",
    "Work through each exercise until every check prints PASS.",
    "Run the last cell to get your completion code.",
    "Paste the code here and submit.",
  ],
  link: [
    "Open the guide and follow it step by step.",
    "Share or publish your work so others can see it.",
    "Copy the link to it.",
    "Paste the link here and submit.",
  ],
};

export default function WeekPage() {
  const { n = "1" } = useParams();
  const { data, token, reload } = useLearner();
  const week = data.weeks.find((w) => w.week === Number(n));
  const base = `/learn/${token}`;
  if (!week) return <p className="py-20 text-center text-ink-soft">There's no week {n}. <Link to={base} className="font-semibold text-brand-700">Go back home</Link></p>;

  const status = weekStatus(week, data);
  const prev = data.weeks.find((w) => w.week === week.week - 1);
  const next = data.weeks.find((w) => w.week === week.week + 1);
  const sessionDate = new Date(data.start_date + "T12:00:00");
  sessionDate.setDate(sessionDate.getDate() + (week.week - 1) * 7);

  return (
    <div>
      <nav className="flex items-center gap-1.5 text-sm text-ink-faint" aria-label="Breadcrumb">
        <Link to={`${base}/path`} className="hover:text-ink">Learning path</Link>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden />
        <span>{week.phase}</span>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden />
        <span className="text-ink-soft">Week {week.week}</span>
      </nav>

      <header className="mt-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={status === "done" ? "brand" : status === "current" ? "sun" : status === "open" ? "clay" : status === "next" ? "brand" : "neutral"}>{STATUS_LABEL[status]}</Badge>
          <span className="text-sm text-ink-faint">Week {week.week} of 12</span>
        </div>
        <h1 className="mt-2 text-[32px] font-bold leading-tight sm:text-5xl">{week.title}</h1>
        <p className="mt-2 max-w-2xl text-lg text-ink-soft">{week.summary}</p>
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-soft">
          <span className="flex items-center gap-1.5"><Laptop className="h-4 w-4" aria-hidden /> {week.where}</span>
          <span className="flex items-center gap-1.5"><Clock className="h-4 w-4" aria-hidden /> {hours(week.minutes)}</span>
          <span className="flex items-center gap-1.5"><CalendarDays className="h-4 w-4" aria-hidden /> Live session {prettyDate(sessionDate.toISOString().slice(0, 10))}</span>
        </div>
      </header>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Card className="p-5 sm:p-6">
            <h2 className="text-lg font-medium tracking-[-0.01em]">What you'll do</h2>
            <ul className="mt-4 space-y-3">
              {week.objectives.map((o) => (
                <li key={o} className="flex gap-3">
                  {week.done ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" aria-hidden />
                    : <Circle className="mt-0.5 h-5 w-5 shrink-0 text-line-strong" aria-hidden />}
                  <span className="text-[16px]">{o}</span>
                </li>
              ))}
            </ul>
          </Card>
          <Card className="p-5 sm:p-6">
            <h2 className="text-lg font-medium tracking-[-0.01em]">How to finish this week</h2>
            <ol className="mt-4 space-y-4">
              {HOW_TO[week.kind].map((step, i) => (
                <li key={step} className="flex gap-3">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white text-sm font-medium text-ink ring-1 ring-line">{i + 1}</span>
                  <span className="pt-0.5 text-ink-soft">{step}</span>
                </li>
              ))}
            </ol>
          </Card>
          {week.week === 9 && <CapstoneCard data={data} token={token} onSaved={reload} />}
          {week.week !== 12 && <ReflectionCard key={week.week} week={week} token={token} onSaved={reload} />}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
          <Card className="p-5 sm:p-6">
            {week.interactive ? (
              <>
                <LinkButton to={`${base}/lab/${week.week}`} size="lg" className="w-full">
                  <Play className="h-4 w-4 fill-current" aria-hidden /> {week.done ? "Open the lab" : "Start the lab"}
                </LinkButton>
                <p className="mt-2 text-center text-xs text-ink-faint">Step by step, with Python running in your browser.</p>
              </>
            ) : week.kind === "lab" ? (
              <p className="rounded-lg border border-[#e6e8eb] px-4 py-3 text-[14px] text-[#5d636c]">This week's lab is on the way. It'll be here before the live session.</p>
            ) : null}
            {status === "upcoming" && (
              <p className="mt-3 flex items-center gap-2 rounded-xl bg-paper px-3 py-2.5 text-sm text-ink-soft">
                <Lock className="h-4 w-4 shrink-0" aria-hidden /> This week hasn't started yet. You can look ahead.
              </p>
            )}
            <div className={week.interactive || week.kind === "lab" ? "mt-5 border-t border-line pt-5" : ""}>
              {week.done && week.value && (
                <div className="mb-4 rounded-xl bg-brand-50 px-3.5 py-3 text-sm">
                  <p className="flex items-center gap-1.5 font-medium text-[#16794a]"><CheckCircle2 className="h-4 w-4" aria-hidden /> Submitted {formatDate(week.submitted_at)}</p>
                  <p className="mt-1 font-mono text-ink [overflow-wrap:anywhere]">{week.value}</p>
                </div>
              )}
              <SubmitForm week={week} token={token} onDone={reload} />
            </div>
          </Card>
        </aside>
      </div>

      <div className="mt-10 flex flex-wrap justify-between gap-3 border-t border-line pt-6">
        {prev ? <LinkButton to={`${base}/week/${prev.week}`} variant="secondary"><ArrowLeft className="h-4 w-4" aria-hidden /> Week {prev.week}</LinkButton> : <span />}
        {next && <LinkButton to={`${base}/week/${next.week}`} variant="secondary">Week {next.week}: {next.title} <ArrowRight className="h-4 w-4" aria-hidden /></LinkButton>}
      </div>
    </div>
  );
}
