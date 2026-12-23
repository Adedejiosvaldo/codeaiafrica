import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Copy, Send, UserRound } from "lucide-react";
import { ApiError, api } from "../../../lib/api";
import { copyText } from "../../../lib/copy";
import { Markdown } from "../../../lab/Markdown";
import { Sheet } from "../../../components/Sheet";
import { Button, Spinner, TextArea, useToast } from "../../../components/ui";
import type { Lab, Step } from "./types";

type Message = { id: number; question: string; reply: string; trace: string[]; for_team: boolean; resolved: boolean };
type Thread = { messages: Message[]; available: boolean; remaining: number; limit: number };

/** "I'm stuck": hints from the helper, a question for the team, or a message ready to paste in the group chat. */
export function HelpSheet({ lab, step, index, token, code, error, onClose }:
  { lab: Lab; step: Step; index: number; token: string; code: string; error: string; onClose: () => void }) {
  const toast = useToast();
  const [thread, setThread] = useState<Thread | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState<"" | "ai" | "team">("");
  const url = `/learner/${token}/help`;

  useEffect(() => {
    api.get<Thread>(`${url}?week=${lab.week}&step_id=${step.id}`).then(setThread)
      .catch((e: ApiError) => { toast(e.message, "error"); onClose(); });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function ask(for_team: boolean) {
    const question = text.trim() || (for_team ? "" : "I'm stuck. What should I look at?");
    if (!question) { toast("Write your question first, so we know how to help.", "error"); return; }
    setBusy(for_team ? "team" : "ai");
    try {
      const m = await api.post<Message & { remaining: number }>(url, { week: lab.week, step_id: step.id, question, code, error, for_team });
      setThread((t) => t && { ...t, remaining: m.remaining, messages: [...t.messages, m] });
      setText("");
      if (for_team) toast("Sent. You'll see the answer here.");
    } catch (e) { toast((e as ApiError).message, "error"); } finally { setBusy(""); }
  }

  async function sendToTeam(id: number) {
    try {
      const m = await api.post<Message>(`${url}/${id}/send-to-team`);
      setThread((t) => t && { ...t, messages: t.messages.map((x) => (x.id === id ? m : x)) });
      toast("Sent. You'll see the answer here.");
    } catch (e) { toast((e as ApiError).message, "error"); }
  }

  async function copyQuestion() {
    const lines = [`Akada Labs, week ${lab.week}, step ${index + 1}: ${step.title}`];
    if (code.trim() && step.kind !== "predict") lines.push("", "What I have:", code.trim().split("\n").slice(0, 20).join("\n"));
    if (error) lines.push("", "What I got:", error.slice(0, 400));
    lines.push("", `My question: ${text.trim()}`);
    toast(await copyText(lines.join("\n")) ? "Copied. Paste it in your group chat." : "Your browser didn't let us copy.", undefined);
  }

  return (
    <Sheet title="I'm stuck" onClose={onClose}>
      {!thread ? <div className="grid place-items-center py-10"><Spinner /></div> : (
        <div className="space-y-5">
          <p className="text-[15px] text-[#5d636c]">
            {thread.available ? "The helper can see your work on this step. It's an AI, so it can be wrong. It gives hints, not answers."
              : "Send your question to the team, or copy it for your group chat."}
          </p>

          {thread.messages.map((m) => (
            <div key={m.id} className="space-y-2">
              <p className="ml-auto w-fit max-w-[85%] whitespace-pre-wrap rounded-[14px] rounded-br-[4px] bg-ink px-4 py-2.5 text-[15px] text-white [overflow-wrap:anywhere]">{m.question}</p>
              {m.reply && (
                <div className="max-w-[92%] rounded-[14px] rounded-bl-[4px] border border-line bg-[#f7f7f8] px-4 py-3">
                  <Markdown text={m.reply} className="text-[15px]" />
                </div>
              )}
              {m.trace.length > 0 && (
                <details className="text-[13px] text-[#5d636c]">
                  <summary className="cursor-pointer py-1">See what the helper did</summary>
                  <ol className="mt-1 list-decimal space-y-1 pl-5">{m.trace.map((t, i) => <li key={i}>{t}</li>)}</ol>
                  <p className="mt-2">This is an agent's log. You build one like it in week 5.</p>
                </details>
              )}
              {m.for_team ? <p className="flex items-center gap-1.5 text-[13px] text-[#5d636c]"><UserRound className="h-3.5 w-3.5" aria-hidden /> {m.resolved ? "Answered by the team" : "Sent to the team"}</p>
                : <button type="button" onClick={() => sendToTeam(m.id)} className="py-1 text-[13px] font-medium text-ink underline underline-offset-2">Still stuck? Send this to the team</button>}
            </div>
          ))}
          {busy === "ai" && <p className="flex items-center gap-2 text-[15px] text-[#5d636c]" role="status"><Spinner className="h-4 w-4" /> Reading your work</p>}

          <form onSubmit={(e: FormEvent) => { e.preventDefault(); void ask(!thread.available); }} className="space-y-3">
            <TextArea rows={3} maxLength={600} value={text} onChange={(e) => setText(e.target.value)} aria-label="Your question" placeholder="What's confusing you? English or Pidgin is fine." />
            <div className="flex flex-wrap gap-2">
              {thread.available && <Button type="submit" loading={busy === "ai"} disabled={!!busy || thread.remaining === 0}>{busy !== "ai" && <Send className="h-4 w-4" aria-hidden />} Get a hint</Button>}
              <Button type="button" variant={thread.available ? "secondary" : "primary"} loading={busy === "team"} disabled={!!busy} onClick={() => ask(true)}>Ask the team</Button>
              <Button type="button" variant="ghost" onClick={copyQuestion}><Copy className="h-4 w-4" aria-hidden /> Copy my question</Button>
            </div>
            {thread.available && <p className="text-[13px] text-[#5d636c]">{thread.remaining} of {thread.limit} hints left today</p>}
          </form>
        </div>
      )}
    </Sheet>
  );
}
