import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, Copy, Download, MessageCircle, Sparkles } from "lucide-react";
import { ApiError, api } from "../../../lib/api";
import { copyText, whatsappShare } from "../../../lib/copy";
import { Choices } from "../../../lab/exercises";
import { inline } from "../../../lab/Markdown";
import { Sheet } from "../../../components/Sheet";
import { ThemePicker } from "../../../components/ThemePicker";
import type { ThemeOption } from "../../../components/ThemePicker";
import { AButton, Button, LinkButton, TextArea, useToast } from "../../../components/ui";
import type { Lab } from "./types";

/* ------------------------------------------------------------------ before week 1: what will your agent do? */

export function ChooseAgent({ token, agent, onDone }: { token: string; agent: { theme: string; themes: ThemeOption[] }; onDone: () => void }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-16">
      <h1 className="text-[32px] font-semibold leading-[1.1] tracking-[-0.03em] sm:text-[44px]">What will your agent do?</h1>
      <p className="mt-3 max-w-[36em] text-[17px] leading-relaxed text-[#5d636c]">
        Over the next 9 weeks you'll build one AI agent, a piece at a time. Pick the job that sounds most useful to you. Everyone learns the
        same things, and you can switch until week 3.
      </p>
      <div className="mt-8"><ThemePicker themes={agent.themes} value="" token={token} onChosen={onDone} /></div>
    </div>
  );
}

/* ------------------------------------------------------------------ three questions from earlier weeks */

export function Recap({ lab, token, onDone }: { lab: Lab; token: string; onDone: () => void }) {
  const toast = useToast();
  const [answers, setAnswers] = useState<(number | null)[]>(lab.recap.map(() => null));
  const [result, setResult] = useState<{ score: number; results: { right: boolean; answer: number; why: string }[] } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    try {
      setResult(await api.post(`/learner/${token}/labs/${lab.week}/recap`, { answers }));
      window.scrollTo({ top: 0 });
    } catch (e) { toast((e as ApiError).message, "error"); } finally { setBusy(false); }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
      <h1 className="text-[28px] font-semibold tracking-[-0.03em] sm:text-[36px]">{result ? `${result.score} of 3` : "3 quick questions first"}</h1>
      <p className="mt-2 text-[17px] text-[#5d636c]">{result ? (result.score === 3 ? "All right. You're ready for this week." : "Read the notes below, then carry on. This doesn't affect your certificate.")
        : "Remembering last week makes this week stick. It takes a minute, and it isn't graded."}</p>
      <ol className="mt-6 space-y-5">
        {lab.recap.map((q, i) => (
          <li key={q.id} className="rounded-[14px] border border-line bg-white">
            <p className="px-4 pt-4 text-[17px] font-medium">{i + 1}. {inline(q.text)}</p>
            <Choices options={q.options} value={answers[i]} answer={result?.results[i].answer} onChange={(v) => setAnswers((a) => a.map((x, k) => (k === i ? v : x)))} />
            {result && <p className="border-t border-line px-4 py-3 text-[15px] text-[#5d636c]"><b className="text-ink">{result.results[i].right ? "Right." : `You chose "${q.options[answers[i] ?? 0]}".`}</b> {inline(result.results[i].why)}</p>}
          </li>
        ))}
      </ol>
      <div className="mt-6 flex flex-wrap gap-3 pb-8">
        {result ? <Button size="lg" onClick={onDone}>Start the lab <ArrowRight className="h-4 w-4" aria-hidden /></Button>
          : <>
            <Button size="lg" onClick={submit} loading={busy} disabled={answers.some((a) => a === null)}>Check my answers</Button>
            <Button size="lg" variant="ghost" onClick={onDone}>Skip for now</Button>
          </>}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ the week is done */

export function Finished({ lab, token, hasMore, onClose, onMore }:
  { lab: Lab; token: string; hasMore: boolean; onClose: () => void; onMore: () => void }) {
  const toast = useToast();
  const [text, setText] = useState(lab.share);
  const link = `${window.location.origin}/`;
  const message = `${text.trim()}\n\nI'm building an AI agent at Akada Labs, a course for Nigerian beginners: ${link}`;
  return (
    <Sheet title={`Week ${lab.week} done`} onClose={onClose}>
      <div className="space-y-6">
        <div className="flex gap-3">
          <CheckCircle2 className="mt-1 h-6 w-6 shrink-0 text-[#16794a]" aria-hidden />
          <p className="text-[20px] font-normal leading-snug tracking-[-0.015em]">
            {lab.agent_name || "Your agent"} has a new ability. <span className="text-[#5d636c]">{lab.ability}.</span>
          </p>
        </div>

        {lab.week === 9 && (
          <div className="rounded-[14px] border border-line bg-[#f7f7f8] p-4">
            {lab.problem && <><p className="text-[15px] text-[#5d636c]">When you applied, you told us about this problem:</p>
              <blockquote className="mt-2 whitespace-pre-line text-[17px] text-ink">"{lab.problem}"</blockquote></>}
            <p className="mt-3 text-[15px]">{lab.problem ? "Ready to build something for it?" : "Now choose what you'll build next."} Pick your capstone on the week page, then download your agent to start.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <LinkButton to={`/learn/${token}/week/9`} size="sm">Choose my capstone</LinkButton>
              <LinkButton to={`/learn/${token}/agent`} size="sm" variant="secondary"><Download className="h-4 w-4" aria-hidden /> Get my agent</LinkButton>
            </div>
          </div>
        )}

        <div>
          <label htmlFor="share" className="font-medium">Tell someone what you made</label>
          <TextArea id="share" rows={3} maxLength={400} value={text} onChange={(e) => setText(e.target.value)} className="mt-2" />
          <div className="mt-3 flex flex-wrap gap-2">
            <AButton href={whatsappShare(message)} target="_blank" rel="noopener noreferrer" variant="secondary"><MessageCircle className="h-4 w-4" aria-hidden /> Share on WhatsApp</AButton>
            <Button variant="ghost" onClick={async () => toast(await copyText(message) ? "Copied" : "Your browser didn't let us copy.")}><Copy className="h-4 w-4" aria-hidden /> Copy</Button>
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-line pt-5 sm:flex-row">
          <LinkButton to={`/learn/${token}/agent`} size="lg" className="flex-1"><Sparkles className="h-4 w-4" aria-hidden /> Try my agent</LinkButton>
          {hasMore ? <Button size="lg" variant="secondary" className="flex-1" onClick={onMore}>Go deeper (optional)</Button>
            : <LinkButton to={`/learn/${token}`} size="lg" variant="secondary" className="flex-1">Back to home</LinkButton>}
        </div>
        {hasMore && <p className="text-center text-[15px]"><Link to={`/learn/${token}`} className="font-medium underline underline-offset-2">Back to home</Link></p>}
      </div>
    </Sheet>
  );
}
