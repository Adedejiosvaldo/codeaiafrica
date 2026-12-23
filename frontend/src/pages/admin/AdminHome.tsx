import { useEffect, useState } from "react";
import { ArrowRight, CheckCircle2, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { PageHeader, useAdmin } from "../../components/AdminLayout";
import { Card, ErrorState, LinkButton, PageLoader } from "../../components/ui";
import type { Stats } from "../../lib/types";
import { useApi } from "../../lib/useApi";

export type HomeData = {
  stage: "applications" | "course" | "finish" | "after"; cohort_name: string; applications_open: boolean; start_date: string;
  current_week: number; next_session: string | null; week_title: string;
  todos: { key: string; count: number; text: string; link: string; admin_only: boolean }[];
};
type Summary = {
  week: number; title: string; learners: number; active: number; started: number; finished: number;
  stuck: { step: string; title: string; failed_checks: number; learners_failing: number; stopped_here: number }[];
  answers: { name: string; text: string }[]; questions: string[];
};

const day = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

/** What needs a person now, then what's happening. It changes as the cohort moves along. */
export default function AdminHome() {
  const me = useAdmin();
  const { data, error, reload } = useApi<HomeData>("/admin/home");
  useEffect(() => { // fresh numbers when you come back to the tab
    window.addEventListener("focus", reload);
    return () => window.removeEventListener("focus", reload);
  }, [reload]);
  if (error && !data) return <ErrorState message={error.message} />;
  if (!data) return <PageLoader />;
  const where = data.stage === "applications" ? (data.start_date ? `The course starts on ${day(data.start_date)}` : "The start date isn't set yet")
    : data.stage === "after" ? "The course has finished"
      : `Week ${Math.min(data.current_week, 12)}: ${data.week_title}${data.next_session ? `. Next session on ${day(data.next_session)}` : ""}`;
  return (
    <>
      <PageHeader title={`Hello${me.name ? `, ${me.name.split(" ")[0]}` : ""}`} description={`${data.cohort_name}. ${where}.`} />
      <section aria-label="To do">
        <h2 className="mb-3 text-lg font-bold">To do</h2>
        <Card className="overflow-hidden">
          {data.todos.length === 0 ? (
            <p className="flex items-center gap-3 px-5 py-5 text-[17px]"><CheckCircle2 className="h-5 w-5 text-brand-600" aria-hidden /> Nothing needs you right now.</p>
          ) : (
            <ul className="divide-y divide-line">
              {data.todos.map((t) => (
                <li key={t.key}>
                  <Link to={t.link} className="flex min-h-16 items-center gap-4 px-5 py-3 transition-[background-color] duration-150 hover:bg-brand-50/50">
                    <span className="min-w-9 font-display text-2xl font-bold tabular-nums text-brand-700">{t.count}</span>
                    <span className="flex-1 text-[17px]">{t.text}</span>
                    <ChevronRight className="h-5 w-5 text-ink-faint" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>
      {data.stage === "applications" ? <Applying open={data.applications_open} isAdmin={me.role === "admin"} started={!!data.start_date} /> : <Week after={data.stage === "after"} now={data.current_week} />}
    </>
  );
}

function Applying({ open, isAdmin, started }: { open: boolean; isAdmin: boolean; started: boolean }) {
  const { data } = useApi<Stats>("/admin/stats");
  if (!data) return null;
  const a = data.applications;
  return (
    <section className="mt-8">
      <h2 className="mb-3 text-lg font-bold">Applications are {open ? "open" : "closed"}</h2>
      <Card className="p-5 sm:p-6">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-5 lg:grid-cols-4">
          {([["Applied", a.total], ["Eligible", a.eligible], ["Places filled", `${data.learners.total} of ${data.cap}`], ["On the waitlist", data.waitlist]] as const).map(([k, v]) => (
            <div key={k}><dt className="text-sm text-ink-soft">{k}</dt><dd className="mt-0.5 font-display text-3xl font-bold tabular-nums">{v}</dd></div>
          ))}
        </dl>
        <div className="mt-6 flex flex-wrap gap-2">
          {isAdmin && (!open || !started) && <LinkButton to="/admin/settings" variant="secondary">{started ? "Open applications in settings" : "Set the dates in settings"}</LinkButton>}
          <LinkButton to="/admin/admissions?tab=numbers" variant="ghost">See who's applying <ArrowRight className="h-4 w-4" aria-hidden /></LinkButton>
        </div>
      </Card>
    </section>
  );
}

function Week({ after, now }: { after: boolean; now: number }) {
  const { data } = useApi<Summary>("/admin/summary");
  const [all, setAll] = useState(false);
  if (!data) return null;
  if (after) return <p className="mt-8"><LinkButton to="/admin/learners?tab=results" size="lg">See the results <ArrowRight className="h-4 w-4" aria-hidden /></LinkButton></p>;
  const answers = all ? data.answers : data.answers.slice(0, 2);
  return (
    <section className="mt-8">
      <h2 className="mb-3 text-lg font-bold">Week {data.week} so far</h2>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5 sm:p-6">
          <dl className="grid grid-cols-3 gap-4">
            {([["Active this week", data.active], ["Started the lab", data.started], ["Finished it", data.finished]] as const).map(([k, v]) => (
              <div key={k}><dt className="text-sm text-ink-soft">{k}</dt><dd className="mt-0.5 font-display text-3xl font-bold tabular-nums">{v}<span className="text-lg text-ink-faint">/{data.learners}</span></dd></div>
            ))}
          </dl>
          <h3 className="mt-6 text-[15px] font-semibold">Where people are stuck</h3>
          {data.stuck.length ? (
            <ul className="mt-2 divide-y divide-line">
              {data.stuck.map((s) => (
                <li key={s.step} className="flex flex-col py-2.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                  <span>{s.title}</span>
                  <span className="shrink-0 text-sm text-ink-soft">{s.stopped_here} stopped here{s.failed_checks ? `, ${s.failed_checks} failed checks` : ""}</span>
                </li>
              ))}
            </ul>
          ) : <p className="mt-1 text-ink-soft">Nobody is stuck on a step yet.</p>}
          {now > 0 && now < 12 && <p className="mt-4 text-sm text-ink-soft">Worth a few minutes on Saturday, before the overview of week {now + 1}.</p>}
        </Card>
        <Card className="p-5 sm:p-6">
          <h3 className="text-[15px] font-semibold">In their own words</h3>
          {answers.length ? (
            <>
              <ul className="mt-3 space-y-3">{answers.map((a, i) => <li key={i} className="rounded-xl bg-paper p-4 text-[15px]"><p className="whitespace-pre-line">{a.text}</p><p className="mt-1.5 text-sm text-ink-soft">{a.name}</p></li>)}</ul>
              {data.answers.length > 2 && <button onClick={() => setAll(!all)} className="mt-3 text-sm font-semibold text-brand-700 hover:underline">{all ? "Show fewer" : `Show ${data.answers.length - 2} more`}</button>}
            </>
          ) : <p className="mt-1 text-ink-soft">Answers from this week's lab will show here.</p>}
          {data.questions.length > 0 && (
            <>
              <h3 className="mt-6 text-[15px] font-semibold">What they asked</h3>
              <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[15px]">{data.questions.map((q, i) => <li key={i}>{q}</li>)}</ul>
            </>
          )}
        </Card>
      </div>
    </section>
  );
}
