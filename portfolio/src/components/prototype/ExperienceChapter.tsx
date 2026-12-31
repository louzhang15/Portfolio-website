"use client";

import { motion, useMotionValueEvent, useTransform } from "framer-motion";
import DeviceSkeleton from "./DeviceSkeleton";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRef, useState } from "react";
import { internships, type PortfolioItem } from "@/lib/portfolio";
import { useMap } from "./devices";
import { useHiddenBelow, useWebGL, useSmoothProgress, type Hold, useReducedMotionSafe, holdStops, stopsAttr } from "./stage";

const Laptop3D = dynamic(() => import("./three/Laptop3D"), { ssr: false });

/** Most recent first (internships are already sorted that way). */
const jobs = internships.filter((i) => i.status === "active");

const T = { lid: [0.02, 0.2], screen: [0.16, 0.22], windows: 0.24 };
/** Rests: each role, centred in its slice of the window track, so its card and copy can be read. */
const HOLDS: Hold[] = jobs.map((_, j) => [T.windows + ((j + 0.5) / jobs.length) * (1 - T.windows), 0.12]);
const STOPS = stopsAttr(holdStops(HOLDS));

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const paragraphs = (s: string) => s.split(/\n\n+/).slice(0, 3);

const logoTileBg = (src: string) =>
  /tesla/i.test(src) ? "#e82126" : /lockheed/i.test(src) ? "#122446" : /montreal/i.test(src) ? "#ff0000" : "var(--surface-light)";

function RoleDetails({ job }: { job: PortfolioItem }) {
  return (
    <>
      <div className="flex items-center gap-4">
        {job.image && (
          <span
            className="flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-[var(--border-light)]"
            style={{ backgroundColor: logoTileBg(job.image) }}
          >
            <img src={job.image} alt="" className="h-full w-full object-contain" />
          </span>
        )}
        <div>
          <h3 className="text-2xl text-[var(--text-on-light)]">{job.title}</h3>
          <p className="text-[15px] text-[var(--text-on-light-secondary)]">{job.subtitle.split(" · ").join(", ")}</p>
          <p className="mt-0.5 text-sm tabular-nums text-[var(--text-on-light-secondary)]">{job.date}</p>
        </div>
      </div>
      {/* extra paragraphs only on tall windows (.more-paras), so the pinned screen never overflows */}
      <div className="more-paras mt-4 max-w-[34rem] space-y-3 text-[15px] leading-[1.6] text-[var(--text-on-light-secondary)]">
        {paragraphs(job.details).map((para) => (
          <p key={para}>{para}</p>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap gap-1.5">
        {job.skills.map((s) => (
          <span key={s} className="tag">
            {s}
          </span>
        ))}
      </div>
      <Link
        href={`/portfolio/${job.slug}`}
        aria-label={`Read the case study: ${job.title}`}
        className="link phone-tall-only mt-2 inline-flex min-h-11 items-center text-sm font-medium"
      >
        Read the case study
      </Link>
    </>
  );
}

/** Reduced motion: no pinned hinge, roles as a plain list. */
function StaticRoles({ id }: { id: string }) {
  return (
    <section id={id} data-theme="light" className="light border-t border-[var(--border-light)] px-6 md:px-10 xl:px-16 py-28">
      <div className="mx-auto max-w-3xl">
        <h2 className="reveal-heading text-[clamp(2.25rem,4.5vw,3.75rem)]">
<span className="block">Where I&apos;ve worked.</span>
</h2>
        <div className="mt-12 space-y-14">
          {jobs.map((job) => (
            <article key={job.id}>
              <RoleDetails job={job} />
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function ExperienceChapter({ id }: { id: string }) {
  const webgl = useWebGL();
  const reduced = useReducedMotionSafe() || !webgl;
  return reduced ? <StaticRoles id={id} /> : <PinnedRoles id={id} />;
}

function PinnedRoles({ id }: { id: string }) {
  const ref = useRef<HTMLElement>(null);
  const p = useSmoothProgress(ref, HOLDS);
  const track = useTransform(p, (v) => clamp((v - T.windows) / (1 - T.windows), 0, 0.9999) * jobs.length);
  const [active, setActive] = useState(0);
  useMotionValueEvent(track, "change", (v) => setActive(Math.min(jobs.length - 1, Math.floor(v))));
  // the first role arrives with the lid, so the column under the heading is never left empty for long
  const detailsOpacity = useMap(p, [0, 0.05], [0, 1]);
  const detailsHidden = useHiddenBelow(detailsOpacity);
  // lid: lying on the deck (PI/2) → open, leaning slightly back
  const lid = useMap(p, T.lid, [Math.PI / 2, -0.22]);
  const screenOn = useMap(p, T.screen, [0, 1]);

  return (
    <section ref={ref} id={id} data-theme="light" data-stops={STOPS} className="light relative border-t border-[var(--border-light)]" style={{ height: `${110 + jobs.length * 80}svh` }}>
      <div className="sticky top-0 flex h-[100svh] items-center overflow-hidden pt-14">
        <div className="relative mx-auto grid w-full max-w-[1480px] grid-cols-[minmax(0,1fr)] items-center gap-6 px-6 md:px-10 xl:px-16 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] md:gap-8 lg:gap-10">
          <div className="relative order-2 md:order-1">
            <h2 className="reveal-heading text-[clamp(2rem,4.5vw,3.75rem)] text-[var(--text-on-light)]">
<span className="block">Where I&apos;ve worked.</span>
</h2>
            {/* every role sits in the same grid cell, so the block is always as tall as the longest role: the heading
                and laptop never shift when the company changes, and the swap is instant (no blank frame between roles) */}
            <motion.div
              style={{ opacity: detailsOpacity }}
              aria-hidden={detailsHidden || undefined}
              inert={detailsHidden}
              className="relative mt-5 grid md:mt-7"
            >
              {jobs.map((j, i) => {
                const on = i === active;
                return (
                  <motion.div
                    key={j.id}
                    aria-hidden={!on || undefined}
                    inert={!on}
                    className="[grid-area:1/1]"
                    style={{ visibility: on ? "visible" : "hidden" }}
                    initial={false}
                    animate={on ? { opacity: [0.35, 1], y: [6, 0] } : { opacity: 0, y: 0 }}
                    transition={{ duration: on ? 0.22 : 0 }}
                  >
                    <RoleDetails job={j} />
                  </motion.div>
                );
              })}
            </motion.div>
          </div>
          <div className="relative order-1 h-[min(270px,33svh)] min-w-0 max-md:[@media(max-height:600px)]:h-[25svh] sm:h-[min(300px,40svh)] md:order-2 md:h-[min(620px,calc(100svh-150px))]">
            <DeviceSkeleton kind="laptop" />
            <Laptop3D jobs={jobs} lid={lid} screenOn={screenOn} track={track} />
          </div>
        </div>
      </div>
    </section>
  );
}
