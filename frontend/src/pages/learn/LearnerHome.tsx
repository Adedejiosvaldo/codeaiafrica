import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useState } from "react";
import { ArrowRight, Award, BookOpen, Check, ChevronRight, ClipboardList, Clock, Flame, Laptop, Megaphone, MessageCircle, Users, Video } from "lucide-react";
import { useLearner } from "../../components/LearnerLayout";
import { Heatmap, STATUS_LABEL, StatusDot } from "../../components/learner-widgets";
import type { LearnerDashboard } from "../../lib/types";
import { AButton, Badge, Card, LinkButton, ProgressRing, cx } from "../../components/ui";
import { daysUntil, greeting, hours, nextWeek, prettyDate, weekStatus } from "../../lib/learner";

export default function LearnerHome() {
  const { data, token } = useLearner();
  const base = `/learn/${token}`;
  const up = nextWeek(data);
  const left = Math.max(0, data.labs_required - data.labs_done);
  const until = daysUntil(data.next_session);
  const phaseWeeks = up ? data.weeks.filter((w) => w.phase === up.phase) : [];

  const subline = data.current_week === 0
    ? `Your course starts ${prettyDate(data.start_date, { weekday: "long", day: "numeric", month: "long" })}.`
    : data.current_week > 12 ? "The course has finished. Thank you for learning with us."
      : `Week ${data.current_week} of 12${data.next_session ? ` · Next live session ${prettyDate(data.next_session)}` : ""}`;

  return (
    <div className="space-y-6">
      <div className="animate-rise">
        <h1 className="text-[34px] font-semibold leading-[1.05] tracking-[-0.04em] sm:text-[44px]">{greeting()}, {data.first_name}.</h1>
        <p className="mt-2 text-[17px] text-[#5d636c]">{subline}</p>
      </div>

      {data.announcements.length > 0 && <Announcements items={data.announcements} />}

      {data.ask_follow_up && (
        <Card className="p-5 sm:flex sm:items-center sm:justify-between sm:gap-6 sm:p-6">
          <p className="text-[18px]">How has it gone since the course? <span className="text-[#5d636c]">3 questions, one minute.</span></p>
          <LinkButton to={`${base}/follow-up`} className="mt-4 shrink-0 sm:mt-0">Tell us</LinkButton>
        </Card>
      )}

      {/* Continue learning: the card shell with a ribbon wedge, like the homepage */}
      {up ? (
        <section className="animate-rise stagger-1 relative isolate overflow-hidden rounded-[14px] border border-[#e6e8eb] bg-[#f7f7f8]">
          <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-24 bg-gradient-to-r from-[#f6c453] via-[#ff8a5c] to-[#3d6bff] opacity-90 [clip-path:polygon(0_75%,100%_0,100%_100%,0_100%)]" />
          <div className="grid gap-6 p-6 pb-24 sm:p-8 sm:pb-28 md:grid-cols-[1fr_auto] md:items-start">
            <div>
              <p className="text-[14px] text-[#6b7178]">{weekStatus(up, data) === "next" ? "Get ahead" : "Continue learning"} · Week {up.week} · {up.phase}</p>
              <h2 className="mt-2 max-w-[30ch] text-[26px] font-normal leading-[1.2] tracking-[-0.025em] sm:text-[32px]">
                {up.title}. <span className="text-[#6b7178]">{up.summary}</span>
              </h2>
              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-[14px] text-[#5d636c]">
                <span className="flex items-center gap-1.5"><Laptop className="h-4 w-4" aria-hidden /> {up.where}</span>
                <span className="flex items-center gap-1.5"><Clock className="h-4 w-4" aria-hidden /> {hours(up.minutes)}</span>
                <span className="flex items-center gap-1.5"><BookOpen className="h-4 w-4" aria-hidden /> {up.objectives.length} goals</span>
              </div>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center md:flex-col md:items-stretch">
              {up.interactive ? (
                <LinkButton to={`${base}/lab/${up.week}`} size="lg">Start the lab <ArrowRight className="h-4 w-4" aria-hidden /></LinkButton>
              ) : (
                <LinkButton to={`${base}/week/${up.week}`} size="lg">Open the guide <ArrowRight className="h-4 w-4" aria-hidden /></LinkButton>
              )}
              {up.interactive && <Link to={`${base}/week/${up.week}`} className="group inline-flex items-center justify-center gap-1.5 text-[15px] font-medium text-ink">
                Open week {up.week} <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden />
              </Link>}
            </div>
          </div>
        </section>
      ) : (
        <Card className="p-6">
          <p className="text-[24px] font-normal tracking-[-0.02em]">All 12 weeks submitted. <span className="text-[#6b7178]">That's the whole course. See you on demo day.</span></p>
        </Card>
      )}

      {/* Stats */}
      <div className="animate-rise stagger-2 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Card className="flex items-center gap-4 p-4 sm:p-5">
          <ProgressRing value={data.labs_done} max={data.labs_required} size={52} stroke={6}>
            <span className="text-xs font-bold">{Math.round((Math.min(data.labs_done, data.labs_required) / data.labs_required) * 100)}%</span>
          </ProgressRing>
          <div><p className="text-xs font-medium text-ink-soft">Labs done</p>
            <p className="text-[28px] font-normal tracking-[-0.03em] tabular-nums">{data.labs_done}<span className="text-base text-ink-faint">/{data.labs_required}</span></p></div>
        </Card>
        <Stat icon={<Flame className="h-5 w-5" />} tone="clay" label="Weeks in a row" value={data.streak.weeks}
          unit={data.streak.passes_left === 0 ? "" : `${data.streak.passes_left} free ${data.streak.passes_left === 1 ? "miss" : "misses"} left`} />
        <Stat icon={<ClipboardList className="h-5 w-5" />} tone="brand" label="Knowledge check"
          value={data.quiz.post.score ?? data.quiz.pre.score ?? "—"} unit={data.quiz.pre.done ? "%" : ""} />
        <Link to={`${base}/certificate`} className="rounded-2xl focus-visible:outline-2">
          <Stat icon={<Award className="h-5 w-5" />} tone="sun" label="Labs to certificate"
            value={left === 0 ? "Earned" : left} unit={left === 0 ? "" : "to go"} />
        </Link>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <AgentCard data={data} base={base} />
        <GroupCard data={data} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Card className="p-5 sm:p-6">
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="text-lg font-medium tracking-[-0.01em]">Your activity</h2>
            <span className="text-xs text-ink-faint">From {prettyDate(data.start_date, { day: "numeric", month: "short" })}</span>
          </div>
          <Heatmap data={data} />
        </Card>
        <div className="grid content-start gap-4">
          <Card className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm text-[#5d636c]">Next live session</p>
                <p className="mt-1 text-lg font-medium tracking-[-0.01em]">{data.next_session ? prettyDate(data.next_session, { weekday: "long", day: "numeric", month: "long" }) : "No more sessions"}</p>
                {data.next_session_week && <p className="text-sm text-ink-soft">Week {data.next_session_week}{data.session_time ? `, ${data.session_time}` : ""}, 60 minutes, online</p>}
                {data.attended.length > 0 && <p className="mt-1 text-xs text-ink-faint">You've attended {data.attended.length} session{data.attended.length === 1 ? "" : "s"}</p>}
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {until !== null && (
                <p className={cx("inline-flex rounded-lg border px-2.5 py-1 text-[13px] font-medium", until <= 1 ? "border-ink bg-ink text-white" : "border-[#e6e8eb] text-[#5d636c]")}>
                  {until === 0 ? "Today" : until === 1 ? "Tomorrow" : `In ${until} days`}
                </p>
              )}
              {data.session_link && (
                <AButton href={data.session_link} target="_blank" rel="noopener" size="sm" variant={until === 0 ? "primary" : "secondary"}>
                  <Video className="h-4 w-4" aria-hidden /> Join live session
                </AButton>
              )}
            </div>
          </Card>
          <Card className="p-5">
            <p className="text-sm text-[#5d636c]">Demo day</p>
            <p className="mt-1 text-lg font-medium tracking-[-0.01em]">{data.demo_day || "Date to be announced"}</p>
            <p className="text-sm text-[#5d636c]">Live online, 3 minutes each</p>
          </Card>
        </div>
      </div>

      {up && (
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between px-5 pb-3 pt-5 sm:px-6">
            <h2 className="text-lg font-medium tracking-[-0.01em]">{up.phase}</h2>
            <Link to={`${base}/path`} className="group flex items-center gap-1 text-sm font-medium text-ink">
              Full path <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
          <ul className="divide-y divide-line">
            {phaseWeeks.map((w) => {
              const s = weekStatus(w, data);
              return (
                <li key={w.week}>
                  <Link to={`${base}/week/${w.week}`} className="flex items-center gap-4 px-5 py-3.5 transition-[background-color] duration-150 hover:bg-paper sm:px-6">
                    <StatusDot status={s} week={w.week} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className={cx("font-semibold", s === "upcoming" && "text-ink-soft")}>{w.title}</p>
                      <p className="text-sm text-ink-faint">Week {w.week} · {w.where}</p>
                    </div>
                    <Badge tone={s === "done" ? "brand" : s === "current" ? "sun" : s === "open" ? "clay" : s === "next" ? "brand" : "neutral"} className="hidden sm:inline-flex">{STATUS_LABEL[s]}</Badge>
                    <ChevronRight className="h-4 w-4 shrink-0 text-ink-faint" aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </div>
  );
}

function AgentCard({ data, base }: { data: LearnerDashboard; base: string }) {
  const unlocked = data.agent.abilities.filter((a) => a.unlocked);
  const next = data.agent.abilities.find((a) => !a.unlocked);
  return (
    <Card className="flex flex-col p-5 sm:p-6">
      <p className="text-sm text-[#5d636c]">{data.agent.theme_label}</p>
      <h2 className="mt-0.5 text-[24px] font-medium tracking-[-0.02em]">{data.agent.name || "Your agent"}</h2>
      <ul className="mt-3 space-y-2 text-[16px]">
        {unlocked.slice(-3).map((a) => <li key={a.week} className="flex gap-2.5"><Check className="mt-1 h-4 w-4 shrink-0 text-[#16794a]" aria-hidden /> {a.text}</li>)}
        {next && <li className="flex gap-2.5 text-[#5d636c]"><span className="mt-1.5 h-3 w-3 shrink-0 rounded-full border border-line-strong ml-0.5 mr-0.5" aria-hidden /> Next: {next.text.charAt(0).toLowerCase() + next.text.slice(1)}</li>}
      </ul>
      <Link to={`${base}/agent`} className="group mt-auto flex items-center gap-1.5 pt-5 text-[15px] font-medium text-ink">
        {unlocked.length ? "Chat with it" : "Choose what it does"} <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden />
      </Link>
    </Card>
  );
}

function GroupCard({ data }: { data: LearnerDashboard }) {
  const g = data.group;
  const running = data.current_week >= 1 && data.current_week <= 12;
  return (
    <Card className="flex flex-col p-5 sm:p-6">
      <p className="flex items-center gap-1.5 text-sm text-[#5d636c]"><Users className="h-4 w-4" aria-hidden /> {g ? `Group ${g.number}` : "Your group"}</p>
      {g ? (
        <>
          <h2 className="mt-0.5 text-[24px] font-medium tracking-[-0.02em]">
            {!running ? "Your learning group" : g.finished_this_week === g.size ? "Your whole group finished this week" : `${g.finished_this_week} of ${g.size} finished this week`}
          </h2>
          {running && (
            <div className="mt-4 flex gap-1.5" aria-hidden>{Array.from({ length: g.size }, (_, i) => <span key={i} className={cx("h-2 flex-1 rounded-full", i < g.finished_this_week ? "bg-[#16a35f]" : "bg-[#e6e8eb]")} />)}</div>
          )}
          <p className="mt-4 text-[16px] text-[#5d636c]">{g.names.length ? `You're with ${g.names.join(", ")}. Ask each other first. Explaining something is the best way to learn it.` : "More people will join you soon."}</p>
        </>
      ) : <p className="mt-2 text-[16px] text-[#5d636c]">We'll put you in a group of about 5 before the course starts, so you always have people to ask.</p>}
      {data.community_link && (
        <a href={data.community_link} target="_blank" rel="noopener noreferrer" className="mt-auto flex items-center gap-1.5 pt-5 text-[15px] font-medium text-ink"><MessageCircle className="h-4 w-4" aria-hidden /> Open the community chat</a>
      )}
    </Card>
  );
}

function Stat({ label, value, unit }: { icon?: ReactNode; label: string; value: ReactNode; unit: string; tone?: string }) {
  return (
    <Card className="flex h-full flex-col justify-between gap-3 p-4 sm:p-5">
      <p className="text-[13px] text-[#5d636c]">{label}</p>
      <p className="text-[28px] font-normal leading-none tracking-[-0.03em] tabular-nums">{value}<span className="ml-1.5 text-sm text-[#6b7178]">{unit}</span></p>
    </Card>
  );
}

function Announcements({ items }: { items: { id: number; title: string; body: string; author: string; created_at: string }[] }) {
  const [all, setAll] = useState(false);
  const shown = all ? items : items.slice(0, 1);
  return (
    <section aria-label="Announcements" className="rounded-[14px] border border-[#e6e8eb] bg-white p-4 sm:p-5">
      {shown.map((a, i) => (
        <div key={a.id} className={cx("flex gap-3", i > 0 && "mt-4 border-t border-[#e6e8eb] pt-4")}>
          <Megaphone className="mt-0.5 h-5 w-5 shrink-0 text-ink" aria-hidden />
          <div className="min-w-0">
            <p className="font-semibold">{a.title}</p>
            <p className="mt-0.5 whitespace-pre-line text-[15px] text-ink-soft">{a.body}</p>
            <p className="mt-1 text-xs text-ink-faint">{a.author} · {new Date(a.created_at.endsWith("Z") || a.created_at.includes("+") ? a.created_at : a.created_at + "Z").toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</p>
          </div>
        </div>
      ))}
      {items.length > 1 && (
        <button onClick={() => setAll(!all)} className="mt-3 pl-8 text-sm font-medium text-ink underline-offset-2 hover:underline">
          {all ? "Show less" : `Show ${items.length - 1} earlier announcement${items.length > 2 ? "s" : ""}`}
        </button>
      )}
    </section>
  );
}
