import { useState } from "react";
import type { FormEvent } from "react";
import { Lightbulb, MessageSquareText, Rocket } from "lucide-react";
import { ApiError, api } from "../lib/api";
import { formatDate } from "../lib/labels";
import type { LearnerDashboard, LearnerWeek } from "../lib/types";
import { Button, Card, ChoiceGroup, Field, TextArea, TextInput, Toggle, useToast } from "./ui";

const PROMPTS: Record<number, string> = {
  10: "Who tried your agent this week, and where did it confuse them?",
  11: "What did you do to keep your public agent safe, and what still worries you?",
};

/** What the learner wrote about the week (in weeks 1 to 9, from the lab's last question), and the team's reply. */
export function ReflectionCard({ week, token, onSaved }: { week: LearnerWeek; token: string; onSaved: () => void }) {
  const toast = useToast();
  const [text, setText] = useState(week.reflection?.text ?? "");
  const [busy, setBusy] = useState(false);
  const prompt = PROMPTS[week.week] ?? "Your answer from the lab. You can change it here.";
  const changed = text.trim() !== (week.reflection?.text ?? "");

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api.put<{ message: string }>(`/learner/${token}/reflections/${week.week}`, { text });
      toast(r.message);
      onSaved();
    } catch (err) {
      toast((err as ApiError).errors.text ?? (err as ApiError).message, "error");
    } finally { setBusy(false); }
  }

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex items-center gap-2"><MessageSquareText className="h-5 w-5 text-brand-600" aria-hidden /><h2 className="text-lg font-bold">In your own words</h2></div>
      <p className="mt-1 text-ink-soft">{prompt}</p>
      <form onSubmit={save} className="mt-4 space-y-3">
        <TextArea rows={4} maxLength={3000} value={text} onChange={(e) => setText(e.target.value)} aria-label="Your reflection"
          placeholder="A few sentences in your own words. There are no wrong answers." />
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-ink-faint">{week.reflection ? "Saved. You can update it any time." : "Someone on the team reads every one."}</span>
          <Button type="submit" size="sm" variant={changed ? "primary" : "secondary"} loading={busy} disabled={!changed || text.trim().length < 20}>
            {week.reflection ? "Update" : "Save"}
          </Button>
        </div>
      </form>
      {week.reflection?.feedback && (
        <div className="mt-4 rounded-xl bg-brand-50/70 p-4">
          <p className="text-sm font-semibold text-brand-700">Feedback from {week.reflection.feedback_by}</p>
          <p className="mt-1 whitespace-pre-line text-[15px]">{week.reflection.feedback}</p>
          <p className="mt-1 text-xs text-ink-faint">{formatDate(week.reflection.feedback_at)}</p>
        </div>
      )}
    </Card>
  );
}

const BRIEFS = [
  { value: "shop-assistant", label: "Shop assistant", hint: "Answer customer messages from a product list, and take orders" },
  { value: "spending-tracker", label: "Spending tracker", hint: "Turn bank SMS alerts into a table you can ask questions" },
  { value: "lecture-notes", label: "Ask your lecture notes", hint: "Answer from a course's notes, citing the page" },
  { value: "tenancy-helper", label: "Tenancy helper", hint: "Answer renters' questions from the tenancy law" },
  { value: "job-helper", label: "Job application helper", hint: "Compare a CV with a job post and draft a cover letter" },
  { value: "market-price-agent", label: "Market price agent", hint: "Answer price questions by calling a tool" },
  { value: "own", label: "My own idea", hint: "Something you care about" },
];

/** Week 9: choose a capstone brief (or your own idea). */
export function CapstoneCard({ data, token, onSaved }: { data: LearnerDashboard; token: string; onSaved: () => void }) {
  const toast = useToast();
  const c = data.capstone;
  const [form, setForm] = useState({ brief: c?.brief ?? "", title: c?.title ?? "", description: c?.description ?? "", public: c?.public ?? true });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.put(`/learner/${token}/capstone`, form);
      toast("Capstone saved");
      setErrors({});
      onSaved();
    } catch (err) {
      setErrors((err as ApiError).errors);
      toast((err as ApiError).message, "error");
    } finally { setBusy(false); }
  }

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex items-center gap-2"><Rocket className="h-5 w-5 text-ink" aria-hidden /><h2 className="text-lg font-bold">Choose your capstone</h2></div>
      <p className="mt-1 text-ink-soft">The AI tool you'll build, deploy in week 11 and demo in week 12. You can change it until then.</p>
      {data.problem && (
        <div className="mt-4 rounded-[14px] border border-line bg-[#f7f7f8] p-4">
          <p className="text-[15px] text-ink-soft">When you applied, you said you wanted to fix this:</p>
          <blockquote className="mt-1.5 whitespace-pre-line text-[17px]">"{data.problem}"</blockquote>
          <p className="mt-2 text-[15px]">Ready to build something for it? Choose "My own idea" below, or keep improving {data.agent.name || "the agent you have"}.</p>
        </div>
      )}
      <form onSubmit={save} className="mt-5 space-y-5">
        <ChoiceGroup name="brief" columns={2} value={form.brief} options={BRIEFS} invalid={!!errors.brief}
          onChange={(v) => setForm({ ...form, brief: v, title: form.title || (v === "own" ? "" : BRIEFS.find((b) => b.value === v)!.label) })} />
        <Field label="Project name" htmlFor="cap-title" error={errors.title}>
          <TextInput id="cap-title" maxLength={120} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Mama Tunde's shop assistant" />
        </Field>
        <Field label="What will it do, and for whom?" htmlFor="cap-desc" error={errors.description}>
          <TextArea id="cap-desc" rows={3} maxLength={1500} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="e.g. Helps traders in Kano check how rice prices have changed, by asking in plain English or Pidgin." />
        </Field>
        <Toggle label="Show it in the public showcase" hint="Your first name and last initial, the project name and description, and your Space link once it's live."
          checked={form.public} onChange={(v) => setForm({ ...form, public: v })} />
        <div className="flex items-center gap-3">
          <Button type="submit" loading={busy} disabled={!form.brief}>{c ? "Update capstone" : "Save capstone"}</Button>
          {c && <span className="flex items-center gap-1.5 text-sm text-ink-soft"><Lightbulb className="h-4 w-4 text-ink" aria-hidden /> Saved: {c.title}</span>}
        </div>
      </form>
    </Card>
  );
}
