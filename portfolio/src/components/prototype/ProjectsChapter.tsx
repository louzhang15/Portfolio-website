"use client";

import Link from "next/link";
import { useMotionValueEvent, useScroll } from "framer-motion";
import { useLayoutEffect, useRef, useState } from "react";
import { allProjects, type Group } from "./projectData";
import { Detail, Filters, Rail, Showcase, filterList, type Filter } from "./ProjectsParts";
import { stopsAttr, useReducedMotionSafe } from "./stage";

/** Projects step inside this window of the chapter's own scroll track. */
const STEP = [0.05, 0.97];
/** Scroll length per project, so a filtered list gets a shorter track rather than coarse steps. */
const VH_PER_PROJECT = 32;

type Props = { id: string; groups: Group[]; title: string; intro: string; canvasHref?: string };

/** One chapter per kind of work (hardware, software), each stepping through its own projects. */
export default function ProjectsChapter(props: Props) {
  const reduced = useReducedMotionSafe();
  return reduced ? <StaticProjects {...props} /> : <PinnedProjects {...props} />;
}

/** Reduced motion: every project grouped in a plain list. */
function StaticProjects({ id, groups, title, intro, canvasHref }: Props) {
  return (
    <section id={id} data-theme="light" className="light border-t border-[var(--border-light)] px-6 md:px-10 xl:px-16 py-28">
      <div className="mx-auto max-w-[1352px]">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="reveal-heading text-[clamp(2.25rem,4.5vw,3.75rem)]">
              <span className="block">{title}</span>
            </h2>
            <p className="mt-3 max-w-[34rem] text-[1.0625rem] text-[var(--text-on-light-secondary)]">{intro}</p>
          </div>
          {groups.length === 1 && canvasHref && (
            <Link
              href={canvasHref}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-[10px] border border-[var(--border-light)] bg-[var(--surface-light)] px-3.5 text-[13px] font-medium text-[var(--text-on-light)] transition-colors hover:border-[var(--border-light-hover)] hover:bg-[var(--surface-hover)]"
            >
              Infinite canvas ↗
            </Link>
          )}
        </div>
        {groups.map((g) => (
          <div key={g} className="mt-16">
            <h3 className="text-2xl">{g}</h3>
            <div className="mt-8 space-y-14">
              {filterList(g, groups).map((item) => (
                <article key={item.id} className="grid gap-8 lg:grid-cols-2">
                  <Detail item={item} />
                  <Showcase item={item} />
                </article>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function PinnedProjects({ id, groups, title, intro, canvasHref }: Props) {
  const scope = allProjects.filter((p) => groups.includes(p.group));
  const ref = useRef<HTMLElement>(null);
  const [filter, setFilter] = useState<Filter>("All");
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const list = filterList(filter, groups);
  const n = list.length;
  // the track is sized by the filtered list, so raw progress maps straight onto it
  const indexAt = (v: number) => Math.floor(Math.min(0.9999, Math.max(0, (v - STEP[0]) / (STEP[1] - STEP[0]))) * n);
  // state holds a coarse index only, so scrolling re-renders once per project, not once per frame
  const [scrolled, setScrolled] = useState(0);
  useMotionValueEvent(scrollYProgress, "change", (v) => setScrolled(indexAt(v)));
  const active = Math.min(n - 1, scrolled);
  const item = list[active];

  /** Page offset that centres project i inside its slice of the step window. */
  const topFor = (i: number) => {
    const el = ref.current;
    if (!el) return null;
    const at = STEP[0] + ((i + 0.5) / n) * (STEP[1] - STEP[0]);
    return el.getBoundingClientRect().top + window.scrollY + at * (el.offsetHeight - window.innerHeight);
  };
  const pick = (i: number) => {
    const top = topFor(i);
    if (top !== null) window.scrollTo({ top, behavior: "smooth" });
  };

  // a filter change resizes the track; if pinned, land on the new list's first project instead of past the section
  const resetOnFilter = useRef(false);
  const changeFilter = (f: Filter) => {
    if (f === filter) return;
    const r = ref.current?.getBoundingClientRect();
    resetOnFilter.current = Boolean(r && r.top <= 0 && r.bottom >= window.innerHeight);
    setScrolled(0);
    setFilter(f);
  };
  useLayoutEffect(() => {
    if (!resetOnFilter.current) return;
    resetOnFilter.current = false;
    const top = topFor(0);
    if (top !== null) window.scrollTo({ top, behavior: "instant" });
    // topFor reads the new height from the DOM; filter is the only trigger
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  return (
    <section
      ref={ref}
      id={id}
      data-theme="light"
      // one step per project, at the centre of its slice (the same place the rail jumps to)
      data-stops={stopsAttr(list.map((_, i) => STEP[0] + ((i + 0.5) / n) * (STEP[1] - STEP[0])))}
      className="light relative border-t border-[var(--border-light)]"
      style={{ height: `${100 + n * VH_PER_PROJECT}svh` }}>
      <div className="sticky top-0 flex h-[100svh] flex-col justify-start overflow-hidden pb-4 pt-[72px] md:justify-center">
        <div className="mx-auto flex w-full max-w-[1480px] flex-wrap items-end justify-between gap-x-3 gap-y-2 px-6 md:px-10 xl:px-16">
          <div>
            <h2 className="reveal-heading text-[clamp(2rem,4.5vw,3.75rem)]">
<span className="block">{title}</span>
</h2>
            <p className="xtall-only mt-1 hidden max-w-[34rem] text-[15px] text-[var(--text-on-light-secondary)] sm:block">{intro}</p>
          </div>
          {groups.length > 1 ? (
            <Filters options={groups} value={filter} onChange={changeFilter} />
          ) : canvasHref ? (
            <Link
              href={canvasHref}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-[10px] border border-[var(--border-light)] bg-[var(--surface-light)] px-3.5 text-[13px] font-medium text-[var(--text-on-light)] transition-colors hover:border-[var(--border-light-hover)] hover:bg-[var(--surface-hover)]"
            >
              Infinite canvas ↗
            </Link>
          ) : null}
        </div>
        <div className="mx-auto mt-3 grid w-full max-w-[1480px] grid-cols-[minmax(0,1fr)] items-center gap-4 px-6 md:px-10 xl:px-16 md:mt-6 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-8 lg:gap-12">
          {/* every project's copy is stacked in one grid cell, so the block is always as tall as the tallest one
              and the rail below never moves when the project changes */}
          <div className="relative order-2 grid grid-cols-[minmax(0,1fr)] md:order-1">
            {scope.map((p) => {
              const on = p.id === item.id;
              return (
                <div
                  key={p.id}
                  inert={!on}
                  aria-hidden={!on}
                  className={`[grid-area:1/1] transition-[opacity,transform,visibility] ${on ? "visible translate-y-0 opacity-100 delay-150 duration-300" : "invisible translate-y-3 opacity-0 duration-150"}`}
                >
                  <Detail item={p} />
                </div>
              );
            })}
          </div>
          {/* stacked and crossfaded like the copy: swapping one mounted image out before the next mounted left the
              frame empty while it faded and decoded, a visible gap on every step */}
          <div className="order-1 mx-auto grid w-full max-w-[420px] grid-cols-[minmax(0,1fr)] md:order-2 md:max-w-none">
            {scope.map((p) => {
              const on = p.id === item.id;
              return (
                <div
                  key={p.id}
                  aria-hidden={!on}
                  className={`[grid-area:1/1] transition-[opacity,transform,visibility] duration-300 ${on ? "visible scale-100 opacity-100" : "invisible scale-[0.98] opacity-0"}`}
                >
                  <Showcase item={p} eager={on} />
                </div>
              );
            })}
          </div>
        </div>
        <div className="phone-roomy-only mx-auto mt-3 w-full max-w-[1480px] px-6 md:px-10 xl:px-16 md:mt-6">
          <Rail list={list} active={active} onPick={pick} />
        </div>
      </div>
    </section>
  );
}
