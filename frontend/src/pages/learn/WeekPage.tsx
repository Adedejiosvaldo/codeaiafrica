import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, CalendarDays, CheckCircle2, ChevronRight, Circle, Clock, Download, Laptop, Lock, Play, Video } from "lucide-react";
import { useLearner } from "../../components/LearnerLayout";
import { STATUS_LABEL, SubmitForm } from "../../components/learner-widgets";
import { CapstoneCard, ReflectionCard } from "../../components/week-extras";
import { Markdown } from "../../lab/Markdown";
import { AButton, Badge, Card, LinkButton } from "../../components/ui";
import { formatDate } from "../../lib/labels";
import { hours, prettyDate, weekStatus } from "../../lib/learner";

const LAB_STEPS = [
  "Open the lab. Each step takes a few minutes, and you can stop and carry on later.",
  "Try first, then use the hint, the helper or your group.",
  "Pass every core step and the week is done.",
  "Join Saturday's live session for an overview of the next topic.",
];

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
          {week.guide.map((g, i) => (
            <Card key={g.title} className="p-5 sm:p-6">
              <h2 className="text-lg font-medium tracking-[-0.01em]">{i + 1}. {g.title}</h2>
              <Markdown text={g.body} className="mt-3 text-[16px] text-ink-soft" />
            </Card>
          ))}
          {(week.recording_url || week.session_summary) && (
            <Card className="p-5 sm:p-6">
              <h2 className="text-lg font-medium tracking-[-0.01em]">Saturday's session</h2>
              {week.session_summary && <Markdown text={week.session_summary} className="mt-3 text-[16px] text-ink-soft" />}
              {week.recording_url && <AButton href={week.recording_url} target="_blank" rel="noopener noreferrer" variant="secondary" className="mt-4"><Video className="h-4 w-4" aria-hidden /> Watch the recording</AButton>}
            </Card>
          )}
          {week.interactive && <Card className="p-5 sm:p-6">
            <h2 className="text-lg font-medium tracking-[-0.01em]">How to finish this week</h2>
            <ol className="mt-4 space-y-4">
              {LAB_STEPS.map((step, i) => (
                <li key={step} className="flex gap-3">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white text-sm font-medium text-ink ring-1 ring-line">{i + 1}</span>
                  <span className="pt-0.5 text-ink-soft">{step}</span>
                </li>
              ))}
            </ol>
          </Card>}
          {week.week === 9 && <CapstoneCard data={data} token={token} onSaved={reload} />}
          {(week.week === 10 || week.week === 11 || week.reflection) && <ReflectionCard key={week.week} week={week} token={token} onSaved={reload} />}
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
            ) : week.week >= 10 ? (
              <LinkButton to={`${base}/agent`} size="lg" variant="secondary" className="w-full"><Download className="h-4 w-4" aria-hidden /> Get my agent's code</LinkButton>
            ) : null}
            {status === "upcoming" && (
              <p className="mt-3 flex items-center gap-2 rounded-xl bg-paper px-3 py-2.5 text-sm text-ink-soft">
                <Lock className="h-4 w-4 shrink-0" aria-hidden /> This week hasn't started yet. You can look ahead.
              </p>
            )}
            <div className="mt-5 border-t border-line pt-5">
              {week.done && week.value && !week.interactive && (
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
