import { ArrowRight } from "lucide-react";
import { Bars, ShareList } from "../../components/charts";
import { PageHeader } from "../../components/AdminLayout";
import { Card, ErrorState, PageLoader } from "../../components/ui";
import type { Stats } from "../../lib/types";
import { useApi } from "../../lib/useApi";

type Data = {
  learners: number; finished: number; finished_pct: number | null; agents_online: number; agents_online_pct: number | null; explained: number;
  quiz_gain: number | null; quiz_both: number; capstones: number; guests: number; phone_finished: number; phone_learners: number;
  follow_up: { answered: number; in_use: number; outcomes: Record<string, number>; stories: string[] };
};
const OUTCOMES: Record<string, string> = {
  job: "Got a job or internship", freelance: "Got paid work", business: "Helped their business", study: "Studying further", building: "Building other things",
};

/** Did it work? For the team, for funders, and for planning the next cohort. */
export default function Results() {
  const { data: r, error } = useApi<Data>("/admin/results");
  const { data, error: statsError } = useApi<Stats>("/admin/stats");
  if (error || statsError) return <ErrorState message={(error ?? statsError)!.message} />;
  if (!r || !data) return <PageLoader />;
  const { pre, post } = data.quiz;
  const big: [string, string, string][] = [
    ["Finished the course", r.finished_pct === null ? "–" : `${r.finished_pct}%`, `${r.finished} of ${r.learners} learners did ${data.learners.labs_required} weeks or more`],
    ["Put an agent online", r.agents_online_pct === null ? "–" : `${r.agents_online_pct}%`, `${r.agents_online} of ${r.learners} learners`],
    ["Knowledge check", r.quiz_gain === null ? "–" : `${r.quiz_gain > 0 ? "+" : ""}${r.quiz_gain}`, r.quiz_both ? `points gained on average, ${r.quiz_both} took both` : "No one has taken both checks yet"],
    ["Phone-only learners who finished", String(r.phone_finished), `of ${r.phone_learners} who applied with only a phone`],
  ];
  return (
    <>
      <PageHeader title="Results" description="What the course has done so far. Updates as learners work." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {big.map(([name, value, sub]) => (
          <Card key={name} className="p-5">
            <p className="text-sm font-medium text-ink-soft">{name}</p>
            <p className="mt-1.5 font-display text-4xl font-bold tabular-nums">{value}</p>
            <p className="mt-1.5 text-sm text-ink-soft">{sub}</p>
          </Card>
        ))}
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Card className="p-5 sm:p-6">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-bold">Labs submitted, by week</h2>
            <span className="text-sm text-ink-soft">{data.learners.total} learners</span>
          </div>
          <div className="mt-5">
            <Bars color="bg-sun-500" height={200} data={data.learners.submissions_per_week.map((w) => ({ label: `W${w.week}`, title: `Week ${w.week}`, value: w.count }))} />
          </div>
        </Card>
        <Card className="p-5 sm:p-6">
          <h2 className="text-lg font-bold">Knowledge check</h2>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {[["Week 1", pre], ["Week 12", post]].map(([name, p]) => {
              const phase = p as Stats["quiz"]["pre"];
              return (
                <div key={name as string} className="rounded-xl bg-paper p-4">
                  <p className="text-sm text-ink-soft">{name as string}</p>
                  <p className="font-display text-3xl font-bold">{phase.average ?? "—"}{phase.average !== null && <span className="text-lg text-ink-faint">%</span>}</p>
                  <p className="text-xs text-ink-faint">{phase.count} taken</p>
                </div>
              );
            })}
          </div>
          <h3 className="mt-5 text-sm font-semibold text-ink-soft">Average confidence (1–5)</h3>
          <ul className="mt-2 space-y-2 text-sm">
            {data.quiz.confidence_labels.map((l, i) => (
              <li key={l} className="flex items-center justify-between gap-3">
                <span className="truncate">{l}</span>
                <span className="shrink-0 tabular-nums text-ink-soft">{pre.confidence[i] ?? "—"} <ArrowRight className="inline h-3 w-3 align-[-1px]" aria-label="to" /> <b className="text-ink">{post.confidence[i] ?? "—"}</b></span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Card className="p-5 sm:p-6">
          <h2 className="text-lg font-bold">3 months later</h2>
          {r.follow_up.answered ? (
            <>
              <p className="mt-1 text-ink-soft">{r.follow_up.answered} answered. {r.follow_up.in_use} still {r.follow_up.in_use === 1 ? "has" : "have"} an agent in use.</p>
              <div className="mt-4"><ShareList items={Object.entries(r.follow_up.outcomes).map(([k, v]) => ({ label: OUTCOMES[k] ?? k, value: v }))} /></div>
            </>
          ) : <p className="mt-1 text-ink-soft">Learners get a short survey about 3 months after the course. Their answers show here.</p>}
        </Card>
        <Card className="p-5 sm:p-6">
          <h2 className="text-lg font-bold">In their words</h2>
          {r.follow_up.stories.length ? <ul className="mt-3 space-y-3">{r.follow_up.stories.map((t, i) => <li key={i} className="whitespace-pre-line rounded-xl bg-paper p-4 text-[15px]">{t}</li>)}</ul>
            : <p className="mt-1 text-ink-soft">Nothing yet. {r.capstones} capstones chosen, {r.guests} demo day guests registered, {r.explained} agent explanations confirmed.</p>}
        </Card>
      </div>
    </>
  );
}
