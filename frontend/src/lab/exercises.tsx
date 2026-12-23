import { useEffect, useMemo, useRef, useState } from "react";
import type { ClipboardEvent, DragEvent, FormEvent } from "react";
import { Check, IndentDecrease, IndentIncrease, RotateCcw, Undo2, X } from "lucide-react";
import { TextArea, cx } from "../components/ui";
import type { EditorHandle } from "./CodeEditor";
import type { PasteGuard } from "./paste";

/* ------------------------------------------------------------------ paste guard for ordinary inputs */

export function guardProps(guard: PasteGuard, onBlocked: () => void) {
  const stop = (e: ClipboardEvent | DragEvent, text: string) => { if (!guard.allows(text)) { e.preventDefault(); onBlocked(); } };
  return {
    onPaste: (e: ClipboardEvent) => stop(e, e.clipboardData.getData("text/plain")),
    onDrop: (e: DragEvent) => stop(e, e.dataTransfer.getData("text/plain")),
    // Phone keyboards can paste without a paste event
    onBeforeInput: (e: FormEvent) => {
      const native = e.nativeEvent as InputEvent;
      if (native.inputType === "insertFromPaste" && !guard.allows(native.data ?? "")) { e.preventDefault(); onBlocked(); }
    },
  };
}

/* ------------------------------------------------------------------ code keys (phones) */

const KEYS = ["(", ")", '"', ":", "=", "[", "]", "{", "}", "_", ",", "."];

/** Symbols that take two or three taps on a phone keyboard. Sits above the keyboard while the editor is in use. */
export function CodeKeys({ editor }: { editor: EditorHandle | null }) {
  const key = "grid h-11 min-w-11 shrink-0 place-items-center rounded-lg border border-line-strong bg-card px-2 font-mono text-[17px] text-ink active:bg-[#e6e8eb]";
  return (
    <div className="flex gap-1.5 overflow-x-auto border-t border-line bg-[#f7f7f8] px-3 py-2 [scrollbar-width:none]" role="toolbar" aria-label="Code keys"
      onPointerDown={(e) => e.preventDefault()} /* keep the keyboard open */>
      <button type="button" className={key} aria-label="Move right (indent)" onClick={() => editor?.indent()}><IndentIncrease className="h-5 w-5" aria-hidden /></button>
      <button type="button" className={key} aria-label="Move left" onClick={() => editor?.outdent()}><IndentDecrease className="h-5 w-5" aria-hidden /></button>
      <button type="button" className={key} aria-label="Undo" onClick={() => editor?.undo()}><Undo2 className="h-5 w-5" aria-hidden /></button>
      {KEYS.map((k) => <button key={k} type="button" className={key} aria-label={`Type ${k}`} onClick={() => editor?.insert(k)}>{k}</button>)}
    </div>
  );
}

/* ------------------------------------------------------------------ fill the gaps */

const GAP = "____";

/** Read each gap's value back out of finished code. */
export function readGaps(template: string, code: string): string[] {
  const parts = template.split(GAP);
  const values: string[] = [];
  if (!code.startsWith(parts[0])) return parts.slice(1).map(() => "");
  let at = parts[0].length;
  for (let i = 1; i < parts.length; i++) {
    const end = i === parts.length - 1 ? (code.endsWith(parts[i]) ? code.length - parts[i].length : -1) : code.indexOf(parts[i], at);
    if (end < at) return parts.slice(1).map((_, j) => values[j] ?? "");
    const v = code.slice(at, end);
    values.push(v === GAP ? "" : v);
    at = end + parts[i].length;
  }
  return values;
}

export function fillGaps(template: string, values: string[]) {
  const parts = template.split(GAP);
  return parts[0] + parts.slice(1).map((p, i) => (values[i] || GAP) + p).join("");
}

export function GapsEditor({ template, code, onChange, guard, onBlocked, onEnter }:
  { template: string; code: string; onChange: (code: string) => void; guard: PasteGuard; onBlocked: () => void; onEnter: () => void }) {
  const values = readGaps(template, code);
  let n = 0;
  return (
    <div className="px-4 py-4 font-mono text-[15px] leading-[2] text-ink sm:text-[14.5px]" role="group" aria-label="Code with gaps to fill">
      {template.replace(/\n$/, "").split("\n").map((line, i) => {
        const indent = line.length - line.trimStart().length;
        // Long lines wrap under themselves, so the shape of the code stays readable on a phone
        return (
          <div key={i} className="min-h-[1.6em] whitespace-pre-wrap [overflow-wrap:anywhere]" style={{ paddingLeft: `${indent + 2}ch`, textIndent: "-2ch" }}>
            {line.trimStart().split(GAP).map((part, j) => {
              const index = j > 0 ? n++ : -1;
              const v = index >= 0 ? values[index] : "";
              return (
                <span key={j}>
                  {index >= 0 && (
                    <input value={v} aria-label={`Gap ${index + 1}`} autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false} enterKeyHint="done"
                      onChange={(e) => onChange(fillGaps(template, values.map((x, k) => (k === index ? e.target.value : x))))}
                      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); onEnter(); } }}
                      {...guardProps(guard, onBlocked)}
                      className={cx("max-w-full rounded-md border-2 px-1.5 py-0.5 indent-0 font-mono text-[16px] text-ink outline-none focus:border-[#3d6bff] focus:ring-4 focus:ring-[#3d6bff]/15 sm:text-[14.5px]",
                        v ? "border-line-strong bg-white" : "border-dashed border-[#3d6bff] bg-[#eef2ff]")}
                      style={{ width: `${Math.max(6, v.length + 2)}ch` }} />
                  )}
                  {part}
                </span>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ put the lines in order */

export function OrderLines({ lines, code, onChange }: { lines: string[]; code: string; onChange: (code: string) => void }) {
  // Which of the mixed-up lines have been placed, in order. Two identical lines are matched one each.
  const placed = useMemo(() => {
    const used = new Set<number>();
    return code.replace(/\n$/, "").split("\n").filter(Boolean).flatMap((l) => {
      const i = lines.findIndex((x, k) => x === l && !used.has(k));
      if (i < 0) return [];
      used.add(i);
      return [i];
    });
  }, [lines, code]);
  const save = (ids: number[]) => onChange(ids.length ? ids.map((i) => lines[i]).join("\n") + "\n" : "");
  const row = "flex w-full items-start gap-3 rounded-lg border px-3 py-2.5 text-left font-mono text-[14px] leading-relaxed text-ink transition-[background-color,border-color] duration-150";
  const text = (l: string) => {
    const indent = l.length - l.trimStart().length;
    return <span className="min-w-0 flex-1 whitespace-pre-wrap [overflow-wrap:anywhere]" style={{ paddingLeft: `${indent}ch` }}>{l.trimStart()}</span>;
  };
  return (
    <div className="space-y-4 p-4">
      <div>
        <div className="mb-2 flex items-center justify-between">
          <p className="text-[13px] text-[#5d636c]">Your code ({placed.length} of {lines.length} lines)</p>
          {placed.length > 0 && <button type="button" onClick={() => save([])} className="flex items-center gap-1 text-[13px] font-medium text-ink"><RotateCcw className="h-3.5 w-3.5" aria-hidden /> Start again</button>}
        </div>
        <ol className="space-y-1.5" aria-label="Your code">
          {placed.map((id, i) => (
            <li key={id}>
              <button type="button" onClick={() => save(placed.filter((x) => x !== id))} className={cx(row, "border-line-strong bg-white hover:bg-[#f7f7f8]")} aria-label={`Line ${i + 1}: ${lines[id].trim()}. Tap to take it out`}>
                <span className="w-4 shrink-0 text-right text-[#6b7178]">{i + 1}</span>{text(lines[id])}<X className="mt-1 h-3.5 w-3.5 shrink-0 text-[#6b7178]" aria-hidden />
              </button>
            </li>
          ))}
          {placed.length < lines.length && <li className="rounded-lg border border-dashed border-line-strong px-3 py-2.5 text-[14px] text-[#6b7178]">{placed.length ? "Tap the next line below" : "Tap the line that comes first"}</li>}
        </ol>
      </div>
      {placed.length < lines.length && (
        <ul className="space-y-1.5" aria-label="Lines to place">
          {lines.map((l, i) => placed.includes(i) ? null : (
            <li key={i}><button type="button" onClick={() => save([...placed, i])} className={cx(row, "border-line bg-[#f7f7f8] hover:border-[#3d6bff]")}>{text(l)}</button></li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ choose what happens */

export function Choices({ options, value, onChange, answer }: { options: string[]; value: number | null; onChange: (i: number) => void; answer?: number }) {
  return (
    <div role="radiogroup" aria-label="Choose one" className="space-y-2 p-4">
      {options.map((o, i) => {
        const right = answer === i;
        const chosen = answer === undefined && value === i;
        return (
          <button key={i} type="button" role="radio" aria-checked={right || chosen} disabled={answer !== undefined} onClick={() => onChange(i)}
            className={cx("flex min-h-12 w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-[16px] text-ink transition-[background-color,border-color] duration-150",
              right ? "border-[#16794a] bg-[#f0faf4]" : chosen ? "border-[#3d6bff] bg-[#eef2ff]" : "border-line-strong bg-white enabled:hover:border-ink-faint",
              answer !== undefined && !right && "opacity-60")}>
            <span className={cx("grid h-5 w-5 shrink-0 place-items-center rounded-full border-2", right ? "border-[#16794a] bg-[#16794a]" : chosen ? "border-[#3d6bff] bg-[#3d6bff]" : "border-line-strong")}>
              {(right || chosen) && <Check className="h-3 w-3 text-white" aria-hidden />}
            </span>
            {o}
          </button>
        );
      })}
    </div>
  );
}

/* ------------------------------------------------------------------ explain in your own words */

const EXPLAIN_MIN = 40;

export function ExplainBox({ value, onChange, guard, onBlocked }: { value: string; onChange: (v: string) => void; guard: PasteGuard; onBlocked: () => void }) {
  const left = EXPLAIN_MIN - value.trim().length;
  return (
    <div className="p-4">
      <TextArea rows={6} maxLength={3000} value={value} onChange={(e) => onChange(e.target.value)} aria-label="Your answer" {...guardProps(guard, onBlocked)}
        placeholder="Write it the way you'd explain it to a friend." />
      <p className="mt-2 text-[13px] text-[#5d636c]">{left > 0 && value ? "Keep going, a sentence or two is enough." : "There's no perfect answer. Someone on the team reads these, and any language is fine."}</p>
    </div>
  );
}

/* ------------------------------------------------------------------ the space left above a phone's keyboard */

export function useVisibleHeight() {
  const [height, setHeight] = useState<number | null>(null);
  const last = useRef(0);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const on = () => {
      if (vv.scale > 1.05) return; // zoomed in by hand: leave the layout alone
      if (Math.abs(vv.height - last.current) > 1) { last.current = vv.height; setHeight(vv.height); }
      if (vv.offsetTop > 0) window.scrollTo(0, 0); // iPhones push the page up behind the keyboard
    };
    on();
    vv.addEventListener("resize", on);
    vv.addEventListener("scroll", on);
    return () => { vv.removeEventListener("resize", on); vv.removeEventListener("scroll", on); };
  }, []);
  return height;
}
