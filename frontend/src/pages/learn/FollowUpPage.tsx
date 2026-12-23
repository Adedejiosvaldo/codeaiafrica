import { useState } from "react";
import type { FormEvent } from "react";
import { useLearner } from "../../components/LearnerLayout";
import { Button, ChoiceGroup, Field, LinkButton, TextArea, useToast } from "../../components/ui";
import { ApiError, api } from "../../lib/api";

const USING = [
  { value: "me", label: "Yes, I use it myself" }, { value: "others", label: "Yes, other people use it" }, { value: "no", label: "No, not any more" },
];
const OUTCOMES = [
  { value: "job", label: "I got a job or internship" }, { value: "freelance", label: "I got paid work" }, { value: "business", label: "It helped my business" },
  { value: "study", label: "I'm studying further" }, { value: "building", label: "I'm building other things" }, { value: "none", label: "Nothing yet" },
];

/** Three months after the course. */
export default function FollowUpPage() {
  const { token, reload } = useLearner();
  const toast = useToast();
  const [form, setForm] = useState({ agent_in_use: "", outcome: "", story: "" });
  const [state, setState] = useState<"" | "busy" | "done">("");
  async function submit(e: FormEvent) {
    e.preventDefault();
    setState("busy");
    try { await api.put(`/learner/${token}/follow-up`, form); setState("done"); reload(); } catch (err) { toast((err as ApiError).message, "error"); setState(""); }
  }
  if (state === "done") {
    return <div className="mx-auto max-w-xl py-16"><h1 className="text-[34px] font-semibold tracking-[-0.03em]">Thank you.</h1>
      <p className="mt-2 text-[17px] text-[#5d636c]">Your answer helps us make the next course better.</p><LinkButton to={`/learn/${token}`} variant="secondary" className="mt-6">Back to home</LinkButton></div>;
  }
  return (
    <form onSubmit={submit} className="mx-auto max-w-xl space-y-8">
      <div><h1 className="text-[34px] font-semibold tracking-[-0.03em]">How is it going?</h1>
        <p className="mt-2 text-[17px] text-[#5d636c]">3 short questions. Please be honest: "nothing changed" helps us too.</p></div>
      <Field label="Is your agent still being used?"><ChoiceGroup name="using" value={form.agent_in_use} options={USING} onChange={(v) => setForm({ ...form, agent_in_use: v })} /></Field>
      <Field label="What has the course led to?" hint="Choose the biggest one."><ChoiceGroup name="outcome" value={form.outcome} options={OUTCOMES} onChange={(v) => setForm({ ...form, outcome: v })} /></Field>
      <Field label="Tell us a little more" optional htmlFor="story"><TextArea id="story" rows={4} maxLength={1500} value={form.story} onChange={(e) => setForm({ ...form, story: e.target.value })} /></Field>
      <Button type="submit" size="lg" loading={state === "busy"} disabled={!form.agent_in_use || !form.outcome}>Send my answers</Button>
    </form>
  );
}
