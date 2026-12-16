import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Button, cx } from "../ui";

// A sample run we wrote to show the steps (labelled in the widget).
const NODES = ["Customer", "Model", "Tool", "Reply"] as const;
type Node = (typeof NODES)[number];

const STEPS: { at: Node; title: string; body: string; code?: string }[] = [
  { at: "Customer", title: "A message comes in",
    body: "A customer writes to the shop.", code: "How much is the size 42 sneaker? You get am for black?" },
  { at: "Model", title: "The model decides it needs facts",
    body: "It doesn't know the shop's prices, so instead of guessing it asks to use a tool you gave it.",
    code: 'get_product(name="sneaker", size=42)' },
  { at: "Tool", title: "Your Python function runs",
    body: "The tool is an ordinary function you wrote. It looks the product up and returns what it found.",
    code: '{"price": 18500, "colours": ["white", "black"], "in_stock": 3}' },
  { at: "Model", title: "The result goes back to the model",
    body: "The model reads the result and decides it now has enough to answer. If it didn't, it could call another tool." },
  { at: "Reply", title: "The agent answers",
    body: "The reply uses the real price and stock, not a guess.", code: "It's ₦18,500. Yes, we have it in black, 3 left." },
];

export default function AgentLoop() {
  const [i, setI] = useState(0);
  const step = STEPS[i];

  return (
    <div className="rounded-[var(--radius-panel)] border border-[var(--rule)] p-4 sm:p-6">
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr] sm:items-center" aria-label="The agent loop">
        {NODES.map((n, k) => (
          <li key={n} className="contents">
            <span aria-current={step.at === n ? "step" : undefined}
              className={cx("flex min-h-12 items-center justify-center rounded-[var(--radius-control)] border px-3 text-center text-[15px] font-medium transition-colors duration-[var(--dur)]",
                step.at === n ? "border-[var(--phase-2)] bg-[var(--phase-2)] text-white" : "border-[var(--rule)] text-[var(--muted)]")}>
              {n}
            </span>
            {k < NODES.length - 1 && (
              <ArrowRight aria-hidden className={cx("hidden h-4 w-4 justify-self-center sm:block", k === 1 ? "text-[var(--phase-2)]" : "text-[var(--muted)]")} />
            )}
          </li>
        ))}
      </ol>
      <p className="mt-2 text-[14px] text-[var(--muted)] sm:text-center">Model and tool can go back and forth as many times as the task needs.</p>

      <div className="mt-6 min-h-[168px] rounded-[var(--radius-control)] bg-[var(--phase-2-wash)] p-4 sm:p-5" aria-live="polite">
        <p className="text-[14.5px] text-[var(--phase-2)]">Step {i + 1} of {STEPS.length}</p>
        <h4 className="mt-1 font-[family-name:var(--font-display)] text-[20px] font-semibold">{step.title}</h4>
        <p className="mt-1.5">{step.body}</p>
        {step.code && (
          <p className="mt-3 break-words rounded-[var(--radius-control)] bg-white px-3 py-2 font-mono text-[14.5px]">{step.code}</p>
        )}
      </div>

      <div className="mt-5 flex items-center justify-between gap-3">
        <Button type="button" variant="secondary" size="lg" onClick={() => setI(i - 1)} disabled={i === 0}>Back</Button>
        <Button type="button" size="lg" onClick={() => setI(i === STEPS.length - 1 ? 0 : i + 1)}>
          {i === STEPS.length - 1 ? "Watch again" : "Next step"}
        </Button>
      </div>

      <p className="mt-5 text-[14.5px] text-[var(--muted)]">
        A sample run we wrote to show the steps. In week 4 you build one that runs for real.
      </p>
    </div>
  );
}
