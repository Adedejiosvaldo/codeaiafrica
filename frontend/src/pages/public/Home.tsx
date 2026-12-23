import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, ChevronDown, Laptop } from "lucide-react";
import { useApi } from "../../lib/useApi";
import { feeText } from "../../lib/fee";
import type { PublicConfig } from "../../lib/types";
import { usePublicConfig } from "../../components/PublicLayout";
import { Collapse, LinkButton, cx } from "../../components/ui";
import { CapstoneCards, HowCards, NeedsStrip } from "../../components/home-cards";
import WaitlistForm from "../../components/WaitlistForm";
import HeroRibbons from "../../components/HeroRibbons";

export default function Home() {
  const config = usePublicConfig();
  const open = config?.applications_open ?? false;
  const places = config?.places ?? 40;
  const starts = config?.start_date ? new Date(config.start_date + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : null;

  return (
    <div className="bg-white">
      {/* ---------------------------------------------------------------- hero: type only */}
      <section className="relative overflow-hidden bg-white pb-20 pt-36 sm:pb-28 sm:pt-44">
        <div aria-hidden className="pointer-events-none absolute -right-[10%] -top-[10%] h-[70%] w-[95%] opacity-70 [mask-image:radial-gradient(closest-side,black_35%,transparent)] sm:opacity-80 lg:-right-[18%] lg:top-[-8%] lg:h-[115%] lg:w-[60%] lg:opacity-95">
          <HeroRibbons className="h-full w-full" />
        </div>
        <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
          <h1 className="max-w-[11em] font-sans text-[48px] font-semibold leading-[1.02] tracking-[-0.045em] text-ink sm:text-[76px] lg:text-[96px]">
            Build your own AI tool in 12&nbsp;Saturdays.
          </h1>
          <p className="mt-7 max-w-[34em] text-[19px] leading-relaxed text-[#5d636c] sm:text-[22px]">
            A live course for Nigerians that starts at your first line of Python. By week 11, what you built is
            live on the internet for anyone to use.
          </p>
          <div className="mt-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-8">
            <LinkButton to={open ? "/apply" : "/waitlist"} size="lg" className="!rounded-lg !bg-ink !text-white hover:!bg-[#2a2f2c]">
              {open ? (config?.fee ? "Apply" : "Apply free") : "Join the waitlist"}
            </LinkButton>
            <Link to="/try" className="group inline-flex items-center gap-1.5 text-[17px] font-medium text-ink">
              Try a 10-minute lesson <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden />
            </Link>
          </div>
          <p className="mt-12 text-[15px] text-[#5d636c]">
            18 and over. No coding experience needed. {places} places{starts ? `, starting ${starts}` : ""}.
            {config?.fee && <><br />Applying is free. If you get a place, a one-time commitment fee of {feeText(config.fee)} confirms it.</>}
          </p>
        </div>
      </section>

      {/* ---------------------------------------------------------------- tools */}
      <section className="bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="border-t border-[#e6e8eb] py-10">
            <p className="text-[15px] text-[#5d636c]">The same tools working AI engineers use</p>
            <ul className="mt-6 grid grid-cols-2 gap-x-8 gap-y-6 sm:grid-cols-3 lg:grid-cols-6">
              {[
                ["Python", "Every line your agent runs"],
                ["Gemini", "Google's models, by API"],
                ["Groq", "Fast open models"],
                ["Gradio", "Your agent's web app"],
                ["Hugging Face", "Where it goes live"],
                ["Telegram", "Your agent in a chat"],
              ].map(([t, what]) => (
                <li key={t}>
                  <p className="whitespace-nowrap text-[18px] font-medium tracking-[-0.02em] text-ink">{t}</p>
                  <p className="mt-0.5 text-[13px] text-[#6b7178]">{what}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- how */}
      <section id="how" className="scroll-mt-24 mx-auto max-w-6xl px-4 py-24 sm:px-6">
        <SectionTitle eyebrow="How it works" title="You learn AI the way engineers do: by shipping it" />
        <HowCards />
      </section>

      {/* ---------------------------------------------------------------- path */}
      <section id="path" className="scroll-mt-24 bg-[#f7f7f8]">
        <div className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
          <SectionTitle eyebrow="Curriculum" title="One path, twelve weeks"
            body="Pick any week to see what you'll build. Every lab is built on Nigerian examples." />
          <LearningPath />
        </div>
      </section>

      {/* ---------------------------------------------------------------- projects */}
      <section id="projects" className="scroll-mt-24 mx-auto max-w-6xl px-4 py-24 sm:px-6">
        <SectionTitle eyebrow="Capstone" title="Pick a Nigerian problem. Ship the fix."
          body="Choose a brief in week 9 or bring your own idea. Here's what you could build." />
        <CapstoneCards />
      </section>

      {/* ---------------------------------------------------------------- who */}
      <section className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        <div className="grid gap-10 rounded-[14px] border border-[#e6e8eb] bg-[#f7f7f8] p-7 sm:p-10 lg:grid-cols-[1fr_1.1fr] lg:p-14">
          <div>
            <SectionTitle eyebrow="Who it's for" title="Never coded? Good. Start here." />
            <p className="mt-4 text-lg leading-relaxed text-[#5d636c]">
              We pick people for commitment, not certificates. Prior coding isn't scored, and there's no fee at any point.
            </p>
            <Link to="/try" className="group mt-6 inline-flex items-center gap-1.5 text-[17px] font-medium text-ink">
              Not sure? Try a 10-minute lesson <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden />
            </Link>
          </div>
          <NeedsStrip />
        </div>
      </section>

      {/* ---------------------------------------------------------------- faq */}
      <section id="faq" className="scroll-mt-24 bg-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-24 sm:px-6 lg:grid-cols-[1fr_1.5fr]">
          <div>
            <SectionTitle eyebrow="FAQ" title="Questions, answered" />
            <p className="mt-4 text-[#5d636c]">Anything else? Ask us on WhatsApp once you've applied.</p>
          </div>
          <div className="divide-y divide-[#e6e8eb] border-y border-[#e6e8eb]">
            {[costFaq(config?.fee), ...FAQ].map(([q, a]) => <FaqItem key={q} q={q} a={a} />)}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- final cta */}
      <section id="waitlist" className="relative scroll-mt-24 overflow-hidden border-t border-[#e6e8eb] bg-white">
        <div aria-hidden className="pointer-events-none absolute -bottom-[20%] -right-[20%] h-[120%] w-[90%] opacity-80 [mask-image:radial-gradient(closest-side,black_35%,transparent)] lg:-right-[12%] lg:w-[60%]">
          <HeroRibbons className="h-full w-full" />
        </div>
        <div className="relative mx-auto max-w-6xl px-4 py-24 sm:px-6 sm:py-32">
          <h2 className="max-w-[13em] text-[40px] font-semibold leading-[1.02] tracking-[-0.045em] text-ink sm:text-[64px]">
            {open ? "Your AI tool is 12 Saturdays away." : "Be first in line for the next cohort."}
          </h2>
          <p className="mt-6 max-w-[34em] text-[19px] leading-relaxed text-[#5d636c]">
            {open
              ? `${places} places${config?.fee ? ", and applying is free" : ", free"}. The application takes 5 minutes${config?.applications_close ? ` and closes ${config.applications_close}` : ""}.`
              : "Leave your email and we'll tell you the day applications open."}
          </p>
          <div className="mt-9 max-w-lg">
            {open ? (
              <LinkButton to="/apply" size="lg" className="!rounded-lg !bg-ink !text-white hover:!bg-[#2a2f2c]">Start your application</LinkButton>
            ) : <WaitlistForm />}
          </div>
        </div>
      </section>
    </div>
  );
}

/* ================================================================== pieces */





function SectionTitle({ title, body }: { eyebrow?: string; title: string; body?: string }) {
  return (
    <div className="max-w-2xl">
      <h2 className="text-[36px] font-semibold leading-[1.04] tracking-[-0.04em] text-ink sm:text-[52px]">{title}</h2>
      {body && <p className="mt-4 text-lg leading-relaxed text-[#5d636c]">{body}</p>}
    </div>
  );
}



const PHASE_TINT = [
  { rule: "border-[#3d6bff]", tile: "bg-white hover:border-[#c9d7ff]", num: "text-[#2f55e0]", band: "from-[#c9d7ff] via-[#6f8fff] to-[#3d6bff]" },
  { rule: "border-[#f6c453]", tile: "bg-white hover:border-[#f6dc9a]", num: "text-[#8a5d00]", band: "from-[#ffd98a] via-[#f6c453] to-[#ff8a5c]" },
  { rule: "border-[#ff8a5c]", tile: "bg-white hover:border-[#ffc2a8]", num: "text-[#b5441f]", band: "from-[#ffb08a] via-[#ff8a5c] to-[#f05a7e]" },
];

type Course = { phases: { name: string; note: string; weeks: number[] }[]; weeks: { week: number; title: string; build: string; where: string; objectives: string[] }[] };

function LearningPath() {
  const [selected, setSelected] = useState(4);
  const { data, error, reload } = useApi<Course>("/public/course");
  if (error) return <p className="mt-12 text-[16px] text-[#5d636c]">We couldn't load the weeks. <button onClick={reload} className="font-medium text-ink underline underline-offset-2">Try again</button></p>;
  if (!data) return <div className="mt-12 min-h-[620px]" aria-busy="true" />; // hold the space so the page doesn't jump
  const { phases: PHASES, weeks: WEEKS } = data;
  const week = WEEKS.find((w) => w.week === selected)!;
  return (
    <div className="mt-12 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <div className="space-y-6">
        {PHASES.map((p, pi) => (
          <div key={p.name}>
            <div className={cx("flex items-baseline gap-3 border-t-2 pt-3", PHASE_TINT[pi].rule)}>
              <h3 className="text-[17px] font-medium">{p.name}</h3>
              <span className="text-sm text-[#6b7178]">{p.note}</span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5">
              {p.weeks.map((n) => {
                const w = WEEKS.find((x) => x.week === n)!;
                const on = n === selected;
                return (
                  <button key={n} onClick={() => setSelected(n)} aria-pressed={on}
                    className={cx("flex min-h-[116px] flex-col justify-between rounded-[12px] border p-3.5 text-left transition-[background-color,color,border-color] duration-150 ease-out",
                      on ? "border-ink bg-ink text-white" : cx(PHASE_TINT[pi].tile, "border-[#e6e8eb] text-ink"))}>
                    <span className={cx("text-[32px] font-normal leading-none tracking-[-0.04em]", on ? "text-sun-300" : PHASE_TINT[pi].num)}>
                      <span className="sr-only">Week </span>{n}
                    </span>
                    <span className="mt-3 block text-[14px] font-medium leading-snug">{w.title}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="lg:sticky lg:top-28 lg:self-start">
        <div className="relative isolate overflow-hidden rounded-[14px] border border-[#e6e8eb] bg-white" aria-live="polite">
          <div aria-hidden className={cx("absolute inset-x-0 bottom-0 -z-10 h-20 bg-gradient-to-r opacity-90 [clip-path:polygon(0_70%,100%_0,100%_100%,0_100%)]", PHASE_TINT[PHASES.findIndex((p) => p.weeks.includes(week.week))].band)} />
          <div className="p-7">
            <div className="flex items-start justify-between gap-4">
              <h3 className="text-[24px] font-normal leading-[1.2] tracking-[-0.02em]">
                {week.title}. <span className="text-[#6b7178]">{week.build}</span>
              </h3>
              <span className="shrink-0 whitespace-nowrap rounded-lg border border-[#e6e8eb] px-2.5 py-1.5 text-[13px] font-medium text-[#5d636c]">Week {week.week}</span>
            </div>
            <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-[14px] text-[#5d636c]">
              <span className="flex items-center gap-1.5"><Laptop className="h-4 w-4" aria-hidden /> {week.where}</span>
            </div>
            <p className="mt-6 border-t border-[#e6e8eb] pt-5 text-sm font-medium">You'll be able to</p>
            <ul className="mt-3 space-y-2.5 pb-24">
              {week.objectives.map((o) => (
                <li key={o} className="flex gap-2.5 text-[15px] text-[#3f454c]">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-ink" aria-hidden /> {o}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

const costFaq = (fee?: PublicConfig["fee"]): [string, string] => fee
  ? ["What does it cost?", `Applying is free. If we offer you a place, you confirm it with a one-time commitment fee of ${feeText(fee)}, within ${fee.days} days. ${fee.use} If you can't afford it, you can write to us with your reason and ask for a waiver. There's nothing else to pay us. You'll need your own data, and AI use in the labs is included until week 9, when we help you get your own free key.`]
  : ["Is it really free?", "Yes. No fees and no hidden costs. Labs run on our AI account until week 9, then we walk you through getting your own free key so your agent keeps working after the course."];

const FAQ: [string, string][] = [
  ["I've never written code. Can I still join?", "Yes. Week 1 starts with your first line of Python, and you learn the Python each week's agent needs. We don't score coding experience when we choose people."],
  ["Can I do it on my phone?", "Yes. Every lab works on a phone, with extra keys for the symbols phones make hard to type. A laptop is more comfortable, especially from week 5, so borrow one or use a cyber café for the longer labs if you can."],
  ["How much data will it use?", "The first time you open the browser lab it downloads Python, the biggest download of the course, about 6 MB, so use Wi-Fi if you can. After that labs are light. Live sessions are about 60 minutes of video a week."],
  ["What do I get at the end?", "An AI agent you built yourself, live on Hugging Face or Telegram, a demo in front of a public audience, and a certificate when you complete 9 of the 12 labs."],
  ["How are people chosen?", "We look at whether you can make the live sessions, the hours you can give, your device, and the problem you want to solve. Specific, personal answers score best."],
];

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button className="flex w-full items-center justify-between gap-4 py-5 text-left text-[18px] font-medium tracking-[-0.01em]"
        onClick={() => setOpen(!open)} aria-expanded={open}>
        {q}
        <span className={cx("grid h-9 w-9 shrink-0 place-items-center rounded-lg border transition-[background-color,color,border-color] duration-150", open ? "border-ink bg-ink text-white" : "border-[#e6e8eb] bg-white text-ink")}>
          <ChevronDown className={cx("h-4 w-4 motion-safe:transition-[rotate] motion-safe:duration-150 motion-safe:ease-out", open && "rotate-180")} aria-hidden />
        </span>
      </button>
      <Collapse open={open}><p className="max-w-[60ch] pb-6 pr-12 text-[16px] leading-relaxed text-[#5d636c]">{a}</p></Collapse>
    </div>
  );
}

