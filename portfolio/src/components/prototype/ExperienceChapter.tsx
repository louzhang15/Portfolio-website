"use client";

import { motion, useMotionValueEvent, useScroll, useTransform } from "framer-motion";
import DeviceSkeleton, { or2D } from "./DeviceSkeleton";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRef, useState } from "react";
import { internships, type PortfolioItem } from "@/lib/portfolio";
import { useMap } from "./devices";
import { useWebGL, useSmoothProgress, type Hold, useReducedMotionSafe, holdStops, stopsAttr } from "./stage";

const Laptop3D = dynamic(() => import("./three/Laptop3D").catch(or2D), { ssr: false });

/** Most recent first (internships are already sorted that way). */
const jobs = internships.filter((i) => i.status === "active");

/** The lid opens while the chapter scrolls into view, so the first role is on screen the moment it pins. */
const LID = [0.3, 0.9];
/** Rests: each role, centred in its slice of the window track, so its card and copy can be read. */
const HOLDS: Hold[] = jobs.map((_, j) => [(j + 0.5) / jobs.length, 0.12]);
const STOPS = stopsAttr(holdStops(HOLDS));

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const paragraphs = (s: string) => s.split(/\n\n+/).slice(0, 3);

const logoTileBg = (src: string) =>
  /tesla/i.test(src) ? "#e82126" : /lockheed/i.test(src) ? "#122446" : /montreal/i.test(src) ? "#ff0000" : "var(--surface-light)";

/** `logo`: only the static list needs it; the pinned chapter shows the mark on the laptop. */
function RoleDetails({ job, logo }: { job: PortfolioItem; logo?: boolean }) {
  return (
    <>
      <div>
        {logo && job.image && (
          <span
            className="mb-4 flex h-12 w-16 items-center justify-center overflow-hidden rounded-[10px] border border-[var(--border-light)]"
            style={{ backgroundColor: logoTileBg(job.image) }}
          >
            <img src={job.image} alt="" className="h-full w-full object-contain" />
          </span>
        )}
        <div>
          <h3 className="text-title text-[var(--text-on-light)]">{job.title}</h3>
          <p className="mt-2 text-base text-[var(--text)]">{job.subtitle.split(" · ").join(", ")}</p>
          <p className="mt-1 text-sm tabular-nums text-[var(--text-secondary)]">{job.date}</p>
        </div>
      </div>
      {/* extra paragraphs only on tall windows (.more-paras), so the pinned screen never overflows */}
      <div className="more-paras mt-4 max-w-[34rem] space-y-4 text-base leading-[1.6] text-[var(--text-secondary)]">
        {paragraphs(job.details).map((para) => (
          <p key={para}>{para}</p>
        ))}
      </div>
      <div className="phone-tall-only mt-6 flex flex-wrap gap-2">
        {job.skills.map((s) => (
          <span key={s} className="tag">
            {s}
          </span>
        ))}
      </div>
      <Link
        href={`/portfolio/${job.slug}`}
        aria-label={`Role details: ${job.title}`}
        className="link phone-tall-only mt-2 inline-flex min-h-11 items-center text-sm font-medium"
      >
        Role details
      </Link>
    </>
  );
}

/** Reduced motion: no pinned hinge, roles as a plain list. */
function StaticRoles({ id }: { id: string }) {
  return (
    <section id={id} data-theme="light" className="light border-t border-[var(--border-light)] px-6 md:px-10 xl:px-16 py-28">
      <div className="mx-auto max-w-3xl">
        <h2 className="reveal-heading text-title">
<span className="block">Where I&apos;ve worked.</span>
</h2>
        <div className="mt-12 space-y-16">
          {jobs.map((job) => (
            <article key={job.id}>
              <RoleDetails job={job} logo />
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
  const track = useTransform(p, (v) => clamp(v, 0, 0.9999) * jobs.length);
  const [active, setActive] = useState(0);
  useMotionValueEvent(track, "change", (v) => setActive(Math.min(jobs.length - 1, Math.floor(v))));
  // lid: lying on the deck (PI/2) → open, leaning slightly back
  const { scrollYProgress: enter } = useScroll({ target: ref, offset: ["start end", "start start"] });
  const lid = useMap(enter, LID, [Math.PI / 2, -0.22]);
  const screenOn = useMap(enter, [0.5, 0.8], [0, 1]);

  return (
    <section ref={ref} id={id} data-theme="light" data-stops={STOPS} className="white relative" style={{ height: `${110 + jobs.length * 80}svh` }}>
      <div className="sticky top-0 flex h-[100svh] items-center overflow-hidden pt-16">
        <div aria-hidden className="scene absolute inset-0" />
        <div className="relative mx-auto grid w-full max-w-[1480px] grid-cols-[minmax(0,1fr)] items-center gap-6 px-6 md:px-10 xl:px-16 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] md:gap-8 lg:gap-10">
          <div className="relative order-2 md:order-1">
            {/* the employer is the headline, so the chapter's own title stays a size down */}
            <h2 className="text-2xl text-[var(--text-secondary)]">Where I&apos;ve worked</h2>
            {/* every role sits in the same grid cell, so the block is always as tall as the longest role: the heading
                and laptop never shift when the company changes, and the swap is instant (no blank frame between roles) */}
            <div className="relative mt-4 grid md:mt-8">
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
            </div>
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
