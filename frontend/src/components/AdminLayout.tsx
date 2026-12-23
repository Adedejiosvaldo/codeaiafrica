import { Suspense, useEffect } from "react";
import type { ReactNode } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate, useOutletContext } from "react-router-dom";
import { ClipboardCheck, ExternalLink, House, LogOut, Mail, Settings, UserRound, Users } from "lucide-react";
import { api } from "../lib/api";
import { useApi } from "../lib/useApi";
import type { AdminMe } from "../lib/types";

/** The signed-in team member, for hiding admin-only actions from TAs. */
export const useAdmin = () => useOutletContext<AdminMe>();
import { useInsideTab } from "./Tabs";
import { Button, cx, ErrorState, Logo, PageLoader, PRESS } from "./ui";

const NAV = [
  { to: "/admin", label: "Home", icon: House, end: true, ta: true },
  { to: "/admin/admissions", label: "Admissions", icon: ClipboardCheck },
  { to: "/admin/learners", label: "Learners", icon: Users, ta: true },
  { to: "/admin/messages", label: "Messages", icon: Mail },
  { to: "/admin/settings", label: "Settings", icon: Settings },
];

export default function AdminLayout() {
  const { data: me, error, loading } = useApi<AdminMe>("/admin/me");
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => {
    if (error?.status === 401) navigate(`/admin/login?next=${encodeURIComponent(pathname)}`, { replace: true });
  }, [error, navigate, pathname]);

  async function signOut() {
    await api.post("/admin/logout").catch(() => {});
    navigate("/admin/login");
  }

  if (error && error.status !== 401) {
    return <div className="akada-ui min-h-dvh"><ErrorState message={error.message} action={<Button onClick={() => window.location.reload()}>Try again</Button>} /></div>;
  }
  if (loading || !me) return <div className="akada-ui min-h-dvh"><PageLoader /></div>;

  // Teaching assistants see what they need each week. An application to score still opens from their Home list.
  const nav = NAV.filter((n) => me.role === "admin" || n.ta);

  return (
    <div className="akada-ui min-h-dvh lg:grid lg:grid-cols-[264px_1fr]">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-card px-3 py-5 lg:flex">
        <Link to="/admin" className="px-3"><Logo /></Link>
        <p className="mt-1 px-3 text-xs font-medium text-ink-faint">Team dashboard</p>
        <nav className="mt-7 space-y-0.5">
          {nav.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end}
              className={({ isActive }) => cx(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium transition-colors",
                isActive ? "bg-brand-50 text-brand-700" : "text-ink-soft hover:bg-ink/5 hover:text-ink",
              )}>
              <Icon className="h-[18px] w-[18px]" aria-hidden /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto space-y-1 border-t border-line pt-4">
          <a href="/" target="_blank" rel="noreferrer"
            className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-ink-soft hover:bg-ink/5">
            <ExternalLink className="h-4 w-4" aria-hidden /> View public site
          </a>
          <div className="flex items-center justify-between gap-2 px-3 py-2">
            <Link to="/admin/settings?tab=account" className="min-w-0 rounded-lg hover:underline" title="Your account">
              <p className="truncate text-sm font-semibold">{me.name || "Team member"} <span className="ml-1 rounded-full bg-paper px-1.5 py-0.5 text-[10px] font-semibold uppercase text-ink-faint ring-1 ring-line">{me.role === "ta" ? "TA" : "Admin"}</span></p>
              <p className="truncate text-xs text-ink-faint">{me.email}</p>
            </Link>
            <button onClick={signOut} className={cx("grid h-8 w-8 place-items-center rounded-full text-ink-soft hover:bg-ink/5 transition-[background-color,color,scale] duration-150 ease-out", PRESS)}
              aria-label="Sign out" title="Sign out">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 border-b border-line bg-card/95 backdrop-blur lg:hidden">
        <div className="flex h-14 items-center justify-between px-4">
          <Link to="/admin"><Logo /></Link>
          <div className="flex">
            <Link to="/admin/settings?tab=account" aria-label="Your account" className="grid h-10 w-10 place-items-center rounded-full text-ink-soft hover:bg-ink/5"><UserRound className="h-4 w-4" /></Link>
            <button onClick={signOut} className={cx("grid h-10 w-10 place-items-center rounded-full text-ink-soft hover:bg-ink/5 transition-[background-color,color,scale] duration-150 ease-out", PRESS)}
              aria-label="Sign out"><LogOut className="h-4 w-4" /></button>
          </div>
        </div>
      </div>

      <main className="min-w-0 px-4 pb-28 pt-6 sm:px-6 lg:px-10 lg:pb-12 lg:pt-9">
        <Suspense fallback={<PageLoader />}><Outlet context={me} /></Suspense>
      </main>

      {/* Mobile bottom tab bar, as in the learner area */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden" aria-label="Team">
        <div className="flex">
          {nav.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => cx(
              "flex min-w-0 flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-semibold transition-[color] duration-150",
              isActive ? "text-ink" : "text-ink-faint")}>
              <Icon className="h-5 w-5" aria-hidden /> {label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  // Inside a tab the page already has its title and the tab has its name, so only the explanation and actions show
  if (useInsideTab()) {
    return (
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="sr-only">{title}</h2>
        <p className="max-w-2xl text-ink-soft">{description}</p>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    );
  }
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[30px] font-semibold leading-[1.1] sm:text-[38px]">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-ink-soft">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}
