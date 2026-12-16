import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { usePublicConfig } from "../../components/PublicLayout";
import HeroRibbons from "../../components/HeroRibbons";
import WaitlistForm from "../../components/WaitlistForm";

export default function Waitlist() {
  const config = usePublicConfig();
  const places = config?.places ?? 40;
  return (
    <section className="relative overflow-hidden bg-white">
      <div aria-hidden className="pointer-events-none absolute -right-[20%] -top-[10%] h-[110%] w-[90%] opacity-80 [mask-image:radial-gradient(closest-side,black_35%,transparent)] lg:-right-[12%] lg:w-[60%]">
        <HeroRibbons className="h-full w-full" />
      </div>
      <div className="relative mx-auto max-w-6xl px-4 pb-28 pt-16 sm:px-6 sm:pt-24">
        <h1 className="max-w-[12em] text-[44px] font-semibold leading-[1.02] tracking-[-0.045em] text-ink sm:text-[72px]">
          Be first in line for the next cohort.
        </h1>
        <p className="mt-6 max-w-[34em] text-[19px] leading-relaxed text-[#5d636c] sm:text-[21px]">
          Leave your email and we'll tell you the day applications open. {places} places, free, live every Saturday.
        </p>
        <div className="mt-10 max-w-lg"><WaitlistForm /></div>
        <Link to="/try" className="group mt-10 inline-flex items-center gap-1.5 text-[17px] font-medium text-ink">
          While you wait, try a 10-minute lesson <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden />
        </Link>
      </div>
    </section>
  );
}
