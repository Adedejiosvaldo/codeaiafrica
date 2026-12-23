import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { usePublicConfig } from "../../components/PublicLayout";
import { LinkButton } from "../../components/ui";
import HeroRibbons from "../../components/HeroRibbons";
import Tokenizer from "../../components/lessons/Tokenizer";
import NextWord from "../../components/lessons/NextWord";
import AgentLoop from "../../components/lessons/AgentLoop";

// The free 10-minute lesson: how an AI reads (tokens), how it writes (the next word), and what makes it an
// agent (tools in a loop). The same ideas as weeks 1, 2 and 4 of the course (backend/app/course.py).

const LESSONS = [
  { id: "tokens", title: "Tokens" },
  { id: "next-word", title: "The next word" },
  { id: "agent-loop", title: "The agent loop" },
];

export default function Try() {
  const config = usePublicConfig();
  const open = config?.applications_open ?? false;

  return (
    <div className="bg-white">
      <section className="mx-auto max-w-6xl px-4 pb-12 pt-12 sm:px-6 sm:pt-20">
        <p className="text-[15px] text-[#5d636c]">Free · about 10 minutes · nothing to install</p>
        <h1 className="mt-4 max-w-[12em] text-[44px] font-semibold leading-[1.02] tracking-[-0.045em] text-ink sm:text-[72px]">
          See how an AI agent thinks.
        </h1>
        <p className="mt-6 max-w-[34em] text-[19px] leading-relaxed text-[#5d636c] sm:text-[21px]">
          Three short lessons you do with your hands, in this page. They're the same ideas you build on in weeks 1, 2
          and 4 of the course.
        </p>
        <ol className="mt-10 grid gap-3 sm:grid-cols-3">
          {LESSONS.map((l, i) => (
            <li key={l.id}>
              <a href={`#${l.id}`} className="group flex items-center justify-between rounded-[12px] border border-[#e6e8eb] px-4 py-3.5 transition-colors duration-150 hover:bg-[#f7f7f8]">
                <span><span className="text-[#6b7178]">{i + 1}.</span> <span className="font-medium text-ink">{l.title}</span></span>
                <ArrowRight className="h-4 w-4 rotate-90 text-[#6b7178] transition-transform duration-150 group-hover:translate-y-0.5" aria-hidden />
              </a>
            </li>
          ))}
        </ol>
      </section>

      <Lesson n={1} id="tokens" title="An AI never sees your words." rest="It reads tokens, small pieces of words. Pick a language or type your own sentence."
        after="Your sentence became numbered pieces. Everything the model does next, it does with those pieces, and more pieces cost more.">
        <Tokenizer />
      </Lesson>

      <Lesson n={2} id="next-word" title="It only ever guesses the next piece." rest="The model scores every possible next token, and temperature decides how adventurous its pick is." grey
        after="A chatbot writes a whole answer this way: one pick, then the next, then the next.">
        <NextWord />
      </Lesson>

      <Lesson n={3} id="agent-loop" title="An agent is a model that can use tools." rest="Step through a shop assistant answering a customer."
        after="That's an agent: a model that decides to call your code, reads the result and keeps going until the job is done.">
        <AgentLoop />
      </Lesson>

      <section className="relative overflow-hidden border-t border-[#e6e8eb] bg-white">
        <div aria-hidden className="pointer-events-none absolute -bottom-[20%] -right-[20%] h-[120%] w-[90%] opacity-80 [mask-image:radial-gradient(closest-side,black_35%,transparent)] lg:-right-[12%] lg:w-[60%]">
          <HeroRibbons className="h-full w-full" />
        </div>
        <div className="relative mx-auto max-w-6xl px-4 py-24 sm:px-6 sm:py-32">
          <h2 className="max-w-[13em] text-[40px] font-semibold leading-[1.02] tracking-[-0.045em] text-ink sm:text-[64px]">
            You've seen it. Now build it.
          </h2>
          <p className="mt-6 max-w-[34em] text-[19px] leading-relaxed text-[#5d636c]">
            In the course you write this agent yourself, in Python, by week 5. Twelve free, live Saturdays.
          </p>
          <div className="mt-9 flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-8">
            <LinkButton to={open ? "/apply" : "/waitlist"} size="lg" className="!rounded-lg !bg-ink !text-white hover:!bg-[#2a2f2c]">
              {open ? "Apply free" : "Join the waitlist"}
            </LinkButton>
            <Link to="/" className="group inline-flex items-center gap-1.5 text-[17px] font-medium text-ink">
              See the 12 weeks <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

function Lesson({ n, id, title, rest, after, grey, children }:
  { n: number; id: string; title: string; rest: string; after: string; grey?: boolean; children: ReactNode }) {
  return (
    <section id={id} className={grey ? "scroll-mt-20 bg-[#f7f7f8]" : "scroll-mt-20 bg-white"} aria-labelledby={`${id}-h`}>
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="flex items-start justify-between gap-6">
          <h2 id={`${id}-h`} className="max-w-[26ch] text-[28px] font-normal leading-[1.18] tracking-[-0.03em] text-ink sm:text-[40px]">
            {title} <span className="text-[#6b7178]">{rest}</span>
          </h2>
          <span className="shrink-0 whitespace-nowrap rounded-lg border border-[#e6e8eb] bg-white px-2.5 py-1.5 text-[13px] font-medium text-[#5d636c]">
            Lesson {n} of 3
          </span>
        </div>
        <div className="mt-10 max-w-4xl">{children}</div>
        <p className="mt-6 max-w-[62ch] text-[17px] leading-relaxed text-[#3f454c]">
          <span className="font-medium text-ink">What just happened:</span> {after}
        </p>
      </div>
    </section>
  );
}
