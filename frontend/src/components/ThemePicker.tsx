import { useState } from "react";
import { BookOpen, Check, Store, Wallet } from "lucide-react";
import { ApiError, api } from "../lib/api";
import { cx, useToast } from "./ui";

export type ThemeOption = { id: string; label: string; blurb: string; agent_name: string };
const ICONS: Record<string, typeof Store> = { shop: Store, study: BookOpen, money: Wallet };

/** What the learner's agent will do. They can switch until week 3, when their code starts to depend on it. */
export function ThemePicker({ themes, value, token, onChosen }: { themes: ThemeOption[]; value: string; token: string; onChosen: (id: string) => void }) {
  const toast = useToast();
  const [busy, setBusy] = useState("");
  async function choose(id: string) {
    setBusy(id);
    try {
      await api.put(`/learner/${token}/agent`, { theme: id });
      onChosen(id);
    } catch (e) { toast((e as ApiError).message, "error"); } finally { setBusy(""); }
  }
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {themes.map((t) => {
        const Icon = ICONS[t.id] ?? Store;
        const on = value === t.id;
        return (
          <button key={t.id} type="button" onClick={() => choose(t.id)} disabled={!!busy} aria-pressed={on}
            className={cx("flex items-start gap-3 rounded-[14px] border bg-white p-4 text-left transition-[border-color,background-color] duration-150 hover:border-ink disabled:opacity-60 sm:flex-col",
              on ? "border-ink" : "border-line-strong")}>
            <Icon className="mt-0.5 h-6 w-6 shrink-0 text-ink" aria-hidden />
            <span className="min-w-0">
              <span className="flex items-center gap-1.5 text-[17px] font-semibold">{t.label}{on && <Check className="h-4 w-4 text-[#16794a]" aria-label="chosen" />}</span>
              <span className="mt-0.5 block text-[15px] text-[#5d636c]">{t.blurb}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
