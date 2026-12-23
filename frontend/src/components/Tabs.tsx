import { createContext, useContext, useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { cx } from "./ui";

export type Tab = { key: string; label: string; count?: number; /** other names old links use for this tab */ also?: string[]; content: () => ReactNode };
const Inside = createContext(false);
/** True inside a tab, where the page title is already on screen. */
export const useInsideTab = () => useContext(Inside);

/** Tabs kept in the address (?tab=), so they can be linked to and the back button works. */
export function Tabs({ tabs, label }: { tabs: Tab[]; label: string }) {
  const [params, setParams] = useSearchParams();
  const wanted = params.get("tab") ?? tabs[0].key;
  const current = tabs.find((t) => t.key === wanted || t.also?.includes(wanted)) ?? tabs[0];
  // On a phone the row is wider than the screen, so bring the open tab into view (sideways only)
  const row = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = row.current, tab = nav?.querySelector<HTMLElement>("[aria-current]");
    if (nav && tab) nav.scrollLeft += tab.getBoundingClientRect().left - nav.getBoundingClientRect().left - (nav.clientWidth - tab.offsetWidth) / 2;
  }, [current.key, tabs.length]);
  return (
    <>
      <nav ref={row} aria-label={label} className="-mx-4 mb-6 flex gap-1 overflow-x-auto border-b border-line px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
        {tabs.map((t) => (
          <button key={t.key} type="button" aria-current={t === current ? "page" : undefined} onClick={() => setParams(t === tabs[0] ? {} : { tab: t.key })}
            className={cx("-mb-px flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-3 text-[15px] font-medium transition-[color,border-color] duration-150",
              t === current ? "border-brand-600 text-ink" : "border-transparent text-ink-soft hover:text-ink")}>
            {t.label}
            {!!t.count && <span className="rounded-full bg-brand-50 px-1.5 text-xs font-semibold tabular-nums text-brand-700">{t.count}</span>}
          </button>
        ))}
      </nav>
      <Inside.Provider value={true}><div key={current.key}>{current.content()}</div></Inside.Provider>
    </>
  );
}
