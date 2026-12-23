import { Children, createContext, isValidElement, useCallback, useContext, useId, useState } from "react";
import type { AnchorHTMLAttributes, ButtonHTMLAttributes, HTMLAttributes, InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";
import { Link } from "react-router-dom";
import type { LinkProps } from "react-router-dom";
import { AlertCircle, Check, CheckCircle2, Loader2, X } from "lucide-react";
import type { Status } from "../lib/types";
import { STATUS } from "../lib/labels";

export function cx(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(" ");
}

/* ------------------------------------------------------------------ brand */

/**
 * The Akada mark: a lowercase "a" over a two-part underline, and the wordmark underlined the same way.
 * The split is where GPT-4o's tokenizer splits the name: "ak" | "ada" (2:3). See docs/design/brand.md.
 */
export function Logo({ className = "", light = false, descriptor = "Labs" }: { className?: string; light?: boolean; descriptor?: string }) {
  const gid = `akada-g${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const fg = light ? "#111315" : "#ffffff";
  return (
    <span className={cx("inline-flex items-center gap-2 whitespace-nowrap text-[20px] leading-none", className)}>
      <svg viewBox="0 0 64 64" className="h-7 w-7 shrink-0" aria-hidden>
        <defs>
          <linearGradient id={gid} gradientUnits="userSpaceOnUse" x1="14" x2="50" y1="0" y2="0">
            <stop offset="0" stopColor="#f6c453" /><stop offset=".55" stopColor="#ff8a5c" /><stop offset="1" stopColor="#3d6bff" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill={light ? "#ffffff" : "#111315"} />
        <circle cx="29.5" cy="29" r="9.5" fill="none" stroke={fg} strokeWidth="5.5" />
        <rect x="36.5" y="16.5" width="5.5" height="22" rx="2.75" fill={fg} />
        <rect x="14" y="45" width="13" height="5" rx="2.5" fill={`url(#${gid})`} />
        <rect x="30" y="45" width="20" height="5" rx="2.5" fill={`url(#${gid})`} />
      </svg>
      <span className={cx("font-sans font-semibold tracking-[-0.05em]", light ? "text-white" : "text-[#111315]")}>
        <span className="akada-t akada-t1">ak</span><span className="akada-t akada-t2">ada</span>
        {descriptor && <span className={cx("ml-[0.22em] font-normal tracking-[-0.03em]", light ? "text-white/60" : "text-[#6b7178]")}>{descriptor}</span>}
      </span>
    </span>
  );
}

/* ------------------------------------------------------------------ buttons */

type Variant = "primary" | "secondary" | "ghost" | "danger" | "sun";
type Size = "sm" | "md" | "lg";
const VARIANTS: Record<Variant, string> = {
  primary: "bg-brand-700 text-white hover:bg-brand-600 shadow-soft disabled:bg-brand-700/50",
  sun: "bg-sun-300 text-brand-900 hover:bg-sun-500 shadow-soft",
  secondary: "bg-card text-ink border border-line-strong hover:border-ink-faint hover:bg-paper",
  ghost: "text-ink-soft hover:bg-ink/5 hover:text-ink",
  danger: "bg-clay-500 text-white hover:bg-clay-700",
};
// Horizontal padding per size, and 2px less on the side that holds an icon (optical alignment)
const SIZES: Record<Size, { base: string; x: string; iconStart: string; iconEnd: string }> = {
  sm: { base: "h-8 text-sm gap-1.5", x: "px-3", iconStart: "pl-2.5", iconEnd: "pr-2.5" },
  md: { base: "h-10 text-[15px] gap-2", x: "px-4", iconStart: "pl-3.5", iconEnd: "pr-3.5" },
  lg: { base: "h-12 text-base gap-2", x: "px-6", iconStart: "pl-[22px]", iconEnd: "pr-[22px]" },
};

/** Which ends of a button's content are icons (elements) rather than text. */
function iconSides(children: ReactNode, leading = false) {
  const parts = Children.toArray(children).filter((c) => !(typeof c === "string" && !c.trim()));
  return {
    start: leading || (parts.length > 0 && isValidElement(parts[0])),
    end: parts.length > 1 && isValidElement(parts[parts.length - 1]),
  };
}

// Press feedback: scale to 0.96 over 150ms ease-out, never when disabled, only without reduced motion
export const PRESS = "motion-safe:enabled:active:scale-[0.96]";
const PRESS_LINK = "motion-safe:active:scale-[0.96]";

function buttonClass(variant: Variant, size: Size, children: ReactNode, opts: { link?: boolean; isStatic?: boolean; leading?: boolean; className?: string }) {
  const s = SIZES[size];
  const icon = iconSides(children, opts.leading);
  return cx(
    "inline-flex items-center justify-center rounded-full font-semibold whitespace-nowrap",
    "transition-[color,background-color,border-color,box-shadow,scale] duration-150 ease-out",
    "disabled:cursor-not-allowed disabled:opacity-60",
    !opts.isStatic && (opts.link ? PRESS_LINK : PRESS),
    VARIANTS[variant], s.base, s.x, icon.start && s.iconStart, icon.end && s.iconEnd, opts.className,
  );
}

type Common = { variant?: Variant; size?: Size; /** Turn off the press animation */ static?: boolean };

export function Button({ variant = "primary", size = "md", loading, static: isStatic, children, className, disabled, ...rest }:
  ButtonHTMLAttributes<HTMLButtonElement> & Common & { loading?: boolean }) {
  return (
    <button {...rest} disabled={loading || disabled}
      className={buttonClass(variant, size, children, { isStatic, leading: loading, className })}>
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

export function LinkButton({ variant = "primary", size = "md", static: isStatic, className, children, ...rest }: LinkProps & Common) {
  return <Link {...rest} className={buttonClass(variant, size, children as ReactNode, { link: true, isStatic, className })}>{children}</Link>;
}

export function AButton({ variant = "primary", size = "md", static: isStatic, className, children, ...rest }:
  AnchorHTMLAttributes<HTMLAnchorElement> & Common) {
  return <a {...rest} className={buttonClass(variant, size, children, { link: true, isStatic, className })}>{children}</a>;
}

/* ------------------------------------------------------------------ surfaces */

export function Card({ className, children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx("rounded-2xl border border-transparent bg-card shadow-soft", className)} {...rest}>{children}</div>;
}

export function Badge({ tone = "neutral", children, className }:
  { tone?: "neutral" | "brand" | "good" | "sun" | "clay" | "ink"; children: ReactNode; className?: string }) {
  const tones = {
    neutral: "bg-ink/5 text-ink-soft",
    brand: "bg-brand-50 text-brand-700 ring-1 ring-brand-100",
    good: "bg-good-50 text-good-600 ring-1 ring-good-600/20",
    sun: "bg-sun-100 text-[#7a5300] ring-1 ring-sun-300/40",
    clay: "bg-clay-50 text-clay-700 ring-1 ring-clay-500/15",
    ink: "bg-ink text-white",
  };
  return (
    <span className={cx("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold", tones[tone], className)}>
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: Status }) {
  const tone = { pending: "neutral", accepted: "good", waitlisted: "sun", rejected: "clay" } as const;
  return <Badge tone={tone[status]}>{STATUS[status]}</Badge>;
}

/* ------------------------------------------------------------------ forms */

export function Field({ label, hint, error, children, htmlFor, optional }:
  { label: ReactNode; hint?: ReactNode; error?: string; children: ReactNode; htmlFor?: string; optional?: boolean }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-[15px] font-semibold text-ink">
        {label}
        {optional && <span className="ml-1.5 font-normal text-ink-faint">(optional)</span>}
      </label>
      {hint && <p className="text-sm text-ink-soft">{hint}</p>}
      {children}
      {error && (
        <p className="flex items-center gap-1.5 text-sm font-medium text-clay-700" role="alert">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden /> {error}
        </p>
      )}
    </div>
  );
}

const inputBase =
  "w-full rounded-xl border bg-card px-3.5 text-[16px] text-ink placeholder:text-ink-faint transition-colors " +
  "focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-500/15";

export function TextInput({ invalid, className, ...rest }: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return <input className={cx(inputBase, "h-12", invalid ? "border-clay-500" : "border-line-strong", className)}
    aria-invalid={invalid || undefined} {...rest} />;
}

export function TextArea({ invalid, className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }) {
  return <textarea className={cx(inputBase, "py-3 leading-relaxed", invalid ? "border-clay-500" : "border-line-strong", className)}
    aria-invalid={invalid || undefined} {...rest} />;
}

export function ChoiceGroup<T extends string>({ name, value, options, onChange, columns = 1, invalid }:
  { name: string; value: T | ""; options: { value: T; label: string; hint?: string }[]; onChange: (v: T) => void;
    columns?: 1 | 2; invalid?: boolean }) {
  return (
    <div role="radiogroup" className={cx("grid gap-2", columns === 2 && "sm:grid-cols-2")}>
      {options.map((o) => {
        const checked = value === o.value;
        return (
          <label key={o.value}
            className={cx(
              "flex cursor-pointer items-center gap-3 rounded-xl border bg-card px-4 py-3 transition-[border-color,background-color,box-shadow] duration-150 ease-out",
              checked ? "border-brand-500 bg-brand-50/60 ring-4 ring-brand-500/10"
                : invalid ? "border-clay-500/60 hover:border-clay-500" : "border-line-strong hover:border-ink-faint",
            )}>
            <input type="radio" name={name} value={o.value} checked={checked} onChange={() => onChange(o.value)}
              className="sr-only" />
            <span className={cx("grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 transition-[border-color,background-color] duration-150 ease-out",
              checked ? "border-brand-600 bg-brand-600" : "border-line-strong")}>
              {checked && <Check className="h-3 w-3 text-white" aria-hidden />}
            </span>
            <span className="min-w-0">
              <span className="block text-[15px] font-medium text-ink">{o.label}</span>
              {o.hint && <span className="block text-sm text-ink-soft">{o.hint}</span>}
            </span>
          </label>
        );
      })}
    </div>
  );
}

export function Toggle({ checked, onChange, label, hint }:
  { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-6">
      <span>
        <span className="block font-semibold text-ink">{label}</span>
        {hint && <span className="block text-sm text-ink-soft">{hint}</span>}
      </span>
      <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
        className={cx("relative mt-0.5 h-7 w-12 shrink-0 rounded-full transition-[background-color] duration-150 ease-out",
          checked ? "bg-brand-600" : "bg-line-strong")}>
        <span className={cx("absolute top-1 left-1 h-5 w-5 rounded-full bg-white shadow motion-safe:transition-[translate] motion-safe:duration-150 motion-safe:ease-out",
          checked && "translate-x-5")} />
      </button>
    </label>
  );
}

/* ------------------------------------------------------------------ states */

export function Spinner({ className = "h-5 w-5" }: { className?: string }) {
  return <Loader2 className={cx("animate-spin text-brand-600", className)} aria-label="Loading" />;
}

export function PageLoader() {
  return <div className="grid min-h-[40vh] place-items-center"><Spinner className="h-7 w-7" /></div>;
}

export function ErrorState({ message, action }: { message: string; action?: ReactNode }) {
  return (
    <div className="mx-auto grid max-w-md place-items-center gap-3 py-16 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-full bg-clay-50 text-clay-500">
        <AlertCircle className="h-6 w-6" aria-hidden />
      </span>
      <p className="text-ink-soft">{message}</p>
      {action}
    </div>
  );
}

export function EmptyState({ icon, title, children }: { icon: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="grid place-items-center gap-2 px-6 py-14 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-600">{icon}</span>
      <p className="font-display text-lg font-semibold">{title}</p>
      {children && <div className="max-w-sm text-sm text-ink-soft">{children}</div>}
    </div>
  );
}

export function ProgressRing({ value, max, size = 120, stroke = 10, children }:
  { value: number; max: number; size?: number; stroke?: number; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.min(1, max ? value / max : 0);
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={stroke}
          className="text-brand-100" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={stroke}
          strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct)}
          className="text-brand-600 motion-safe:transition-[stroke-dashoffset] motion-safe:duration-700 motion-safe:ease-out" />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ toasts */

type Toast = { id: number; message: string; tone: "ok" | "error" };
const ToastContext = createContext<(message: string, tone?: Toast["tone"]) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((message: string, tone: Toast["tone"] = "ok") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, message, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4000);
  }, []);
  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="animate-rise pointer-events-auto flex max-w-md items-center gap-2.5 rounded-full bg-ink px-4 py-2.5 text-sm font-medium text-white shadow-lift">
            {t.tone === "ok" ? <CheckCircle2 className="h-4 w-4 text-sun-300" aria-hidden />
              : <AlertCircle className="h-4 w-4 text-clay-500" aria-hidden />}
            {t.message}
            <button className="ml-1 text-white/60 hover:text-white" aria-label="Dismiss"
              onClick={() => setToasts((all) => all.filter((x) => x.id !== t.id))}>
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);

/* ------------------------------------------------------------------ disclosure */

/** Expands and collapses with a transition, so reversing mid-way retargets instead of jumping. */
export function Collapse({ open, children, className }: { open: boolean; children: ReactNode; className?: string }) {
  return (
    <div className={cx("grid transition-[grid-template-rows,opacity] duration-150 ease-out motion-reduce:transition-[opacity]",
      open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0", className)}
      inert={!open} aria-hidden={!open}>
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}
