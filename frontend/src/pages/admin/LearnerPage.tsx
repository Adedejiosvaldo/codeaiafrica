import { useState } from "react";
import type { ReactNode } from "react";
import { ArrowLeft, Check, ChevronDown, Copy, ExternalLink, MessageCircle, RefreshCw } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { AButton, Badge, Button, Card, ErrorState, PageLoader, TextArea, cx, useToast } from "../../components/ui";
import { ApiError, api } from "../../lib/api";
import { copyText } from "../../lib/copy";
import { CODED, DEVICES, formatDate, label, learnerLink } from "../../lib/labels";
import { useApi } from "../../lib/useApi";
import { whatsappLink } from "../../lib/whatsapp";
import { Markdown } from "../../lab/Markdown";

type Data = {
  id: number; name: string; email: string; whatsapp: string; token: string; city: string; device: string; coded_before: string; problem: string;
  group_no: number | null; current_week: number; risks: string[]; last_active: string | null; contacted_at: string | null;
  streak: { weeks: number }; quiz: Record<string, number>; recaps: Record<string, number>;
  weeks: { week: number; title: string; done: boolean; link: string; attended: boolean;
    steps: { id: string; title: string; stretch: boolean; passed: boolean; fails: number; code: string }[];
    reflection: { id: number; text: string; feedback: string; feedback_by: string } | null }[];
  agent: { name: string; theme: string; pieces: { name: string; week: number; code: string }[] };
  capstone: { title: string; description: string } | null;
  help: { id: number; week: number; question: string; reply: string; for_team: boolean; resolved: boolean; created_at: string }[];
  notes: { id: number; author: string; text: string; created_at: string }[];
  explanation_link: string; explained_at: string | null;
};

/** Everything the team knows about one learner, for a two-minute look before a call or a message. */
export default function LearnerPage() {
  const { id } = useParams();
  const { data: d, error, reload } = useApi<Data>(`/admin/learners/${id}`);
  const toast = useToast();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  if (error && !d) return <ErrorState message={error.message} />;
  if (!d) return <PageLoader />;
  const first = d.name.split(" ")[0];

  async function act(fn: () => Promise<{ message?: string }>, said?: string) {
    try { const r = await fn(); toast(said ?? r.message ?? "Saved"); reload(); return true; } catch (e) { toast((e as ApiError).message, "error"); return false; }
  }
  async function newLink() {
    if (!confirm(`Make a new link for ${d!.name}? Their old link will stop working.`)) return;
    await act(async () => { const r = await api.post<{ token: string }>(`/admin/learners/${id}/reset-link`); await copyText(learnerLink(r.token)); return {}; }, "New link made and copied");
  }
  const facts: [string, ReactNode][] = [
    ["Last active", d.last_active ? formatDate(d.last_active, true) : "Never"],
    ["Weeks done", `${d.weeks.filter((w) => w.done).length} of 12`],
    ["Weeks in a row", d.streak.weeks],
    ["Knowledge check", `${d.quiz.pre ?? "–"} before, ${d.quiz.post ?? "–"} after`],
    ["Device", label(DEVICES, d.device)], ["Coded before", label(CODED, d.coded_before)], ["City", d.city || "–"], ["Group", d.group_no ?? "None"],
  ];

  return (
    <>
      <Link to="/admin/learners" className="inline-flex items-center gap-1.5 py-1 text-sm font-medium text-ink-soft hover:text-ink"><ArrowLeft className="h-4 w-4" aria-hidden /> Learners</Link>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-3xl font-semibold">{d.name}</h1>
          <p className="mt-1 text-ink-soft [overflow-wrap:anywhere]">{d.email}{d.whatsapp && ` · ${d.whatsapp}`}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {d.whatsapp && <AButton variant="secondary" href={whatsappLink(d.whatsapp, `Hi ${first}, `)} target="_blank" rel="noopener noreferrer"><MessageCircle className="h-4 w-4" aria-hidden /> WhatsApp</AButton>}
          <Button variant="secondary" onClick={async () => toast(await copyText(learnerLink(d.token)) ? "Link copied" : "Your browser didn't let us copy.")}><Copy className="h-4 w-4" aria-hidden /> Copy their link</Button>
          <Button variant="ghost" onClick={newLink}><RefreshCw className="h-4 w-4" aria-hidden /> New link</Button>
        </div>
      </div>

      {d.risks.length > 0 && (
        <div className="mt-5 flex flex-col gap-3 rounded-2xl bg-sun-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[#6b4a00]"><b>{first} may need a message.</b> {d.risks.join(". ")}.{d.contacted_at && ` Last contacted ${formatDate(d.contacted_at)}.`}</p>
          <Button size="sm" variant="secondary" className="shrink-0" onClick={() => act(() => api.patch(`/admin/learners/${id}`, { contacted: true }), "Noted")}>I've messaged them</Button>
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 gap-4 xl:grid-cols-[1.6fr_1fr] xl:items-start">
        <div className="min-w-0 space-y-4">
          <Card className="overflow-hidden">
            <h2 className="px-5 pt-5 text-lg font-semibold">Weeks</h2>
            <ul className="mt-2 divide-y divide-line">
              {d.weeks.map((w) => {
                const passed = w.steps.filter((s) => s.passed).length;
                const any = passed > 0 || w.reflection || w.link || w.steps.some((s) => s.fails);
                return (
                  <li key={w.week}>
                    <details className="group">
                      <summary className={cx("flex min-h-13 list-none items-center gap-3 px-5 py-3 [&::-webkit-details-marker]:hidden", any ? "cursor-pointer hover:bg-paper" : "pointer-events-none")} tabIndex={any ? 0 : -1}>
                        <span className={cx("grid h-6 w-6 shrink-0 place-items-center rounded-md text-xs font-semibold", w.done ? "bg-good-600 text-white" : "bg-line/70 text-ink-soft")}>{w.done ? <Check className="h-3.5 w-3.5" aria-label="Done" /> : w.week}</span>
                        <span className="min-w-0 flex-1 truncate">{w.done ? `${w.week}. ` : ""}{w.title}</span>
                        <span className="shrink-0 text-sm text-ink-soft">{w.steps.length > 0 && passed > 0 && `${passed}/${w.steps.length} steps`}{w.attended && <span className="ml-2">Joined live</span>}{d.recaps[w.week] !== undefined && <span className="ml-2 hidden sm:inline">Recap {d.recaps[w.week]}/3</span>}</span>
                        {any && <ChevronDown className="h-4 w-4 shrink-0 text-ink-faint transition-transform duration-150 group-open:rotate-180" aria-hidden />}
                      </summary>
                      <div className="space-y-4 bg-paper/60 px-5 pb-5 pt-2">
                        {w.link && <a href={w.link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-medium text-brand-700 hover:underline [overflow-wrap:anywhere]"><ExternalLink className="h-4 w-4 shrink-0" aria-hidden /> {w.link}</a>}
                        {w.reflection && <Reflection r={w.reflection} onSaved={reload} />}
                        <ul className="space-y-1.5">
                          {w.steps.filter((s) => s.passed || s.fails || s.code).map((s) => (
                            <li key={s.id}>
                              <details>
                                <summary className="cursor-pointer text-[15px]">{s.title} <span className="text-sm text-ink-soft">{s.passed ? "passed" : "not yet"}{s.fails ? `, ${s.fails} failed ${s.fails === 1 ? "check" : "checks"}` : ""}</span></summary>
                                {s.code && <pre className="mt-1.5 overflow-x-auto rounded-xl bg-card p-3 font-mono text-[13px] ring-1 ring-line"><code>{s.code}</code></pre>}
                              </details>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </details>
                  </li>
                );
              })}
            </ul>
          </Card>
          {d.help.length > 0 && (
            <Card className="p-5">
              <h2 className="text-lg font-semibold">What they asked</h2>
              <ul className="mt-3 space-y-4">
                {d.help.map((h) => (
                  <li key={h.id}><p className="font-medium">{h.question} <span className="text-sm font-normal text-ink-soft">Week {h.week}, {formatDate(h.created_at)}{h.for_team && !h.resolved ? ", waiting for the team" : ""}</span></p>
                    {h.reply && <Markdown text={h.reply} className="mt-1 text-[15px] text-ink-soft" />}</li>
                ))}
              </ul>
            </Card>
          )}
        </div>

        <div className="min-w-0 space-y-4">
          <Card className="p-5">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
              {facts.map(([k, v]) => <div key={k}><dt className="text-sm text-ink-soft">{k}</dt><dd className="font-medium">{v}</dd></div>)}
            </dl>
            {d.problem && <><p className="mt-5 text-sm text-ink-soft">The problem they applied with</p><p className="mt-1 whitespace-pre-line">{d.problem}</p></>}
          </Card>
          <Card className="p-5">
            <h2 className="text-lg font-semibold">Their agent</h2>
            <p className="mt-1">{d.agent.name || "Not named yet"} <span className="text-ink-soft">· {d.agent.theme}</span></p>
            {d.capstone && <p className="mt-3"><span className="text-sm text-ink-soft">Capstone</span><br />{d.capstone.title}{d.capstone.description && <span className="block text-ink-soft">{d.capstone.description}</span>}</p>}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {d.explained_at ? <Badge tone="good">Explained it, {formatDate(d.explained_at)}</Badge>
                : <Button size="sm" variant="secondary" onClick={() => act(() => api.patch(`/admin/learners/${id}`, { explained: true }), "Confirmed")}>Confirm they explained it</Button>}
              {d.explanation_link && <a href={d.explanation_link} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-brand-700 hover:underline">Watch the recording</a>}
            </div>
          </Card>
          <Card className="p-5">
            <h2 className="text-lg font-semibold">Team notes</h2>
            <p className="text-sm text-ink-soft">Only the team sees these. {first} can ask for a copy of what we keep about them, so write kindly.</p>
            <form className="mt-3 space-y-2" onSubmit={async (e) => { e.preventDefault(); setBusy(true); if (await act(() => api.post(`/admin/learners/${id}/notes`, { text: note }))) setNote(""); setBusy(false); }}>
              <TextArea rows={2} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} aria-label="New note" placeholder="Shares a laptop, free in the evenings" />
              <Button type="submit" size="sm" loading={busy} disabled={note.trim().length < 2}>Add note</Button>
            </form>
            <ul className="mt-3 divide-y divide-line">
              {d.notes.map((n) => <li key={n.id} className="py-3"><p className="whitespace-pre-line">{n.text}</p><p className="mt-0.5 text-sm text-ink-soft">{n.author}, {formatDate(n.created_at, true)}</p></li>)}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}

function Reflection({ r, onSaved }: { r: { id: number; text: string; feedback: string; feedback_by: string }; onSaved: () => void }) {
  const [text, setText] = useState(r.feedback);
  const toast = useToast();
  return (
    <div>
      <p className="text-sm text-ink-soft">In their own words</p>
      <p className="mt-1 whitespace-pre-line">{r.text}</p>
      <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-start">
        <TextArea rows={1} value={text} onChange={(e) => setText(e.target.value)} aria-label="Your reply" placeholder="Your reply" />
        <Button size="sm" className="shrink-0 self-end sm:mt-1.5 sm:self-auto" disabled={text.trim().length < 2 || text === r.feedback} onClick={async () => {
          try { toast((await api.patch<{ message: string }>(`/admin/reflections/${r.id}`, { feedback: text })).message); onSaved(); } catch (e) { toast((e as ApiError).message, "error"); }
        }}>{r.feedback ? "Update" : "Reply"}</Button>
      </div>
    </div>
  );
}
