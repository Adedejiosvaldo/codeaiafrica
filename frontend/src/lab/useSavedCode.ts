import { useCallback, useEffect, useRef, useState } from "react";

export type SavedCode = Record<string, { draft: string; passed: string; fails: number; updated_at: string }>;
type Local = { code: string; at: number };

const storage = {
  get(key: string): Local | null { try { return JSON.parse(localStorage.getItem(key) ?? "null"); } catch { return null; } },
  set(key: string, v: Local) { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* private mode, or full */ } },
};

/**
 * Each step's work. It's kept on this device at once, and saved to the learner's account shortly after they stop
 * typing. When both have a copy (another phone, or a lost connection), the newest wins.
 */
export function useSavedCode(token: string, week: number, starters: Record<string, string>, saved: SavedCode) {
  const key = (id: string) => `akada2-${token}-w${week}-${id}`;
  const [codes, setCodes] = useState<Record<string, string>>(() => Object.fromEntries(Object.entries(starters).map(([id, starter]) => {
    const local = storage.get(key(id));
    const server = saved[id];
    if (local && (!server || local.at > new Date(server.updated_at).getTime())) return [id, local.code];
    return [id, server?.draft || server?.passed || starter];
  })));
  const [state, setState] = useState<"saved" | "saving" | "offline">("saved");
  const waiting = useRef(new Map<string, string>());
  const timer = useRef<number | undefined>(undefined);

  const flush = useCallback(async (leaving = false) => {
    window.clearTimeout(timer.current);
    const batch = [...waiting.current];
    if (!batch.length) return;
    waiting.current.clear();
    const results = await Promise.all(batch.map(async ([id, code]) => {
      try {
        const r = await fetch(`/api/learner/${token}/labs/${week}/steps/${id}/code`, {
          method: "PUT", keepalive: leaving, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }),
        });
        if (r.ok || (r.status >= 400 && r.status < 500 && r.status !== 429)) return r.ok;
      } catch { /* no connection */ }
      if (!waiting.current.has(id)) waiting.current.set(id, code); // keep it for the next try, unless there's newer work
      return false;
    }));
    setState(results.every(Boolean) ? "saved" : "offline");
    if (waiting.current.size && !leaving) timer.current = window.setTimeout(() => void flush(), 15_000);
  }, [token, week]);

  useEffect(() => {
    const leave = () => { if (document.visibilityState === "hidden") void flush(true); };
    const back = () => void flush();
    document.addEventListener("visibilitychange", leave);
    window.addEventListener("online", back);
    return () => { document.removeEventListener("visibilitychange", leave); window.removeEventListener("online", back); void flush(true); };
  }, [flush]);

  const setCode = (id: string, code: string) => {
    setCodes((c) => ({ ...c, [id]: code }));
    storage.set(key(id), { code, at: Date.now() });
    waiting.current.set(id, code);
    setState((s) => (s === "offline" ? s : "saving"));
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void flush(), 1500);
  };
  /** The server just stored this exact version some other way (a passed or failed check). */
  const stored = (id: string) => { waiting.current.delete(id); if (!waiting.current.size) setState("saved"); };
  return { codes, setCode, state, stored };
}
