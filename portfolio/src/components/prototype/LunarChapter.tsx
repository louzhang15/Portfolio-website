import Image from "next/image";
import Link from "next/link";
import { getPortfolioItemBySlug } from "@/lib/portfolio";
import LunarCutawayWipe from "./LunarCutawayWipe";
import { LUNAR_PROJECT_HREF, LUNAR_PROJECT_SLUG } from "./projectData";
import { btnPrimaryLight } from "./stage";

/** The prototype fills the screen with the result on glass over it; the CAD cutaway and the detail follow. */
export default function LunarChapter({ id }: { id: string }) {
  const project = getPortfolioItemBySlug(LUNAR_PROJECT_SLUG);
  if (!project) return null;
  // the one percentage in the list is the result that matters: it goes first and biggest
  const lead = project.metrics.map((m) => /^(\d+%) (.+)$/.exec(m)).find(Boolean);

  return (
    <section id={id} data-theme="light" aria-labelledby="lunar-chapter-title" className="light">
      <div className="relative z-[36] flex min-h-[100svh] flex-col justify-end overflow-hidden bg-[var(--mat-ink)] px-4 pb-4 pt-[40svh] md:px-10 md:pb-10 xl:px-16">
        <Image
          src="/media/csa/prototype-overview.jpg"
          fill
          sizes="100vw"
          alt="Foil-lined bench prototype with its rail-guided wagon and control wiring exposed"
          className="object-cover object-[50%_30%]"
        />
        <div className="glass relative mx-auto grid w-full max-w-[1352px] gap-6 p-6 md:p-8 lg:grid-cols-[auto_minmax(0,1fr)] lg:items-end lg:gap-16">
          {lead && (
            <p className="text-base text-[var(--text)]">
              <span className="wide block text-display leading-none tabular-nums">{lead[1]}</span>
              <span className="mt-2 block">{lead[2]}</span>
            </p>
          )}
          <div>
            <h2 id="lunar-chapter-title" className="text-title">
              {project.title}
            </h2>
            <div className="mt-4 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
              <p className="max-w-[44ch] text-base text-[var(--text)]">
                A wagon on rails carries fresh produce through a 3 m telescoping tube, from a lunar greenhouse to a habitat.
              </p>
              <Link href={LUNAR_PROJECT_HREF} className={btnPrimaryLight}>
                Explore the design process
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-[1480px] items-center gap-8 px-6 py-16 md:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] md:px-10 md:py-24 lg:gap-16 xl:px-16">
        <div>
          <h3 className="text-2xl">Structure team lead</h3>
          <p className="mt-4 max-w-[41ch] text-base leading-relaxed text-[var(--text-secondary)]">
            Built for the Canadian Space Agency’s Lunar Exploration Accelerator Program (LEAP). I led the seven-person team that designed the tube and joined other teams’ parts to it.
          </p>
          <ul className="mt-6 space-y-2 border-t border-[var(--border-light)] pt-6 text-base text-[var(--text)]">
            {project.metrics.filter((m) => m !== lead?.[0]).map((metric) => <li key={metric}>{metric}</li>)}
          </ul>
        </div>
        <LunarCutawayWipe />
      </div>
    </section>
  );
}
