import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { cx } from "../ui";

// The same question in three languages, pre-split with GPT-4o's tokenizer (o200k_base) so the first view
// costs no download. Editing the text loads the real tokenizer (about 1 MB) and counts live.
const SAMPLES = [
  { key: "en", label: "English", text: "Have you eaten? I'm coming home now.",
    tokens: ["Have", " you", " eaten", "?", " I'm", " coming", " home", " now", "."] },
  { key: "pcm", label: "Pidgin", text: "You don chop? I dey come house now now.",
    tokens: ["You", " don", " chop", "?", " I", " dey", " come", " house", " now", " now", "."] },
  { key: "yo", label: "Yorùbá", text: "Ṣé o ti jẹun? Mo ń bọ̀ wálé báyìí.",
    tokens: ["Ṣ", "é", " o", " ti", " jẹ", "un", "?", " Mo", " ń", " b", "ọ", "̀", " w", "ál", "é", " bá", "y", "ì", "í", "."] },
] as const;

type Encoder = { encode: (t: string) => number[]; decode: (t: number[]) => string };
let loader: Promise<Encoder> | null = null;
const loadEncoder = () => (loader ??= import("gpt-tokenizer/encoding/o200k_base") as Promise<Encoder>);

function split(enc: Encoder, text: string) {
  return enc.encode(text).map((id) => enc.decode([id]));
}

/** How a token is drawn: leading spaces as a dot, lone accents on a dotted circle, broken bytes as a box. */
function show(token: string) {
  const t = token.replace(/�/g, "▯");
  const body = t.replace(/^ /, "");
  const lead = t.length !== body.length;
  const lone = /^\p{M}+$/u.test(body);
  return { lead, text: lone ? `◌${body}` : body.replace(/ /g, "·") };
}

export default function Tokenizer({ compact = false }: { compact?: boolean }) {
  const [sample, setSample] = useState(0);
  const [text, setText] = useState<string>(SAMPLES[0].text);
  const [tokens, setTokens] = useState<string[]>([...SAMPLES[0].tokens]);
  const [status, setStatus] = useState<"samples" | "loading" | "live" | "error">("samples");
  const encRef = useRef<Encoder | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const id = useId();

  // Re-count live text, lightly debounced so fast typing doesn't stutter on slow phones
  useEffect(() => {
    if (status !== "live" || !encRef.current) return;
    const enc = encRef.current;
    const t = setTimeout(() => setTokens(split(enc, text)), 80);
    return () => clearTimeout(t);
  }, [text, status]);

  function choose(i: number) {
    setSample(i);
    setText(SAMPLES[i].text);
    if (encRef.current) setTokens(split(encRef.current, SAMPLES[i].text));
    else setTokens([...SAMPLES[i].tokens]);
  }

  function onTabKey(e: KeyboardEvent, i: number) {
    const next = e.key === "ArrowRight" ? (i + 1) % SAMPLES.length : e.key === "ArrowLeft" ? (i + SAMPLES.length - 1) % SAMPLES.length : -1;
    if (next < 0) return;
    e.preventDefault();
    choose(next);
    tabRefs.current[next]?.focus();
  }

  function edit(value: string) {
    setText(value);
    if (encRef.current || status === "loading") return;
    setStatus("loading");
    loadEncoder()
      .then((enc) => { encRef.current = enc; setStatus("live"); })
      .catch(() => { loader = null; setStatus("error"); });
  }

  const max = Math.max(...SAMPLES.map((s) => s.tokens.length));
  const edited = text !== SAMPLES[sample].text;

  return (
    <div className="rounded-[var(--radius-panel)] border border-[var(--rule)] bg-[var(--paper)]">
      <div role="tablist" aria-label="Sample language" className="flex gap-1 border-b border-[var(--rule)] px-3 sm:px-5">
        {SAMPLES.map((s, i) => (
          <button key={s.key} ref={(el) => { tabRefs.current[i] = el; }} role="tab" type="button"
            aria-selected={i === sample && !edited} tabIndex={i === sample ? 0 : -1} aria-controls={`${id}-text`}
            onClick={() => choose(i)} onKeyDown={(e) => onTabKey(e, i)}
            className={cx("-mb-px min-h-11 border-b-2 px-3 text-[15px] font-medium transition-colors duration-[var(--dur-fast)]",
              i === sample && !edited ? "border-[var(--phase-1)] text-[var(--ink)]" : "border-transparent text-[var(--muted)] hover:text-[var(--ink)]")}>
            {s.label}
          </button>
        ))}
      </div>

      <div className="grid gap-5 p-4 sm:p-5 lg:grid-cols-[1fr_auto] lg:gap-8">
        <div className="min-w-0">
          <label htmlFor={`${id}-text`} className="sr-only">Your sentence</label>
          <textarea id={`${id}-text`} value={text} onChange={(e) => edit(e.target.value)} rows={compact ? 2 : 2} spellCheck={false}
            className="w-full resize-none rounded-[var(--radius-control)] border border-[var(--rule)] bg-[var(--paper)] px-3.5 py-3 text-[18px] leading-snug text-[var(--ink)] focus:border-[var(--phase-1)] focus:outline-none" />

          <div className="mt-4 flex min-h-[44px] flex-wrap gap-1" aria-label="Tokens" role="list">
            {tokens.map((t, i) => {
              const s = show(t);
              return (
                <span key={`${i}-${t}`} role="listitem"
                  className={cx("inline-flex items-baseline rounded-[3px] px-1.5 py-0.5 text-[17px] leading-snug text-[var(--ink)]",
                    "motion-safe:animate-[fade-in_var(--dur-fast)_ease-out]",
                    i % 2 ? "bg-[var(--phase-1-tint)]" : "bg-[var(--phase-1-wash)]")}>
                  {s.lead && <span aria-hidden className="mr-0.5 text-[var(--muted)]">·</span>}
                  {s.text}
                </span>
              );
            })}
          </div>
          <p className="mt-3 min-h-[22px] text-[14.5px] text-[var(--muted)]" aria-live="polite">
            {status === "loading" && "Loading the tokenizer (about 1 MB)…"}
            {status === "error" && "Couldn't load the tokenizer. The three samples still work."}
            {status === "samples" && "Edit the sentence to count your own."}
            {status === "live" && "Counting on your device. A dot marks a space at the start of a token."}
          </p>
        </div>

        <div className="lg:w-[150px] lg:border-l lg:border-[var(--rule)] lg:pl-8">
          <p className="tnum font-[family-name:var(--font-display)] text-[56px] font-bold leading-none text-[var(--phase-1)]" aria-live="polite" aria-atomic>
            {tokens.length}
            <span className="sr-only"> tokens</span>
          </p>
          <p className="mt-1 text-[15px] text-[var(--muted)]" aria-hidden>tokens</p>
        </div>
      </div>

      <div className="border-t border-[var(--rule)] px-4 py-4 sm:px-5">
        <p className="text-[15px] font-medium">The same question, counted</p>
        <dl className="mt-3 space-y-2">
          {SAMPLES.map((s) => (
            <div key={s.key} className="grid grid-cols-[64px_1fr_28px] items-center gap-3 text-[15px]">
              <dt className="text-[var(--muted)]">{s.label}</dt>
              <dd className="h-3 rounded-[2px] bg-[var(--wash)]">
                <span className="block h-full rounded-[2px] bg-[var(--phase-1)]" style={{ width: `${(s.tokens.length / max) * 100}%` }} />
              </dd>
              <dd className="tnum text-right font-medium">{s.tokens.length}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-[14.5px] text-[var(--muted)]">
          Counted with GPT-4o's tokenizer. Other models split text differently.
        </p>
      </div>
    </div>
  );
}
