import { useEffect, useRef, useState } from "react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { Link, Outlet, useLocation, useOutletContext } from "react-router-dom";
import { useApi } from "../lib/useApi";
import type { PublicConfig } from "../lib/types";
import { LinkButton, Logo, cx } from "./ui";

export function usePublicConfig() {
  return useOutletContext<PublicConfig | null>();
}

export default function PublicLayout() {
  const { data: config } = useApi<PublicConfig>("/public/config");
  const [scrolled, setScrolled] = useState(false);
  const { pathname, hash } = useLocation();
  const isHome = pathname === "/";

  // Smooth scrolling for the public site (not the labs, whose editor and panes scroll on their own).
  // Off for people who ask for reduced motion.
  const lenis = useRef<Lenis | null>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const l = new Lenis({ autoRaf: true });
    lenis.current = l;
    return () => { l.destroy(); lenis.current = null; };
  }, []);

  // The header gets its hairline only once the page has scrolled under it
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const target = hash ? document.getElementById(hash.slice(1)) : null;
    if (lenis.current) {
      if (target) lenis.current.scrollTo(target, { offset: -80 }); // clear the fixed header
      else lenis.current.scrollTo(0, { immediate: true });
    } else if (target) target.scrollIntoView({ behavior: "smooth" });
    else window.scrollTo(0, 0);
  }, [pathname, hash]);

  const cta = config?.applications_open
    ? { to: "/apply", label: config.fee ? "Apply" : "Apply free" }
    : { to: "/waitlist", label: "Join the waitlist" };

  return (
    <div className="akada-ui flex min-h-dvh flex-col">
      <header className={cx("fixed inset-x-0 top-0 z-40 border-b bg-white/85 backdrop-blur-xl transition-[border-color] duration-200",
        scrolled ? "border-[#e6e8eb]" : "border-transparent")}>
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link to="/" aria-label="Akada Labs home" className="flex min-h-11 items-center"><Logo /></Link>
          <nav className="flex items-center gap-6" aria-label="Main">
            <Link to="/try" className="hidden text-[15px] font-medium text-[#5d636c] transition-colors duration-150 hover:text-ink sm:block">
              Try a lesson
            </Link>
            <LinkButton to={cta.to} size="md" className="!rounded-lg !bg-ink !px-4 !text-white hover:!bg-[#2a2f2c]">{cta.label}</LinkButton>
          </nav>
        </div>
      </header>

      <main className={cx("flex-1", !isHome && "pt-24")}>
        <Outlet context={config} />
      </main>

      <footer className="border-t border-[#e6e8eb] bg-white text-[#5d636c]">
        <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-12 sm:px-6 md:flex-row md:items-start md:justify-between">
          <div className="space-y-3">
            <Logo />
            <p className="max-w-xs text-sm leading-relaxed">
              A live AI course for Nigerians. "Akada" is what we call someone who loves to learn.
            </p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-8 gap-y-3 text-sm">
            {[["/try", "Try a lesson"], [cta.to, cta.label], ["/find-my-link", "Find my link"], ["/privacy", "Privacy notice"]].map(([to, label]) => (
              <Link key={label} to={to} className="transition-[color] duration-150 hover:text-ink">{label}</Link>
            ))}
          </nav>
        </div>
        <div className="mx-auto max-w-6xl border-t border-[#e6e8eb] px-4 py-6 text-xs sm:px-6">© {new Date().getFullYear()} Akada Labs</div>
      </footer>
    </div>
  );
}
