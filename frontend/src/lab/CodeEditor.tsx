import { useEffect, useImperativeHandle, useRef } from "react";
import type { Ref } from "react";
import { EditorView, basicSetup } from "codemirror";
import { keymap } from "@codemirror/view";
import { EditorSelection, EditorState, Prec, Transaction } from "@codemirror/state";
import { indentLess, indentMore, indentWithTab, undo } from "@codemirror/commands";
import { python } from "@codemirror/lang-python";
import { indentUnit } from "@codemirror/language";
import type { PasteGuard } from "./paste";

const theme = EditorView.theme({
  // 16px on phones: anything smaller makes iPhones zoom in when you tap the editor
  "&": { height: "100%", fontSize: "var(--code-size, 14.5px)", backgroundColor: "#ffffff" },
  ".cm-scroller": { fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace", lineHeight: "1.65" },
  ".cm-content": { padding: "14px 0" },
  ".cm-gutters": { backgroundColor: "#f7f7f8", color: "#6b7178", border: "none", paddingRight: "4px" },
  ".cm-activeLineGutter": { backgroundColor: "#eef2ff", color: "#111315" },
  ".cm-activeLine": { backgroundColor: "#f7f8ff" },
  "&.cm-focused": { outline: "none" },
  ".cm-cursor": { borderLeftColor: "#111315", borderLeftWidth: "2px" },
  ".cm-selectionBackground, &.cm-focused .cm-selectionBackground, ::selection": { backgroundColor: "#dbe4ff !important" },
});

export type EditorHandle = { insert: (text: string) => void; indent: () => void; outdent: () => void; undo: () => void };
const PAIRS: Record<string, string> = { "(": ")", "[": "]", "{": "}", '"': '"', "'": "'" };

/** A Python editor. `docKey` switches documents (one per step); Ctrl/Cmd+Enter runs, Shift+Enter checks. */
export function CodeEditor({ value, docKey, onChange, onRun, onCheck, ariaLabel, guard, onBlocked, onFocusChange, grow, ref }:
  { value: string; docKey: string; onChange: (v: string) => void; onRun: () => void; onCheck: () => void; ariaLabel: string;
    guard: PasteGuard; onBlocked: () => void; onFocusChange?: (focused: boolean) => void;
    /** Be as tall as the code (phones), rather than filling the space and scrolling inside */ grow?: boolean; ref?: Ref<EditorHandle> }) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const handlers = useRef({ onChange, onRun, onCheck, guard, onBlocked, onFocusChange });
  handlers.current = { onChange, onRun, onCheck, guard, onBlocked, onFocusChange };

  useEffect(() => {
    const copied = (_: Event, v: EditorView) => {
      const { state } = v;
      const text = state.selection.ranges.map((r) => (r.empty ? state.doc.lineAt(r.head).text : state.sliceDoc(r.from, r.to))).join("\n");
      handlers.current.guard.remember(text);
      return false;
    };
    const v = new EditorView({
      parent: host.current!,
      state: EditorState.create({
        doc: value,
        extensions: [
          basicSetup, python(), theme, indentUnit.of("    "), keymap.of([indentWithTab]),
          ...(grow ? [EditorView.lineWrapping] : []),
          Prec.highest(keymap.of([
            { key: "Mod-Enter", run: () => { handlers.current.onRun(); return true; } },
            { key: "Shift-Enter", run: () => { handlers.current.onCheck(); return true; } },
          ])),
          EditorState.transactionFilter.of((tr) => {
            if (!tr.docChanged) return tr;
            const event = tr.annotation(Transaction.userEvent) ?? "";
            const pasted = event.startsWith("input.paste") || event.startsWith("input.drop");
            if (!pasted && !(event === "input" || event.startsWith("input.type"))) return tr;
            const parts: string[] = [];
            tr.changes.iterChanges((_a, _b, _c, _d, text) => { parts.push(text.toString()); });
            const text = parts.join("\n");
            const g = handlers.current.guard;
            if (pasted ? g.allows(text) : g.allowsTyped(text)) return tr;
            handlers.current.onBlocked();
            return [];
          }),
          EditorView.domEventHandlers({
            copy: copied, cut: copied,
            focus: () => { handlers.current.onFocusChange?.(true); },
            blur: () => { handlers.current.onFocusChange?.(false); },
          }),
          EditorView.updateListener.of((u) => { if (u.docChanged) handlers.current.onChange(u.state.doc.toString()); }),
          EditorView.contentAttributes.of({ "aria-label": ariaLabel, autocapitalize: "off", autocorrect: "off", spellcheck: "false" }),
        ],
      }),
    });
    view.current = v;
    return () => v.destroy();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useImperativeHandle(ref, () => ({
    insert(text) {
      const v = view.current;
      if (!v) return;
      const { from, to } = v.state.selection.main;
      const nextChar = v.state.sliceDoc(to, to + 1);
      if (from === to && nextChar === text && Object.values(PAIRS).includes(text)) {
        v.dispatch({ selection: EditorSelection.cursor(to + 1) }); // step over a bracket that's already there
      } else if (PAIRS[text]) {
        v.dispatch({ changes: [{ from, insert: text }, { from: to, insert: PAIRS[text] }], selection: EditorSelection.range(from + 1, to + 1) });
      } else {
        v.dispatch({ changes: { from, to, insert: text }, selection: EditorSelection.cursor(from + text.length), scrollIntoView: true });
      }
      v.focus();
    },
    indent() { if (view.current) { indentMore(view.current); view.current.focus(); } },
    outdent() { if (view.current) { indentLess(view.current); view.current.focus(); } },
    undo() { if (view.current) { undo(view.current); view.current.focus(); } },
  }), []);

  // Swap the document when the step changes, or when the code is replaced (reset / solution)
  useEffect(() => {
    const v = view.current;
    if (v && v.state.doc.toString() !== value) {
      v.dispatch({ changes: { from: 0, to: v.state.doc.length, insert: value } });
    }
  }, [docKey, value]);

  return <div ref={host} className={grow ? "[--code-size:16px] [&_.cm-content]:min-h-[120px]" : "h-full min-h-0 overflow-hidden [&_.cm-editor]:h-full"} />;
}
