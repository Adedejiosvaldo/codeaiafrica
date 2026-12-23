import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { ArrowRight, Check, ChevronDown, Download, Lock, RotateCcw, Send } from "lucide-react";
import { useLearner } from "../../components/LearnerLayout";
import { ThemePicker } from "../../components/ThemePicker";
import type { ThemeOption } from "../../components/ThemePicker";
import { AButton, Button, Card, ErrorState, LinkButton, PageLoader, TextInput, cx, useToast } from "../../components/ui";
import { useApi } from "../../lib/useApi";
import { usePython } from "../../lab/usePython";

type Piece = { name: string; week: number; step: string; code: string; mine: boolean };
type Agent = {
  name: string; theme: string; theme_label: string; themes: ThemeOption[]; can_change_theme: boolean;
  abilities: { week: number; text: string; unlocked: boolean }[]; pieces: Piece[]; built_up_to: number;
  entry: "reply" | "talk" | "run_agent" | null; setup: string; example: string; download_ready: boolean;
};

export default function AgentPage() {
  const { data: home, token, reload: reloadHome } = useLearner();
  const { data, error, reload } = useApi<Agent>(`/learner/${token}/agent`);
  if (error && !data) return <ErrorState message={error.message} />;
  if (!data) return <PageLoader />;
  const base = `/learn/${token}`;
  const count = data.abilities.filter((a) => a.unlocked).length;
  const next = home.weeks.find((w) => w.interactive && !w.done);

  return (
    <div>
      <p className="text-[15px] text-[#5d636c]">{data.theme_label}</p>
      <h1 className="text-[34px] font-semibold leading-[1.05] tracking-[-0.04em] sm:text-[44px]">{data.name || "Your agent"}</h1>
      <p className="mt-2 max-w-[38em] text-[17px] text-[#5d636c]">
        {data.entry ? `${count} of 9 abilities so far. You wrote this. Every lab adds something new.` : "This is where your agent will live. You'll give it a name and a voice in week 1."}
      </p>

      {data.entry ? (
        <div className="mt-8 grid gap-6 lg:grid-cols-[1.5fr_1fr] lg:items-start">
          <AgentChat key={data.setup} agent={data} token={token} />
          <Abilities agent={data} base={base} />
        </div>
      ) : (
        <div className="mt-8 space-y-6">
          <Card className="p-5 sm:p-6">
            <h2 className="text-xl font-medium">What will it do?</h2>
            <div className="mt-4"><ThemePicker themes={data.themes} value={data.theme} token={token} onChosen={() => { reload(); reloadHome(); }} /></div>
            <LinkButton to={`${base}/lab/1`} size="lg" className="mt-5">Start week 1 <ArrowRight className="h-4 w-4" aria-hidden /></LinkButton>
          </Card>
          <Abilities agent={data} base={base} />
        </div>
      )}

      {data.download_ready && (
        <Card className="mt-6 p-5 sm:flex sm:items-center sm:justify-between sm:gap-6 sm:p-6">
          <div>
            <h2 className="text-xl font-medium">Take it home</h2>
            <p className="mt-1 text-[16px] text-[#5d636c]">Your code, your data, a web page and a Telegram version, ready to run on your own key.</p>
          </div>
          <AButton href={`/api/learner/${token}/agent/download`} size="lg" className="mt-4 shrink-0 sm:mt-0"><Download className="h-4 w-4" aria-hidden /> Download my agent</AButton>
        </Card>
      )}

      {data.pieces.length > 0 && (
        <section className="mt-10">
          <h2 className="text-2xl font-medium tracking-[-0.02em]">The code</h2>
          <p className="mt-1 text-[16px] text-[#5d636c]">Everything your agent runs. Improve a piece by opening its week again.</p>
          <div className="mt-4 divide-y divide-line rounded-[14px] border border-line bg-white">
            {data.pieces.map((p) => (
              <details key={p.name} className="group">
                <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
                  <span className="min-w-0 flex-1 font-mono text-[15px] [overflow-wrap:anywhere]">{p.name}</span>
                  <span className="text-[13px] text-[#5d636c]">Week {p.week}{p.mine ? "" : ", filled in for you"}</span>
                  <ChevronDown className="h-4 w-4 shrink-0 transition-transform duration-150 group-open:rotate-180" aria-hidden />
                </summary>
                <pre className="overflow-x-auto border-t border-line bg-[#f7f7f8] px-4 py-3 font-mono text-[13.5px] leading-relaxed"><code>{p.code}</code></pre>
              </details>
            ))}
          </div>
        </section>
      )}

      {data.entry && data.can_change_theme && (
        <section className="mt-10">
          <h2 className="text-2xl font-medium tracking-[-0.02em]">Change its job</h2>
          <p className="mb-4 mt-1 text-[16px] text-[#5d636c]">You can switch until you start week 3. After that, your code depends on it.</p>
          <ThemePicker themes={data.themes} value={data.theme} token={token} onChosen={() => { reload(); reloadHome(); }} />
        </section>
      )}
      {next && data.entry && <p className="mt-10 text-[16px]"><LinkButton to={`${base}/lab/${next.week}`} size="lg">Build the next ability <ArrowRight className="h-4 w-4" aria-hidden /></LinkButton></p>}
    </div>
  );
}

function Abilities({ agent, base }: { agent: Agent; base: string }) {
  return (
    <Card className="p-5 sm:p-6">
      <h2 className="text-xl font-medium">What it can do</h2>
      <ol className="mt-3 space-y-1">
        {agent.abilities.map((a) => (
          <li key={a.week}>
            <LinkRow to={`${base}/week/${a.week}`}>
              <span className={cx("mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full", a.unlocked ? "bg-ink text-white" : "border border-line-strong text-[#6b7178]")}>
                {a.unlocked ? <Check className="h-3.5 w-3.5" aria-label="Done" /> : <Lock className="h-3 w-3" aria-label="Not yet" />}
              </span>
              <span className="min-w-0">
                <span className={cx("block text-[16px] leading-snug", !a.unlocked && "text-[#5d636c]")}>{a.text}</span>
                <span className="text-[13px] text-[#6b7178]">Week {a.week}</span>
              </span>
            </LinkRow>
          </li>
        ))}
      </ol>
    </Card>
  );
}

function LinkRow({ to, children }: { to: string; children: React.ReactNode }) {
  return <LinkButton to={to} variant="ghost" static className="!flex !h-auto w-full !items-start !justify-start gap-3 !whitespace-normal !px-2 !py-2 text-left !font-normal !text-ink">{children}</LinkButton>;
}

/* ------------------------------------------------------------------ chat with it */

type Turn = { from: "you" | "agent" | "note"; text: string; log?: string[]; wants?: { name: string; inputs: string } };

// Runs one turn with the learner's own code. If a risky tool was refused, the same question can be run again with approval;
// the memory is put back first, so the agent doesn't see the refusal.
const TURN = String.raw`
import inspect as _inspect, json as _json
_mem = [{"role": "system", "content": PERSONA}]
_before = None

def _agent_turn(entry, text, allow):
    global _mem, _before
    if allow and _before is not None:
        _mem = [dict(m) for m in _before]
    _before = [dict(m) for m in _mem]
    log, wants = [], []
    def approve(name, inputs):
        if allow:
            return True
        wants.append({"name": name, "inputs": inputs})
        return False
    if entry == "run_agent":
        known = _inspect.signature(run_agent).parameters
        extra = {k: v for k, v in {"log": log, "approve": approve}.items() if k in known}
        if "messages" in known:
            _mem = [_mem[0]] + _mem[1:][-20:]
            while len(_mem) > 1 and _mem[1]["role"] != "user":
                _mem.pop(1)
            extra["messages"] = _mem
        answer = run_agent(text, **extra)
    elif entry == "talk":
        answer = talk(_mem, text)
    else:
        answer = reply(text)
    print("\x1e" + _json.dumps({"answer": str(answer or ""), "log": [str(x) for x in log], "wants": wants[:1]}))
`;

function AgentChat({ agent, token }: { agent: Agent; token: string }) {
  const toast = useToast();
  const name = agent.name || "Your agent";
  const restore = useCallback(() => [agent.setup, TURN], [agent.setup]);
  const py = usePython(restore, `/api/learner/${token}`);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const running = py.status === "running";
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight }); }, [turns, running]);

  async function send(message: string, allow = false) {
    if (py.status !== "ready" || !message.trim()) return;
    if (!allow) { setTurns((t) => [...t, { from: "you", text: message }]); setText(""); }
    const r = await py.run(`_agent_turn(${JSON.stringify(agent.entry)}, ${JSON.stringify(message)}, ${allow ? "True" : "False"})`);
    if (!r) { toast("Stopped"); return; }
    if (r.error) {
      const plain = r.error.message.replace(/^AIError: /, "");
      setTurns((t) => [...t, { from: "note", text: plain === r.error!.message ? `Your agent's code hit a problem: ${plain}` : plain }]);
      return;
    }
    const out = JSON.parse(r.output.slice(r.output.lastIndexOf("\x1e") + 1)) as { answer: string; log: string[]; wants: { name: string; inputs: string }[] };
    setTurns((t) => [...t, { from: "agent", text: out.answer || "(It replied with nothing.)", log: out.log, wants: out.wants[0] }]);
  }

  const lastAsked = [...turns].reverse().find((t) => t.from === "you")?.text ?? "";

  return (
    <Card className="flex h-[min(620px,75dvh)] flex-col overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-2.5">
        <p className="font-medium">Chat with {name}</p>
        {turns.length > 0 && <Button size="sm" variant="ghost" onClick={() => { setTurns([]); void py.restart(); }}><RotateCcw className="h-4 w-4" aria-hidden /> New chat</Button>}
      </div>
      <div ref={list} className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4" role="log" aria-live="polite">
        {turns.length === 0 && (
          <div className="grid h-full place-content-center gap-3 text-center">
            <p className="text-[16px] text-[#5d636c]">This runs the code you wrote. Say hello.</p>
            <Button variant="secondary" className="mx-auto !h-auto !whitespace-normal py-2.5" disabled={py.status !== "ready"} onClick={() => send(agent.example)}>{agent.example}</Button>
          </div>
        )}
        {turns.map((t, i) => t.from === "you" ? (
          <p key={i} className="ml-auto w-fit max-w-[85%] whitespace-pre-wrap rounded-[14px] rounded-br-[4px] bg-ink px-4 py-2.5 text-[16px] text-white [overflow-wrap:anywhere]">{t.text}</p>
        ) : t.from === "note" ? <p key={i} className="rounded-[10px] border border-[#e4b7a4] bg-[#fdf5f1] px-4 py-3 text-[15px] text-[#8f3a1a]">{t.text}</p> : (
          <div key={i} className="max-w-[92%] space-y-2">
            <p className="w-fit whitespace-pre-wrap rounded-[14px] rounded-bl-[4px] border border-line bg-[#f7f7f8] px-4 py-2.5 text-[16px] [overflow-wrap:anywhere]">{t.text}</p>
            {t.wants && i === turns.length - 1 && (
              <div className="rounded-[14px] border border-ink p-4">
                <p className="text-[15px]">{name} wanted to run <code className="font-mono">{t.wants.name}</code> with <code className="font-mono [overflow-wrap:anywhere]">{t.wants.inputs}</code>. Your code blocked it, because it needs your approval.</p>
                <Button size="sm" className="mt-3" disabled={running} onClick={() => send(lastAsked, true)}>Allow it this time</Button>
              </div>
            )}
            {!!t.log?.length && (
              <details className="text-[13px] text-[#5d636c]"><summary className="cursor-pointer py-1">See the log ({t.log.length})</summary>
                <ol className="mt-1 list-decimal space-y-1 pl-5 font-mono [overflow-wrap:anywhere]">{t.log.map((l, k) => <li key={k}>{l}</li>)}</ol></details>
            )}
          </div>
        ))}
        {running && <p className="text-[15px] text-[#5d636c]" role="status">{name} is thinking</p>}
      </div>
      <form onSubmit={(e: FormEvent) => { e.preventDefault(); void send(text); }} className="flex gap-2 border-t border-line p-3">
        <TextInput value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} aria-label={`Message ${name}`} autoComplete="off"
          placeholder={py.status === "loading" ? `${py.detail}, one moment` : py.status === "error" ? "Python couldn't start. Reload the page" : "Type a message"} />
        <Button type="submit" size="lg" aria-label="Send" disabled={py.status !== "ready" || !text.trim()} className="!px-4"><Send className="h-5 w-5" aria-hidden /></Button>
      </form>
    </Card>
  );
}
