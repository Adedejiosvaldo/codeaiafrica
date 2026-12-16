// The homepage's cards. One shell everywhere, modelled on Stripe's and Ramp's feature cards:
// hairline border, small radius, light fill, a two-tone sentence as the title, a small corner control,
// and a product fragment that bleeds off the bottom and right edge over a crisp gradient wedge
// (the hero's ribbon colours). Example outputs are written by us and labelled as examples.
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, CheckCircle2, Lock, Video } from "lucide-react";
import { cx } from "./ui";

/* ------------------------------------------------------------------ the shell */

const WEDGE = {
  warm: "from-[#f6c453] via-[#ff8a5c] to-[#f05a7e]",
  cool: "from-[#c9d7ff] via-[#6f8fff] to-[#3d6bff]",
  dawn: "from-[#ffd98a] via-[#ffb08a] to-[#8fb0ff]",
};

function Card({ lead, rest, corner, wedge, className, children }:
  { lead: string; rest: string; corner?: ReactNode; wedge?: keyof typeof WEDGE; className?: string; children: ReactNode }) {
  return (
    <article className={cx("relative isolate flex flex-col overflow-hidden rounded-[14px] border border-[#e6e8eb] bg-[#f7f7f8]", className)}>
      {wedge && (
        <div aria-hidden className={cx("absolute inset-x-0 bottom-0 -z-10 h-[64%] bg-gradient-to-r opacity-90 [clip-path:polygon(0_62%,100%_0,100%_100%,0_100%)]", WEDGE[wedge])} />
      )}
      <div className="flex items-start justify-between gap-6 p-7 sm:p-8">
        <h3 className="max-w-[24ch] text-[22px] font-normal leading-[1.22] tracking-[-0.02em] text-ink sm:text-[26px]">
          {lead} <span className="text-[#6b7178]">{rest}</span>
        </h3>
        {corner}
      </div>
      <div className="relative mt-auto">{children}</div>
    </article>
  );
}

const Corner = ({ to, label }: { to: string; label: string }) => (
  <Link to={to} aria-label={label}
    className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-[#e6e8eb] bg-white text-ink transition-colors duration-150 hover:bg-[#f3f4f6]">
    <ArrowUpRight className="h-4 w-4" aria-hidden />
  </Link>
);
const Tag = ({ children }: { children: ReactNode }) => (
  <span className="shrink-0 whitespace-nowrap rounded-lg border border-[#e6e8eb] bg-white px-2.5 py-1.5 text-[13px] font-medium text-[#5d636c]">{children}</span>
);

/** A cropped piece of app: flush to the card's right and bottom edges, so it reads as part of something bigger. */
function Fragment({ children, dark, className }: { children: ReactNode; dark?: boolean; className?: string }) {
  return (
    <div className={cx("ml-10 rounded-tl-xl border-l border-t p-5 shadow-[0_-8px_24px_-12px_rgb(17_19_21/0.18)] sm:ml-14 sm:p-6",
      dark ? "border-white/10 bg-[#111315] text-white" : "border-[#e6e8eb] bg-white text-ink", className)}>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ how it works */

export function HowCards() {
  return (
    <div className="mt-14 grid gap-4 lg:grid-cols-3">
      <Card className="min-h-[480px] lg:col-span-2" wedge="warm" corner={<Tag>Every Saturday</Tag>}
        lead="Learn live, together." rest="A 60-minute session each week, then a WhatsApp group where TAs and classmates answer your questions.">
        <Fragment>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[13px] text-[#5d636c]">Saturday morning · Live</p>
              <p className="mt-0.5 text-[17px] font-semibold tracking-[-0.01em]">Week 4: Tools</p>
            </div>
            <span className="flex items-center gap-1.5 rounded-lg bg-ink px-3 py-2 text-sm font-medium text-white">
              <Video className="h-4 w-4" aria-hidden /> Join
            </span>
          </div>
          <div className="mt-4 grid grid-cols-4 gap-2" aria-hidden>
            {["TA", "AO", "KB", "+34"].map((p, i) => (
              <span key={p} className={cx("grid aspect-video place-items-center rounded-lg text-sm font-medium",
                i === 0 ? "bg-[#3d6bff] text-white" : "bg-[#f3f4f6] text-[#5d636c]")}>{p}</span>
            ))}
          </div>
          <div className="mt-4 space-y-2 border-t border-[#e6e8eb] pt-4 text-[14px]">
            <p className="w-fit max-w-[85%] rounded-xl rounded-tl-sm bg-[#f3f4f6] px-3 py-2">My agent keeps calling the price tool again and again 😩</p>
            <p className="ml-auto w-fit max-w-[85%] rounded-xl rounded-tr-sm bg-[#eef2ff] px-3 py-2">
              <span className="block text-xs font-semibold text-[#2f55e0]">TA · Akada</span>
              It's stuck in its loop. Add a step limit, max_steps=5, and print each step.
            </p>
          </div>
        </Fragment>
      </Card>

      <Card className="min-h-[480px]" wedge="cool" corner={<Corner to="/try" label="Try a 10-minute lesson" />}
        lead="Code that checks itself." rest="Every exercise says PASS or gives a hint the moment you run it.">
        <Fragment dark>
          <p className="text-[12px] text-white/50">week02.py</p>
          <div className="mt-3 font-mono text-[13px] leading-relaxed text-white/85">
            <p><span className="text-[#f6c453]">def</span> count_tokens(text):</p>
            <p className="pl-4"><span className="text-[#f6c453]">return</span> len(enc.encode(text))</p>
            <p className="mt-2">count_tokens(<span className="text-[#8fb0ff]">"You don chop?"</span>)</p>
            <p className="text-white/50"># 4</p>
          </div>
          <p className="mt-4 flex items-center gap-2 border-t border-white/10 pt-4 text-sm font-medium text-[#7ee2a8]">
            <CheckCircle2 className="h-4 w-4" aria-hidden /> PASS: matches the tokenizer, token for token
          </p>
        </Fragment>
      </Card>

      <Card className="min-h-[340px] lg:col-span-3" wedge="dawn" corner={<Corner to="/showcase" label="See the project showcase" />}
        lead="Ship a real product." rest="In week 11 your capstone goes live on Hugging Face, and on demo day you show it to the public.">
        <Fragment className="lg:ml-[38%]">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-[#5d636c]">
            <Lock className="h-3.5 w-3.5" aria-hidden /> huggingface.co/spaces/<b className="font-medium text-ink">you/shop-assistant</b>
            <span className="ml-auto flex items-center gap-1.5 font-medium text-[#16794a]"><span className="h-1.5 w-1.5 rounded-full bg-[#16a35f]" /> Running</span>
          </p>
          <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto] sm:items-center">
            <p className="rounded-lg border border-[#e6e8eb] px-3 py-2.5 text-[15px]">"You get the size 42 for black?"</p>
            <p className="rounded-lg bg-[#eef2ff] px-3 py-2.5 text-[15px] text-ink">Yes, ₦18,500. 3 left.</p>
          </div>
        </Fragment>
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ capstone briefs */

type Brief = { repo: string; title: string; rest: string; weeks: string; art: "chat" | "price" | "law" | "sms"; wedge?: keyof typeof WEDGE };
export const BRIEFS: Brief[] = [
  { repo: "shop-assistant", title: "Shop assistant", art: "chat", weeks: "Weeks 4 & 5", wedge: "warm",
    rest: "that answers customer messages from a shop's product list, and takes orders." },
  { repo: "market-price-agent", title: "Market price agent", art: "price", weeks: "Weeks 4 & 5",
    rest: "that answers \"how has rice changed in Kano?\" with a price-lookup tool." },
  { repo: "tenancy-helper", title: "Tenancy helper", art: "law", weeks: "Weeks 7 & 8",
    rest: "that answers renters' questions from Lagos tenancy law and cites the section." },
  { repo: "spending-tracker", title: "Spending tracker", art: "sms", weeks: "Weeks 3 & 4", wedge: "cool",
    rest: "that turns bank SMS alerts into a monthly table you can ask questions." },
];

function Art({ kind }: { kind: Brief["art"] }) {
  if (kind === "chat") return (
    <div className="space-y-2 text-[14px]">
      <p className="ml-auto w-fit max-w-[88%] rounded-xl rounded-tr-sm bg-[#f3f4f6] px-3 py-2">How much is the size 42 sneaker? You get am for black?</p>
      <p className="w-fit rounded-md bg-[#111315] px-2.5 py-1 font-mono text-[12px] text-[#f6c453]">→ get_product("sneaker", size=42)</p>
      <p className="w-fit max-w-[88%] rounded-xl rounded-tl-sm border border-[#e6e8eb] px-3 py-2">It's ₦18,500, and yes, we have it in black. 3 left. Make I keep one for you?</p>
    </div>
  );
  if (kind === "price") return (
    <div className="space-y-3 text-[14px]">
      <p className="ml-auto w-fit rounded-xl rounded-tr-sm bg-[#f3f4f6] px-3 py-2">How has rice price changed in Kano?</p>
      <p className="w-fit rounded-md bg-[#111315] px-2.5 py-1 font-mono text-[12px] text-[#f6c453]">→ price_lookup("rice", "Kano")</p>
      <svg viewBox="0 0 240 60" className="h-14 w-full" aria-hidden>
        <polyline points="0,50 34,46 68,48 102,38 136,33 170,24 204,15 240,10" fill="none" stroke="#3d6bff" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
    </div>
  );
  if (kind === "law") return (
    <div className="space-y-2 text-[14px]">
      <p className="ml-auto w-fit max-w-[90%] rounded-xl rounded-tr-sm bg-[#f3f4f6] px-3 py-2">Can my new landlord ask for 2 years' rent upfront?</p>
      <div className="max-w-[94%] rounded-xl rounded-tl-sm border border-[#e6e8eb] px-3 py-2">
        No. From a new tenant, a landlord can't demand more than one year's rent in advance.
        <span className="mt-1.5 block w-fit rounded-md bg-[#fff4e0] px-2 py-0.5 text-xs font-medium text-[#8a5d00]">Lagos Tenancy Law 2011 · s. 4</span>
      </div>
    </div>
  );
  return (
    <div className="space-y-2 text-[13px]">
      <p className="rounded-lg bg-[#f3f4f6] px-3 py-2 font-mono">Debit: NGN4,500.00 POS SHOPRITE IKEJA 12/03</p>
      <div className="overflow-hidden rounded-lg border border-[#e6e8eb]">
        {[["12 Mar", "Shoprite", "Groceries", "₦4,500"], ["13 Mar", "Bolt", "Transport", "₦2,300"]].map((r) => (
          <div key={r[0]} className="grid grid-cols-[48px_1fr_auto] items-center gap-2 border-b border-[#e6e8eb] px-3 py-2 last:border-0">
            <span className="text-[#5d636c]">{r[0]}</span>
            <span className="min-w-0">{r[1]} <span className="ml-1 rounded bg-[#f3f4f6] px-1.5 text-[#5d636c]">{r[2]}</span></span>
            <span className="font-medium">{r[3]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CapstoneCards() {
  return (
    <>
      <div className="mt-12 grid gap-4 md:grid-cols-2">
        {BRIEFS.map((b) => (
          <Card key={b.repo} className="min-h-[400px]" wedge={b.wedge} corner={<Tag>{b.weeks}</Tag>} lead={b.title} rest={b.rest}>
            <Fragment>
              <p className="mb-3 font-mono text-[12px] text-[#5d636c]">you/{b.repo}</p>
              <Art kind={b.art} />
            </Fragment>
          </Card>
        ))}
      </div>
      <p className="mt-4 text-sm text-[#5d636c]">Example outputs, to show the idea. Yours will use real data.</p>
    </>
  );
}

/* ------------------------------------------------------------------ who it's for: a boxless spec strip */

export function NeedsStrip() {
  const items = [
    ["18+", "Living in Nigeria"],
    ["60 min", "Live on Saturday mornings, for 12 weeks"],
    ["2–4 hrs", "A week for labs; finish 9 of the 12"],
    ["1 laptop", "Shared laptop or cyber café works too"],
    ["Wi-Fi", "Helps for the first lab download"],
    ["0 lines", "Of code needed. Week 1 starts from line one"],
  ];
  return (
    <dl className="grid grid-cols-2 border-t-2 border-ink sm:grid-cols-3">
      {items.map(([v, t], i) => (
        <div key={v} className={cx("border-b border-[#e6e8eb] py-5 pr-4", i % 2 === 0 ? "sm:pr-4" : "", "sm:[&:nth-child(3n+2)]:px-4 sm:[&:nth-child(3n)]:pl-4")}>
          <dt className="whitespace-nowrap text-[30px] font-semibold leading-none tracking-[-0.04em] text-ink sm:text-[34px]">{v}</dt>
          <dd className="mt-2 text-[15px] leading-snug text-ink-soft">{t}</dd>
        </div>
      ))}
    </dl>
  );
}
