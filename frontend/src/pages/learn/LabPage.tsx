import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent, ReactNode } from "react";
import { Navigate, Link, useParams } from "react-router-dom";
import {
  ArrowLeft, ArrowRight, Check, CheckCircle2, ChevronLeft, CloudOff, Eye, Lightbulb, LifeBuoy, Loader2, Lock, Play, RotateCcw, Sparkles, Square, Target, Terminal, Trash2, XCircle,
} from "lucide-react";
import { ApiError, api } from "../../lib/api";
import { useApi } from "../../lib/useApi";
import type { LearnerDashboard } from "../../lib/types";
import { CodeEditor } from "../../lab/CodeEditor";
import type { EditorHandle } from "../../lab/CodeEditor";
import { Choices, CodeKeys, ExplainBox, GapsEditor, OrderLines, useVisibleHeight } from "../../lab/exercises";
import { Markdown, inline } from "../../lab/Markdown";
import { PASTE_MESSAGE, PasteGuard } from "../../lab/paste";
import { usePython, type RunResult } from "../../lab/usePython";
import { useSavedCode } from "../../lab/useSavedCode";
import AgentLoop from "../../components/lessons/AgentLoop";
import NextWord from "../../components/lessons/NextWord";
import Tokenizer from "../../components/lessons/Tokenizer";
import { Button, Collapse, ErrorState, LinkButton, Logo, PRESS, PageLoader, cx, useToast } from "../../components/ui";
import { HelpSheet } from "./lab/HelpSheet";
import { ChooseAgent, Finished, Recap } from "./lab/Screens";
import type { Lab, Line, PassResult, Step } from "./lab/types";

const pref = {
  get(key: string) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key: string, v: string) { try { localStorage.setItem(key, v); } catch { /* private mode */ } },
};

export default function LabPage() {
  const { token = "", week = "1" } = useParams();
  const { data, error, reload } = useApi<Lab>(`/learner/${token}/labs/${week}`);
  // Week 1 starts by choosing what the agent will do
  const choosing = data?.week === 1 && data.passed.length === 0 && !pref.get(`akada2-${token}-chosen`);
  const { data: home } = useApi<LearnerDashboard>(choosing ? `/learner/${token}` : null);
  const [skipRecap, setSkipRecap] = useState(false);

  if (error?.status === 402) return <Navigate to={`/learn/${token}`} replace />;
  if (error && !data) {
    return <div className="akada-ui grid min-h-dvh place-items-center px-4"><ErrorState message={error.message}
      action={<LinkButton to={`/learn/${token}`} variant="secondary">Back to your dashboard</LinkButton>} /></div>;
  }
  if (!data || (choosing && !home)) return <div className="akada-ui min-h-dvh"><PageLoader /></div>;
  const shell = (children: ReactNode) => (
    <div className="akada-ui min-h-dvh bg-white">
      <header className="flex h-14 items-center gap-3 border-b border-line px-3 sm:px-4">
        <Link to={`/learn/${token}/week/${data.week}`} aria-label={`Back to week ${data.week}`} className="grid h-10 w-10 place-items-center rounded-full hover:bg-ink/5"><ChevronLeft className="h-5 w-5" /></Link>
        <p className="truncate text-sm font-semibold">Week {data.week}: {data.title}</p>
      </header>
      <main>{children}</main>
    </div>
  );
  if (choosing) {
    return shell(<ChooseAgent token={token} agent={home!.agent} onDone={() => { pref.set(`akada2-${token}-chosen`, "1"); reload(); }} />);
  }
  if (data.recap.length > 0 && data.recap_score === null && data.passed.length === 0 && !skipRecap) {
    return shell(<Recap lab={data} token={token} onDone={() => setSkipRecap(true)} />);
  }
  return <LabWorkspace key={data.week} lab={data} token={token} reload={reload} />;
}

function LabWorkspace({ lab, token, reload }: { lab: Lab; token: string; reload: () => void }) {
  const toast = useToast();
  const wide = useMediaQuery("(min-width: 1024px)");
  const height = useVisibleHeight();
  const starters = useMemo(() => Object.fromEntries(lab.steps.map((s) => [s.id, s.starter ?? ""])), []); // eslint-disable-line react-hooks/exhaustive-deps
  const { codes, setCode, state: saveState, stored } = useSavedCode(token, lab.week, starters, lab.code);
  const [passed, setPassed] = useState<string[]>(lab.passed);
  const [index, setIndex] = useState(() => Math.max(0, lab.steps.findIndex((s) => !lab.passed.includes(s.id))));
  const step = lab.steps[index];
  const code = codes[step.id];
  const [lines, setLines] = useState<Line[]>([]);
  const [fails, setFails] = useState<Record<string, number>>(() => Object.fromEntries(Object.entries(lab.code).map(([id, c]) => [id, c.fails])));
  const [choices, setChoices] = useState<Record<string, number>>({});
  const [answers, setAnswers] = useState<Record<string, { answer?: number; why?: string }>>({});
  const [hintOpen, setHintOpen] = useState(false);
  const [help, setHelp] = useState(false);
  const [finished, setFinished] = useState(false);
  const [slow, setSlow] = useState(false);
  const [sending, setSending] = useState(false);
  const [typing, setTyping] = useState(false);
  const [aiLeft, setAiLeft] = useState<{ remaining: number; limit: number } | null>(null);
  const editor = useRef<EditorHandle>(null);

  // The code that passed each step, replayed after Python restarts (what's in the editor now might be half finished)
  const passedCode = useRef<Record<string, string>>(Object.fromEntries(Object.entries(lab.code).map(([id, c]) => [id, c.passed])));
  const passedRef = useRef(passed); passedRef.current = passed;
  const runs = (s: Step) => s.kind === "code" || s.kind === "gaps" || s.kind === "order";
  const restore = useCallback(() => [
    lab.setup, ...lab.steps.filter((s) => runs(s) && passedRef.current.includes(s.id)).map((s) => passedCode.current[s.id] || s.solution!),
  ], []); // eslint-disable-line react-hooks/exhaustive-deps
  const py = usePython(restore, `/api/learner/${token}`);
  const busy = py.status !== "ready" || sending;

  const guard = useMemo(() => new PasteGuard(lab.block_paste,
    lab.steps.map((s) => [s.title, s.body, s.task, s.hint, s.starter, s.snippet, ...(s.lines ?? [])].join("\n")).join("\n") + lab.share), []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const on = () => guard.remember(document.getSelection()?.toString() ?? "");
    document.addEventListener("copy", on);
    return () => document.removeEventListener("copy", on);
  }, [guard]);
  const lastBlocked = useRef(0);
  const onBlocked = useCallback(() => {
    if (Date.now() - lastBlocked.current > 1500) toast(PASTE_MESSAGE);
    lastBlocked.current = Date.now();
  }, [toast]);

  const refreshUsage = useCallback(() => {
    api.get<{ remaining: number; limit: number }>(`/learner/${token}/ai/usage`).then(setAiLeft).catch(() => {});
  }, [token]);
  useEffect(() => { refreshUsage(); }, [refreshUsage]);

  const core = lab.steps.filter((s) => !s.stretch);
  const coreDone = core.every((s) => passed.includes(s.id));
  const isPassed = passed.includes(step.id);
  const unlocked = (i: number) => {
    const s = lab.steps[i];
    return passed.includes(s.id) || (s.stretch ? coreDone : i === 0 || passed.includes(lab.steps[i - 1].id));
  };
  const next = index + 1 < lab.steps.length && unlocked(index + 1) ? index + 1 : null;
  // Once a step passes, its main button moves you on, until you change something
  const settled = isPassed && (step.kind === "predict" || code === passedCode.current[step.id]);

  useEffect(() => { setHintOpen(false); setLines([]); setTyping(false); }, [index]);
  const goTo = (i: number) => { if (i >= 0 && i < lab.steps.length && unlocked(i)) setIndex(i); };
  const change = (v: string) => { setCode(step.id, v); if (settled) setLines((l) => l.filter((x) => x.kind !== "pass")); };

  async function python(check?: string) {
    setSlow(false);
    const t = setTimeout(() => setSlow(true), 6000);
    const r = await py.run(code, check);
    clearTimeout(t); setSlow(false);
    refreshUsage();
    const out: Line[] = [];
    if (!r) { setLines([{ kind: "info", text: "Stopped. Python restarted, and your earlier steps are back." }]); return null; }
    if (r.output) out.push({ kind: "out", text: r.output.replace(/\n$/, "") });
    if (r.error) out.push({ kind: "error", text: `${r.error.line ? `Line ${r.error.line}: ` : ""}${r.error.message}`, tip: r.error.tip });
    if (!r.output && !r.error && check === undefined) out.push({ kind: "info", text: "It ran, but showed nothing. Use print(...) to show a value." });
    return { r, out } as { r: RunResult; out: Line[] };
  }

  async function run() {
    if (busy || !runs(step) || step.kind === "order") return;
    const result = await python();
    if (result) setLines(result.out);
  }

  function failed(id: string) {
    setFails((f) => ({ ...f, [id]: (f[id] ?? 0) + 1 }));
  }

  async function send(body: { code?: string; choice?: number }, out: Line[]) {
    setSending(true);
    try {
      const res = await api.post<PassResult>(`/learner/${token}/labs/${lab.week}/steps/${step.id}`, body);
      stored(step.id);
      if (!res.ok) { failed(step.id); setLines([...out, { kind: "fail", text: res.message }]); return; }
      if (body.code) passedCode.current[step.id] = body.code;
      if (step.kind === "predict") setAnswers((a) => ({ ...a, [step.id]: { answer: res.answer, why: res.message } }));
      setPassed(res.passed);
      setLines([...out, { kind: "pass", text: step.kind === "predict" ? "Yes, that's right." : step.kind === "explain" ? res.message : "Step passed." }]);
      if (res.agent_name && res.agent_name !== lab.agent_name) reload(); // later steps use the new name
      const lastCore = core[core.length - 1].id === step.id;
      if (res.completed && (res.newly_completed || lastCore)) setFinished(true);
    } catch (e) {
      const err = e as ApiError;
      setLines([...out, { kind: "fail", text: err.status === 0 ? "Your answer is right, but we couldn't save it. Check your connection and press Check again." : err.message }]);
    } finally { setSending(false); }
  }

  async function check() {
    if (sending) return;
    if (step.kind === "predict") { if (choices[step.id] !== undefined) await send({ choice: choices[step.id] }, []); return; }
    if (step.kind === "explain") { await send({ code }, []); return; }
    if (busy) return;
    if (step.kind === "gaps" && code.includes("____")) { setLines([{ kind: "fail", text: "Fill every gap first, then check." }]); return; }
    const result = await python(step.check);
    if (!result) return;
    if (result.r.passed) { await send({ code }, result.out); return; }
    setLines([...result.out, { kind: "fail", text: result.r.hint }]);
    failed(step.id);
    stored(step.id);
    api.put(`/learner/${token}/labs/${lab.week}/steps/${step.id}/code`, { code, failed: true }).catch(() => {});
  }

  const known = { answer: step.answer, why: step.why, ...answers[step.id] };
  const orderReady = step.kind !== "order" || code.trim().split("\n").length === (step.lines?.length ?? 0);
  const lastError = [...lines].reverse().find((l) => l.kind === "error" || l.kind === "fail");

  const widget = step.kind === "predict" ? (
    <div>
      {step.snippet && <pre className="mx-4 mt-4 overflow-x-auto rounded-xl bg-[#111315] px-4 py-3.5 font-mono text-[14px] leading-relaxed text-[#e6e8eb]"><code>{step.snippet}</code></pre>}
      <Choices options={step.options!} value={choices[step.id] ?? null} answer={isPassed ? known.answer : undefined}
        onChange={(i) => { setChoices((c) => ({ ...c, [step.id]: i })); setLines([]); }} />
      {isPassed && known.why && <p className="mx-4 mb-4 rounded-xl bg-[#f0faf4] px-4 py-3 text-[16px] leading-relaxed text-ink">{inline(known.why)}</p>}
    </div>
  ) : step.kind === "explain" ? <ExplainBox value={code} onChange={change} guard={guard} onBlocked={onBlocked} />
    : step.kind === "order" ? <OrderLines lines={step.lines!} code={code} onChange={change} />
      : step.kind === "gaps" ? <GapsEditor template={step.starter!} code={code} onChange={change} guard={guard} onBlocked={onBlocked} onEnter={run} />
        : <CodeEditor key={wide ? "wide" : "narrow"} ref={editor} value={code} docKey={step.id} onChange={change} onRun={run} onCheck={check} guard={guard} onBlocked={onBlocked}
          onFocusChange={setTyping} grow={!wide} ariaLabel={`Code for step ${index + 1}`} />;

  const reset = runs(step) && step.kind !== "order" && code !== step.starter && (
    <Button size="sm" variant="ghost" onClick={() => { setCode(step.id, step.starter!); setLines([]); }}><RotateCcw className="h-4 w-4" aria-hidden /> Reset</Button>
  );
  const buttons = (big: boolean) => {
    const size = big ? "lg" as const : "md" as const;
    const flex = big ? "flex-1" : "";
    const canRun = step.kind === "code" || step.kind === "gaps";
    return (
      <>
        {canRun && <Button variant="secondary" size={size} className={flex} onClick={run} disabled={busy}><Play className="h-4 w-4" aria-hidden /> Run</Button>}
        {settled && next !== null ? <Button size={size} className={flex} onClick={() => goTo(next)}>Next step <ArrowRight className="h-4 w-4" aria-hidden /></Button>
          : <Button size={size} className={flex} onClick={check} loading={sending}
              disabled={(runs(step) && busy) || !orderReady || (step.kind === "predict" && (isPassed || choices[step.id] === undefined)) || (step.kind === "explain" && !code.trim())}>
              {!sending && <Check className="h-4 w-4" aria-hidden />} {step.kind === "explain" ? "Save my answer" : "Check"}
            </Button>}
      </>
    );
  };
  const result = [...lines].reverse().find((l) => l.kind === "pass" || l.kind === "fail");

  const intro = <StepIntro lab={lab} step={step} index={index} isPassed={isPassed} token={token} />;
  const support = (
    <StepHelp step={step} hintOpen={hintOpen} setHintOpen={setHintOpen} onStuck={() => setHelp(true)}
      showSolution={runs(step) && ((fails[step.id] ?? 0) >= 3 || isPassed)}
      useSolution={() => { change(step.solution!); toast("The worked answer is in your editor. Read it, then press Check."); }} />
  );
  const rail = <StepRail lab={lab} index={index} passed={passed} unlocked={unlocked} goTo={goTo} />;

  return (
    <div className="akada-ui fixed inset-x-0 top-0 flex h-dvh flex-col bg-white" style={height ? { height } : undefined}>
      <TopBar lab={lab} token={token} index={index} status={py.status} detail={py.detail} restart={py.restart} aiLeft={aiLeft} saveState={saveState} />
      {wide ? (
        <SplitView left={
          <div className="flex h-full flex-col">
            {rail}
            <Scroller index={index}>
              <article className="mx-auto max-w-[680px] px-6 py-8">{intro}{support}</article>
            </Scroller>
            <div className="flex shrink-0 items-center justify-between gap-3 border-t border-line px-6 py-3">
              <Button variant="ghost" onClick={() => goTo(index - 1)} disabled={index === 0}><ArrowLeft className="h-4 w-4" aria-hidden /> Back</Button>
              {next !== null && <Button variant={isPassed && !settled ? "primary" : "ghost"} onClick={() => goTo(next)}>Next step <ArrowRight className="h-4 w-4" aria-hidden /></Button>}
            </div>
          </div>
        } right={
          <div className="flex h-full flex-col">
            <div className="flex shrink-0 items-center justify-end gap-2 border-b border-line bg-[#f7f7f8] px-3 py-2">{reset}{buttons(false)}</div>
            <div className={cx("min-h-0 flex-1", step.kind !== "code" && "overflow-y-auto")}>{widget}</div>
            {runs(step) ? <Console lines={lines} running={py.status === "running"} slow={slow} stop={() => py.restart()} clear={() => setLines([])} result={result} className="h-[38%] min-h-[150px]" />
              : result && <ResultBanner result={result} />}
          </div>
        } />
      ) : (
        <>
          {rail}
          <Scroller index={index}>
            <article className="mx-auto max-w-[680px] px-4 pb-8 pt-5 sm:px-6">
              {intro}
              <div className="-mx-4 mt-4 border-y border-line bg-white sm:mx-0 sm:overflow-hidden sm:rounded-[14px] sm:border">
                {reset && <div className="flex justify-end border-b border-line bg-[#f7f7f8] px-2 py-1">{reset}</div>}
                {widget}
              </div>
              {runs(step) && (lines.length > 0 || py.status === "running") ? (
                <ScrollTo when={lines}>
                  <Console lines={lines} running={py.status === "running"} slow={slow} stop={() => py.restart()} clear={() => setLines([])} result={result} className="mt-4 overflow-hidden rounded-[14px]" />
                </ScrollTo>
              ) : result && <ScrollTo when={lines}><div className="mt-4 overflow-hidden rounded-[14px]"><ResultBanner result={result} /></div></ScrollTo>}
              {support}
            </article>
          </Scroller>
          <div className="shrink-0 bg-white">
            {typing && step.kind === "code" && <CodeKeys editor={editor.current} />}
            <div className="flex gap-2 border-t border-line px-3 py-2.5 pb-[max(10px,env(safe-area-inset-bottom))]">
              {index > 0 && !typing && <Button variant="ghost" size="lg" onClick={() => goTo(index - 1)} aria-label="Previous step" className="!px-3"><ArrowLeft className="h-5 w-5" aria-hidden /></Button>}
              {buttons(true)}
            </div>
          </div>
        </>
      )}

      {help && <HelpSheet lab={lab} step={step} index={index} token={token} code={step.kind === "predict" ? step.snippet ?? "" : code}
        error={lastError ? [lastError.text, lastError.tip].filter(Boolean).join(" ") : ""} onClose={() => setHelp(false)} />}
      {finished && <Finished lab={lab} token={token} hasMore={lab.steps.some((s) => s.stretch && !passed.includes(s.id))}
        onClose={() => setFinished(false)} onMore={() => { setFinished(false); goTo(lab.steps.findIndex((s) => s.stretch && !passed.includes(s.id))); }} />}
    </div>
  );
}

function useMediaQuery(query: string) {
  const [match, setMatch] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const m = window.matchMedia(query);
    const on = () => setMatch(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, [query]);
  return match;
}

function Scroller({ index, children }: { index: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.scrollTo({ top: 0 }); }, [index]);
  return <div ref={ref} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>;
}

/** On phones the result appears below the code, so bring it into view. */
function ScrollTo({ when, children }: { when: unknown; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [when]);
  return <div ref={ref}>{children}</div>;
}

/* ================================================================== top bar */

function TopBar({ lab, token, index, status, detail, restart, aiLeft, saveState }:
  { lab: Lab; token: string; index: number; status: string; detail: string; restart: () => void;
    aiLeft: { remaining: number; limit: number } | null; saveState: "saved" | "saving" | "offline" }) {
  const pill = {
    loading: { dot: "bg-[#f6c453] motion-safe:animate-pulse", text: detail || "Starting Python" },
    ready: { dot: "bg-[#16a35f]", text: "Python ready" },
    running: { dot: "bg-[#f6c453] motion-safe:animate-pulse", text: "Running" },
    error: { dot: "bg-clay-500", text: "Python stopped" },
  }[status] ?? { dot: "bg-line-strong", text: status };
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b border-line bg-white px-2 sm:gap-3 sm:px-4">
      <Link to={`/learn/${token}/week/${lab.week}`} aria-label={`Back to week ${lab.week}`}
        className={cx("grid h-10 w-10 shrink-0 place-items-center rounded-full text-ink-soft transition-[background-color,scale] duration-150 hover:bg-ink/5", PRESS)}>
        <ChevronLeft className="h-5 w-5" />
      </Link>
      <Link to={`/learn/${token}`} className="hidden lg:block"><Logo /></Link>
      <span className="hidden h-5 w-px bg-line lg:block" aria-hidden />
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold">Week {lab.week}: {lab.title}</p>
        <p className="truncate text-xs text-[#5d636c]">Step {index + 1} of {lab.steps.length} · {saveState === "saved" ? "Saved" : saveState === "saving" ? "Saving" : <span className="font-medium text-[#8f3a1a]"><CloudOff className="inline h-3 w-3" aria-hidden /> Offline, kept on this device</span>}</p>
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-2">
        {aiLeft && (
          <span title="AI calls you have left today. Repeating the same request is free."
            className={cx("items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium ring-1", aiLeft.remaining <= 10 ? "flex bg-clay-50 text-clay-700 ring-clay-500/20" : "hidden bg-white text-ink-soft ring-line md:flex")}>
            <Sparkles className="h-3.5 w-3.5" aria-hidden /> {aiLeft.remaining}<span className="hidden sm:inline"> AI calls left</span>
          </span>
        )}
        <span className="flex max-w-[190px] items-center gap-2 rounded-full bg-white px-2.5 py-1.5 text-xs font-medium text-ink-soft ring-1 ring-line sm:px-3" aria-live="polite">
          <span className={cx("h-2 w-2 shrink-0 rounded-full", pill.dot)} aria-hidden /> <span className="sr-only truncate sm:not-sr-only">{pill.text}</span>
        </span>
        {status === "error" && <Button size="sm" variant="secondary" onClick={restart}>Retry</Button>}
      </div>
    </header>
  );
}

/* ================================================================== step rail */

function StepRail({ lab, index, passed, unlocked, goTo }: { lab: Lab; index: number; passed: string[]; unlocked: (i: number) => boolean; goTo: (i: number) => void }) {
  return (
    <nav className="shrink-0 border-b border-line bg-white px-4 py-1 sm:px-6" aria-label="Lab steps">
      <ol className="flex gap-1.5">
        {lab.steps.map((s, i) => {
          const done = passed.includes(s.id);
          return (
            <li key={s.id} className={cx("flex-1", s.stretch && "ml-2")}>
              <button onClick={() => goTo(i)} disabled={!unlocked(i)} title={`${i + 1}. ${s.title}${s.stretch ? " (optional)" : ""}${unlocked(i) ? "" : " (locked)"}`}
                aria-current={i === index ? "step" : undefined} aria-label={`Step ${i + 1}: ${s.title}${done ? ", passed" : ""}`}
                className="block w-full py-2.5 disabled:cursor-not-allowed">
                <span className={cx("block h-1.5 rounded-full transition-[background-color] duration-150", i === index ? "bg-[#3d6bff]" : done ? "bg-ink" : "bg-[#d5d8dc]")} />
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/* ================================================================== desktop split */

function SplitView({ left, right }: { left: ReactNode; right: ReactNode }) {
  const [pct, setPct] = useState(() => Number(pref.get("akada-lab-split")) || 44);
  const box = useRef<HTMLDivElement>(null);
  const clamp = (v: number) => Math.min(65, Math.max(28, v));
  const save = (v: number) => { setPct(v); pref.set("akada-lab-split", String(Math.round(v))); };

  function onDown(e: ReactPointerEvent) {
    e.preventDefault();
    const rect = box.current!.getBoundingClientRect();
    const move = (ev: PointerEvent) => save(clamp(((ev.clientX - rect.left) / rect.width) * 100));
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); document.body.style.cursor = ""; };
    document.body.style.cursor = "col-resize";
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  }

  return (
    <div ref={box} className="grid min-h-0 flex-1" style={{ gridTemplateColumns: `minmax(0,${pct}fr) 8px minmax(0,${100 - pct}fr)`, gridTemplateRows: "minmax(0,1fr)" }}>
      <div className="min-h-0 bg-white">{left}</div>
      <div role="separator" aria-orientation="vertical" aria-label="Resize panels" aria-valuenow={Math.round(pct)} aria-valuemin={28} aria-valuemax={65}
        tabIndex={0} onPointerDown={onDown}
        onKeyDown={(e) => { if (e.key === "ArrowLeft") save(clamp(pct - 2)); if (e.key === "ArrowRight") save(clamp(pct + 2)); }}
        className="group relative cursor-col-resize">
        <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-line transition-[background-color] duration-150 group-hover:bg-[#3d6bff]" aria-hidden />
        <span className="absolute left-1/2 top-1/2 h-10 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-line-strong transition-[background-color] duration-150 group-hover:bg-[#3d6bff]" aria-hidden />
      </div>
      <div className="min-h-0">{right}</div>
    </div>
  );
}

/* ================================================================== instructions */

function StepIntro({ lab, step, index, isPassed, token }: { lab: Lab; step: Step; index: number; isPassed: boolean; token: string }) {
  const Viz = step.viz === "next-word" ? NextWord : step.viz === "agent-loop" ? AgentLoop : null;
  return (
    <>
      {index === 0 && (
        <div className="mb-6 space-y-2 rounded-[14px] border border-line bg-[#f7f7f8] p-4 text-[15px] leading-relaxed text-[#5d636c]">
          <p className="text-ink">{inline(lab.intro)}</p>
          {lab.block_paste && lab.week <= 2 && <p>Type your code yourself. Pasting from outside the lab is off until week 9, because typing it is how it sticks. You can still copy from this page and from your own code.</p>}
          {lab.week === 1 && <p>The first time you open a lab, it downloads Python (about 6 MB). After that it opens faster and uses less data.</p>}
          {lab.caught_up.length > 0 && <p>You haven't finished {lab.caught_up.length === 1 ? `week ${lab.caught_up[0]}` : `weeks ${lab.caught_up.slice(0, -1).join(", ")} and ${lab.caught_up[lab.caught_up.length - 1]}`} yet, so we've filled in those parts of your agent for now. <Link to={`/learn/${token}/lab/${lab.caught_up[0]}`} reloadDocument className="font-medium text-ink underline underline-offset-2">Go back to week {lab.caught_up[0]}</Link> any time.</p>}
        </div>
      )}
      <p className="flex flex-wrap items-center gap-2 text-[14px] text-[#5d636c]">
        {step.lesson}
        {step.stretch && <span className="rounded-md border border-line-strong px-1.5 text-[13px]">Optional</span>}
        {isPassed && <span className="inline-flex items-center gap-1 text-[13px] font-medium text-[#16794a]"><Check className="h-3.5 w-3.5" aria-hidden /> Passed</span>}
      </p>
      <h1 className="mt-1 text-[26px] font-semibold leading-tight tracking-[-0.02em] sm:text-[32px]">{step.title}</h1>
      <Markdown text={step.body} className="mt-4 text-[17px] text-[#3f454d]" />
      {step.viz && <div className="mt-6">{step.viz === "tokenizer" ? <Tokenizer compact /> : Viz && <Viz />}</div>}
      <section className="mt-6 rounded-[14px] border border-line bg-[#f7f7f8] p-4 sm:p-5">
        <p className="flex items-center gap-2 text-[15px] font-medium text-ink"><Target className="h-4 w-4" aria-hidden /> {step.kind === "predict" ? "What do you think?" : step.kind === "explain" ? "In your own words" : "Your task"}</p>
        <p className="mt-1.5 text-[17px] leading-relaxed text-ink">{inline(step.task)}</p>
      </section>
    </>
  );
}

function StepHelp({ step, hintOpen, setHintOpen, showSolution, useSolution, onStuck }:
  { step: Step; hintOpen: boolean; setHintOpen: (v: boolean) => void; showSolution: boolean; useSolution: () => void; onStuck: () => void }) {
  const row = "flex min-h-12 w-full items-center gap-2.5 rounded-xl px-4 text-left text-[15px] font-medium text-ink ring-1 ring-line transition-[background-color] duration-150 hover:bg-[#f7f7f8]";
  return (
    <div className="mt-5 space-y-2">
      {step.hint && (
        <>
          <button onClick={() => setHintOpen(!hintOpen)} aria-expanded={hintOpen} className={row}><Lightbulb className="h-4 w-4" aria-hidden /> {hintOpen ? "Hide the hint" : "Show a hint"}</button>
          <Collapse open={hintOpen}><pre className="whitespace-pre-wrap rounded-xl bg-[#f7f7f8] px-4 py-3 font-mono text-[14px] leading-relaxed text-ink">{step.hint}</pre></Collapse>
        </>
      )}
      <button onClick={onStuck} className={row}><LifeBuoy className="h-4 w-4" aria-hidden /> I'm stuck</button>
      {step.solution && (showSolution
        ? <button onClick={useSolution} className={row}><Eye className="h-4 w-4" aria-hidden /> Show me the worked answer</button>
        : <p className="flex items-center gap-2 px-4 pt-1 text-[13px] text-[#5d636c]"><Lock className="h-3.5 w-3.5" aria-hidden /> The worked answer opens after 3 checks.</p>)}
    </div>
  );
}

/* ================================================================== output */

function ResultBanner({ result }: { result: Line }) {
  return (
    <div className={cx("flex items-start gap-2.5 px-4 py-3 text-[15px] font-medium text-white", result.kind === "pass" ? "bg-[#16794a]" : "bg-[#b42318]")} role="status">
      {result.kind === "pass" ? <CheckCircle2 className="mt-0.5 h-[18px] w-[18px] shrink-0" aria-hidden /> : <XCircle className="mt-0.5 h-[18px] w-[18px] shrink-0" aria-hidden />}
      <span className="min-w-0 [overflow-wrap:anywhere]">{result.text}</span>
    </div>
  );
}

function Console({ lines, running, slow, stop, clear, result, className }:
  { lines: Line[]; running: boolean; slow: boolean; stop: () => void; clear: () => void; result?: Line; className?: string }) {
  const shown = lines.filter((l) => l.kind !== "pass" && l.kind !== "fail");
  return (
    <section className={cx("flex shrink-0 flex-col bg-[#111315] text-[#e6e8eb]", className)} aria-label="Output">
      <div className="flex min-h-10 items-center justify-between border-b border-white/10 px-4">
        <p className="flex items-center gap-2 text-[13px] font-medium text-white/70"><Terminal className="h-3.5 w-3.5" aria-hidden /> Output</p>
        {running && slow ? (
          <button onClick={stop} className={cx("flex items-center gap-1.5 rounded-full bg-clay-500 px-3 py-1.5 text-xs font-semibold text-white", PRESS)}><Square className="h-3 w-3 fill-current" aria-hidden /> Stop</button>
        ) : lines.length > 0 && !running && (
          <button onClick={clear} aria-label="Clear output" className={cx("grid h-8 w-8 place-items-center rounded-full text-white/60 hover:bg-white/10 hover:text-white", PRESS)}><Trash2 className="h-3.5 w-3.5" /></button>
        )}
      </div>
      {result && !running && <ResultBanner result={result} />}
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3 font-mono text-[14px] leading-relaxed" aria-live="polite">
        {running ? <p className="flex items-center gap-2 text-white/70"><Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> Running your code{slow && ". This is taking a while. Is there a loop that never ends?"}</p>
          : shown.length === 0 && !result ? <p className="text-white/60">Press Run to see what your code does, or Check to finish the step.</p>
            : shown.map((l, i) => (
              <div key={i} className="whitespace-pre-wrap [overflow-wrap:anywhere]">
                {l.kind === "out" && l.text}
                {l.kind === "info" && <span className="text-white/70">{l.text}</span>}
                {l.kind === "error" && <div className="mt-1 rounded-lg bg-clay-500/15 px-3 py-2"><p className="text-[#ffb59a]">{l.text}</p>{l.tip && <p className="mt-1 font-sans text-[14px] text-white/80">{l.tip}</p>}</div>}
              </div>
            ))}
      </div>
    </section>
  );
}
