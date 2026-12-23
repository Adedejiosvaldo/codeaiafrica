import { useEffect, useState } from "react";
import { Check, ExternalLink, HeartHandshake, LifeBuoy, MessageCircle, Mic } from "lucide-react";
import { Link } from "react-router-dom";
import { PageHeader } from "../../components/AdminLayout";
import { AButton, Badge, Button, Card, EmptyState, ErrorState, Field, PageLoader, TextArea, TextInput, useToast } from "../../components/ui";
import { ApiError, api } from "../../lib/api";
import { formatDate } from "../../lib/labels";
import { useApi } from "../../lib/useApi";
import { whatsappLink } from "../../lib/whatsapp";
import { Markdown } from "../../lab/Markdown";

/* ------------------------------------------------------------------ people to message */

type Risk = { id: number; name: string; whatsapp: string; group_no: number | null; reasons: string[]; last_active: string | null };

export function AtRisk() {
  const { data, error, reload } = useApi<Risk[]>("/admin/at-risk");
  const toast = useToast();
  if (error) return <ErrorState message={error.message} />;
  if (!data) return <PageLoader />;
  async function done(r: Risk) {
    try { await api.patch(`/admin/learners/${r.id}`, { contacted: true }); toast(`${r.name.split(" ")[0]} is off the list for a week.`); reload(); }
    catch (e) { toast((e as ApiError).message, "error"); }
  }
  return (
    <>
      <PageHeader title="Needs a message" description="People who are drifting. A short, personal message works best. Mark it once you've written, and they come off the list for a week." />
      <Card className="overflow-hidden">
        {data.length === 0 ? <EmptyState icon={<HeartHandshake className="h-6 w-6" />} title="Nobody needs a message">Everyone is active, or you've already written to them.</EmptyState> : (
          <ul className="divide-y divide-line">
            {data.map((r) => {
              const first = r.name.split(" ")[0];
              const wa = whatsappLink(r.whatsapp, `Hi ${first}, it's the Akada Labs team. We noticed you haven't been around this week. Is anything making it hard? We can help.`);
              return (
                <li key={r.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <p><Link to={`/admin/learners/${r.id}`} className="font-semibold hover:underline">{r.name}</Link>{r.group_no && <span className="text-sm text-ink-soft"> · Group {r.group_no}</span>}</p>
                    <p className="text-[15px] text-ink-soft">{r.reasons.join(". ")}</p>
                    <p className="text-sm text-ink-faint">Last active {r.last_active ? formatDate(r.last_active) : "never"}</p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    {wa && <AButton size="sm" variant="secondary" href={wa} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-4 w-4" aria-hidden /> WhatsApp</AButton>}
                    <Button size="sm" variant="ghost" onClick={() => done(r)}><Check className="h-4 w-4" aria-hidden /> I've messaged them</Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </>
  );
}

/* ------------------------------------------------------------------ questions for a person */

type Question = { id: number; week: number; step_id: string; question: string; reply: string; trace: string[]; for_team: boolean; resolved: boolean;
  created_at: string; learner: string; learner_id: number; whatsapp: string };

export function Questions() {
  const [everything, setEverything] = useState(false);
  const { data, error, reload } = useApi<{ items: Question[]; total: number }>(`/admin/help${everything ? "?everything=true" : ""}`);
  if (error) return <ErrorState message={error.message} />;
  return (
    <>
      <PageHeader title="Questions" description={everything ? "Everything learners have asked, including what the AI helper answered." : "Questions learners sent to the team from inside a lab."}
        actions={<Button variant="secondary" size="sm" onClick={() => setEverything(!everything)}>{everything ? "Only what's waiting" : "Show everything asked"}</Button>} />
      {!data ? <PageLoader /> : data.items.length === 0 ? (
        <Card><EmptyState icon={<LifeBuoy className="h-6 w-6" />} title={everything ? "No questions yet" : "No questions waiting"}>When a learner asks for a person, it shows here.</EmptyState></Card>
      ) : <div className="space-y-4">{data.items.map((q) => <QuestionItem key={q.id} q={q} onDone={reload} />)}</div>}
    </>
  );
}

function QuestionItem({ q, onDone }: { q: Question; onDone: () => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const waiting = q.for_team && !q.resolved;
  async function resolve(reply: string) {
    setBusy(true);
    try { toast((await api.post<{ message: string }>(`/admin/help/${q.id}/resolve`, { reply })).message); onDone(); }
    catch (e) { toast((e as ApiError).message, "error"); } finally { setBusy(false); }
  }
  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p><Link to={`/admin/learners/${q.learner_id}`} className="font-semibold hover:underline">{q.learner}</Link> <span className="text-ink-soft">· Week {q.week}, step "{q.step_id}"</span></p>
        <span className="text-xs text-ink-faint">{formatDate(q.created_at, true)}</span>
      </div>
      <p className="mt-3 whitespace-pre-line rounded-xl bg-paper p-4 text-[16px]">{q.question}</p>
      {q.reply && <div className="mt-3 border-l-2 border-line pl-4"><p className="text-sm text-ink-soft">{q.trace.length ? "What the helper said" : "Reply"}</p><Markdown text={q.reply} className="mt-1 text-[15px]" /></div>}
      {waiting && (
        <div className="mt-4 space-y-2">
          <TextArea rows={2} value={text} onChange={(e) => setText(e.target.value)} maxLength={3000} placeholder="Your answer. They'll see it in the lab." aria-label={`Answer ${q.learner}`} />
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="ghost" disabled={busy} onClick={() => resolve("")}>Sorted elsewhere</Button>
            <Button size="sm" loading={busy} disabled={text.trim().length < 2} onClick={() => resolve(text)}>Send answer</Button>
          </div>
        </div>
      )}
    </Card>
  );
}

/* ------------------------------------------------------------------ recordings and summaries */

type Session = { week: number; title: string; recording_url: string; summary: string };

export function Sessions({ current }: { current: number }) {
  const { data, error, reload } = useApi<Session[]>("/admin/sessions");
  const [week, setWeek] = useState(current);
  if (error) return <ErrorState message={error.message} />;
  if (!data) return <PageLoader />;
  const s = data[week - 1];
  return (
    <>
      <PageHeader title="Recordings" description="Learners who missed Saturday see this on the week's page." />
      <div className="grid gap-4 lg:grid-cols-[260px_1fr] lg:items-start">
        <label className="lg:hidden"><span className="mb-1 block text-sm font-medium">Week</span>
          <select value={week} onChange={(e) => setWeek(Number(e.target.value))} className="h-12 w-full rounded-xl border border-line-strong bg-card px-3 text-base">
            {data.map((x) => <option key={x.week} value={x.week}>Week {x.week}: {x.title}{x.recording_url || x.summary ? " (added)" : ""}</option>)}
          </select></label>
        <Card className="hidden overflow-hidden lg:block">
          <ul className="divide-y divide-line">
            {data.map((x) => (
              <li key={x.week}><button onClick={() => setWeek(x.week)} aria-current={x.week === week || undefined}
                className={`flex w-full items-center gap-2 px-4 py-2.5 text-left text-[15px] ${x.week === week ? "bg-brand-50 font-semibold" : "hover:bg-paper"}`}>
                <span className="flex-1">{x.week}. {x.title}</span>{(x.recording_url || x.summary) && <Check className="h-4 w-4 shrink-0 text-good-600" aria-label="Added" />}
              </button></li>
            ))}
          </ul>
        </Card>
        <SessionForm key={week} s={s} onSaved={reload} />
      </div>
    </>
  );
}

function SessionForm({ s, onSaved }: { s: Session; onSaved: () => void }) {
  const [form, setForm] = useState({ recording_url: s.recording_url, summary: s.summary });
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  return (
    <Card className="p-5 sm:p-6">
      <h3 className="text-lg font-semibold">Week {s.week}: {s.title}</h3>
      <form className="mt-4 space-y-5" onSubmit={async (e) => {
        e.preventDefault(); setBusy(true);
        try { toast((await api.put<{ message: string }>(`/admin/sessions/${s.week}`, form)).message); onSaved(); }
        catch (err) { toast((err as ApiError).message, "error"); } finally { setBusy(false); }
      }}>
        <Field label="Link to the recording" htmlFor="rec" optional hint="An unlisted YouTube video uses the least data for learners.">
          <TextInput id="rec" type="url" placeholder="https://" value={form.recording_url} onChange={(e) => setForm({ ...form, recording_url: e.target.value })} /></Field>
        <Field label="Short summary" htmlFor="sum" optional hint="What you covered, for people who can't watch the video. **Bold** and lists with - work.">
          <TextArea id="sum" rows={7} maxLength={6000} value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} /></Field>
        <Button type="submit" loading={busy}>Save</Button>
      </form>
    </Card>
  );
}

/* ------------------------------------------------------------------ two-minute explanations */

type Explained = { id: number; name: string; link: string; explained_at: string | null; labs_done: number; eligible: boolean; agent_name: string };

export function Explanations() {
  const { data, error, reload } = useApi<Explained[]>("/admin/explanations");
  const toast = useToast();
  const [rows, setRows] = useState<Explained[]>([]);
  useEffect(() => { if (data) setRows([...data].sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name))); }, [data]);
  if (error) return <ErrorState message={error.message} />;
  if (!data) return <PageLoader />;
  async function set(r: Explained, explained: boolean) {
    try { await api.patch(`/admin/learners/${r.id}`, { explained }); reload(); } catch (e) { toast((e as ApiError).message, "error"); }
  }
  return (
    <>
      <PageHeader title="Explanations" description="Before the certificate, each learner explains how their agent works in about 2 minutes, by recording or live. Confirm it if they clearly built it themselves. It doesn't have to be polished." />
      <Card className="overflow-hidden">
        {rows.length === 0 ? <EmptyState icon={<Mic className="h-6 w-6" />} title="No learners yet" /> : (
          <ul className="divide-y divide-line">
            {rows.map((r) => (
              <li key={r.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <Link to={`/admin/learners/${r.id}`} className="font-semibold hover:underline">{r.name}</Link>
                  <p className="text-sm text-ink-soft">{r.agent_name ? `${r.agent_name} · ` : ""}{r.labs_done} week{r.labs_done === 1 ? "" : "s"} done{r.eligible ? "" : ", not enough for a certificate yet"}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {r.link && <AButton size="sm" variant="secondary" href={r.link} target="_blank" rel="noopener noreferrer"><ExternalLink className="h-4 w-4" aria-hidden /> Watch</AButton>}
                  {r.explained_at ? <><Badge tone="good">Confirmed {formatDate(r.explained_at)}</Badge><Button size="sm" variant="ghost" onClick={() => set(r, false)}>Undo</Button></>
                    : <Button size="sm" variant={r.link ? "primary" : "ghost"} onClick={() => set(r, true)}>{r.link ? "Confirm" : "Confirm, done live"}</Button>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
const rank = (r: Explained) => (r.explained_at ? 2 : r.link ? 0 : 1);
