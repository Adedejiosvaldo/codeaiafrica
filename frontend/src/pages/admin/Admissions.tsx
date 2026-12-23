import { ArrowRight, ClipboardCheck, GraduationCap, Hourglass, UserPlus } from "lucide-react";
import { Link } from "react-router-dom";
import { Bars, ShareList, StatCard } from "../../components/charts";
import { PageHeader, useAdmin } from "../../components/AdminLayout";
import { Tabs } from "../../components/Tabs";
import { Badge, Card, ErrorState, PageLoader } from "../../components/ui";
import { DEVICES, OCCUPATIONS, STATUS, label } from "../../lib/labels";
import type { Stats, Status } from "../../lib/types";
import { useApi } from "../../lib/useApi";
import Applications from "./Applications";
import Payments from "./Payments";
import Selection from "./Selection";
import Waitlist from "./Waitlist";

export default function Admissions() {
  const isAdmin = useAdmin().role === "admin";
  return (
    <>
      <PageHeader title="Admissions" />
      <Tabs label="Admissions" tabs={[
        { key: "applications", label: "Applications", content: () => <Applications /> },
        { key: "selection", label: "Selection", content: () => <Selection /> },
        ...(isAdmin ? [{ key: "payments", label: "Payments", content: () => <Payments /> }] : []),
        { key: "waitlist", label: "Waitlist", content: () => <Waitlist /> },
        { key: "numbers", label: "Numbers", content: () => <Numbers /> },
      ]} />
    </>
  );
}

function Numbers() {
  const { data, error } = useApi<Stats>("/admin/stats");
  if (error) return <ErrorState message={error.message} />;
  if (!data) return <PageLoader />;
  const a = data.applications;
  return (
    <>
      <PageHeader title="Numbers" description={`Applications for ${data.cohort_name}.`}
        actions={<Badge tone={data.applications_open ? "good" : "neutral"} className="py-1.5 text-sm">Applications {data.applications_open ? "open" : "closed"}</Badge>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Applications" value={a.total} icon={<ClipboardCheck className="h-[18px] w-[18px]" />}
          sub={`${a.eligible} eligible · ${a.never_coded} never coded`} />
        <StatCard label="Need a problem score" value={a.unscored} tone="sun" icon={<Hourglass className="h-[18px] w-[18px]" />}
          sub={a.unscored ? <Link to="/admin/admissions?filter=unscored" className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline">Review them <ArrowRight className="h-3.5 w-3.5" aria-hidden /></Link> : "All caught up"} />
        <StatCard label="Learners" value={<>{data.learners.total}<span className="text-xl text-ink-faint">/{data.cap}</span></>}
          tone="ink" icon={<GraduationCap className="h-[18px] w-[18px]" />} sub="places filled" />
        <StatCard label="Waitlist sign-ups" value={data.waitlist} tone="clay" icon={<UserPlus className="h-[18px] w-[18px]" />}
          sub={<Link to="/admin/admissions?tab=waitlist" className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline">See the list <ArrowRight className="h-3.5 w-3.5" aria-hidden /></Link>} />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Card className="p-5 sm:p-6">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-semibold">Applications, last 30 days</h2>
            <span className="text-sm text-ink-soft">{a.per_day.reduce((s, d) => s + d.count, 0)} in total</span>
          </div>
          <div className="mt-5">
            <Bars labelEvery={5} height={220} data={a.per_day.map((d) => {
              const date = new Date(d.date);
              return { label: date.toLocaleDateString("en-GB", { day: "numeric", month: "short" }), value: d.count };
            })} />
          </div>
        </Card>
        <Card className="p-5 sm:p-6">
          <h2 className="text-lg font-semibold">Decisions</h2>
          <div className="mt-4 space-y-2.5">
            {(Object.keys(STATUS) as Status[]).map((s) => (
              <div key={s} className="flex items-center justify-between rounded-xl bg-paper px-4 py-3">
                <span className="font-medium">{STATUS[s]}</span>
                <span className="text-xl font-semibold tabular-nums">{a.by_status[s]}</span>
              </div>
            ))}
          </div>
          <Link to="/admin/admissions?tab=selection" className="mt-4 flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline">
            Run selection <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Card className="p-5 sm:p-6">
          <h2 className="mb-4 text-lg font-semibold">Applicants' devices</h2>
          <ShareList items={Object.keys(DEVICES).map((k) => ({ label: label(DEVICES, k), value: a.by_device[k] ?? 0 }))} />
        </Card>
        <Card className="p-5 sm:p-6">
          <h2 className="mb-4 text-lg font-semibold">Who's applying</h2>
          <ShareList items={Object.keys(OCCUPATIONS).map((k) => ({ label: label(OCCUPATIONS, k), value: a.by_occupation[k] ?? 0 }))} />
        </Card>
      </div>
    </>
  );
}
