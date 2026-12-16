import { useId, useState } from "react";
import { Button } from "../ui";

// Illustrative scores (labelled as such in the widget). The maths applied to them is the real thing:
// softmax with temperature, then a weighted random pick.
const PROMPT = "I go market buy rice, beans and";
const CANDIDATES: [string, number][] = [["garri", 2.2], ["pepper", 1.7], ["oil", 1.3], ["tomatoes", 1.0], ["plantain", 0.6]];

function softmax(t: number) {
  const exps = CANDIDATES.map(([, s]) => Math.exp(s / t));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map((e) => e / sum);
}

export default function NextWord() {
  const [temp, setTemp] = useState(1);
  const [picked, setPicked] = useState<string | null>(null);
  const id = useId();
  const probs = softmax(temp);

  function pick() {
    let r = Math.random();
    const i = probs.findIndex((p) => (r -= p) < 0);
    setPicked(CANDIDATES[i === -1 ? probs.length - 1 : i][0]);
  }

  return (
    <div className="rounded-[var(--radius-panel)] border border-[var(--rule)] p-4 sm:p-6">
      <p className="text-[20px] leading-snug">
        {PROMPT}{" "}
        <span className="inline-block min-w-[5ch] border-b-2 border-[var(--phase-1)] font-medium text-[var(--phase-1)]" aria-live="polite">
          {picked ?? " "}
        </span>
      </p>

      <dl className="mt-6 space-y-2.5">
        {CANDIDATES.map(([word], i) => (
          <div key={word} className="grid grid-cols-[84px_1fr_48px] items-center gap-3 text-[15px]">
            <dt className={word === picked ? "font-semibold" : "text-[var(--muted)]"}>{word}</dt>
            <dd className="h-4 rounded-[2px] bg-[var(--wash)]">
              <span className="block h-full rounded-[2px] bg-[var(--phase-1)] transition-[width] duration-[var(--dur)] ease-[var(--ease)]"
                style={{ width: `${probs[i] * 100}%` }} />
            </dd>
            <dd className="tnum text-right">{Math.round(probs[i] * 100)}%</dd>
          </div>
        ))}
      </dl>

      <div className="mt-6 grid gap-5 sm:grid-cols-[1fr_auto] sm:items-end">
        <div>
          <label htmlFor={`${id}-t`} className="flex justify-between text-[15px] font-medium">
            Temperature <span className="tnum text-[var(--muted)]">{temp.toFixed(1)}</span>
          </label>
          <input id={`${id}-t`} type="range" min={0.2} max={2} step={0.1} value={temp}
            onChange={(e) => setTemp(Number(e.target.value))}
            aria-valuetext={`${temp.toFixed(1)}: ${temp < 0.7 ? "plays it safe" : temp > 1.3 ? "adventurous" : "balanced"}`}
            className="mt-2 h-11 w-full accent-[var(--phase-1)]" />
          <p className="flex justify-between text-[14px] text-[var(--muted)]"><span>Plays it safe</span><span>Adventurous</span></p>
        </div>
        <div className="flex gap-2">
          <Button type="button" size="lg" onClick={pick}>Pick a word</Button>
          <Button type="button" size="lg" variant="secondary" onClick={() => setPicked(null)} disabled={!picked}>Start again</Button>
        </div>
      </div>

      <p className="mt-5 text-[14.5px] text-[var(--muted)]">
        Illustration: we made up these scores to show the idea. In week 1 you'll see a real model's.
      </p>
    </div>
  );
}
