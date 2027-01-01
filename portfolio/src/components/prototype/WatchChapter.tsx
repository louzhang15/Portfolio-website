"use client";

import { motion, useMotionValue } from "framer-motion";
import dynamic from "next/dynamic";
import { useRef } from "react";
import DeviceSkeleton, { or2D } from "./DeviceSkeleton";
import { useMap, type Motion } from "./devices";
import { BeatCopy, HERO_BODY, HeroActions, HeroBlueprint, HeroName, HeroShelf, useHiddenBelow, useSmoothProgress, holdStops, stopsAttr, type Beat, type Hold } from "./stage";

const Watch3D = dynamic(() => import("./three/Watch3D").catch(or2D), { ssr: false });

/** Shares of this chapter's own scroll track. */
const T = {
  hero: [0, 0.3],
  notif: [0.06, 0.14, 0.3, 0.36],
  tilt: [0.36, 0.5],
  spread: [0.42, 0.82],
};
/** Rests: the intro with its notification up, then the finished teardown with every layer label readable. */
const HOLDS: Hold[] = [
  [0.22, 0.1],
  [0.86, 0.3],
];
const STOPS = stopsAttr([0, ...holdStops(HOLDS)]);

/** The hero copy and its glass shelf leave together, just before the teardown's own copy arrives. */
const HERO_OUT = [0.35, 0.39];
const TEARDOWN: Beat = {
  start: 0.42,
  end: 1,
  pad: 0.03,
  title: "Every product is an assembly.",
  body: "Band, sensors, cell, board, case, glass: each layer is its own engineering problem.",
  note: "Next: where I've worked.",
};

export default function WatchChapter({ id }: { id: string }) {
  const ref = useRef<HTMLElement>(null);
  const p = useSmoothProgress(ref, HOLDS);
  const one = useMotionValue(1);
  const zero = useMotionValue(0);
  const tilt = useMap(p, T.tilt, [0, 1]);
  const m: Motion = { spread: useMap(p, T.spread, [0, 1]), fade: one, tilt, dive: zero };
  const notif = useMap(p, T.notif, [0, 1, 1, 0]);
  const hero = useMap(p, T.hero, [1.12, 1]);
  const shadow = useMap(tilt, [0, 1], [0.5, 0.2]);
  const copy = useMap(p, HERO_OUT, [1, 0]);
  const shelfY = useMap(p, HERO_OUT, [0, 48]);
  // phones: the scrim outlasts the hero, until the band has swung clear of the teardown headline
  const scrim = useMap(p, [0.56, 0.66], [1, 0]);
  const gone = useHiddenBelow(copy);

  return (
    <section ref={ref} id={id} data-theme="light" data-stops={STOPS} className="white relative h-[240svh]">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <div aria-hidden className="scene absolute inset-0" />
        <HeroBlueprint progress={p} />
        <div aria-hidden className="hero-region pointer-events-none absolute">
          <motion.div className="hero-cast" style={{ opacity: shadow }} />
          <DeviceSkeleton kind="watch" />
        </div>
        {/* the canvas is the whole screen, so the watch is never boxed in and its band runs off the frame */}
        <div className="absolute inset-0">
          <Watch3D m={m} notif={notif} hero={hero} />
        </div>
        {/* phones: the band sinks into the wall before it reaches the copy */}
        <motion.div aria-hidden style={{ opacity: scrim }} className="hero-scrim pointer-events-none absolute inset-0 md:hidden" />

        <motion.div
          style={{ opacity: copy }}
          aria-hidden={gone || undefined}
          inert={gone}
          className="hero-layout absolute inset-0 mx-auto flex max-w-[1480px] flex-col justify-end gap-4 px-6 pb-4 md:gap-6 pt-16 md:px-10 md:pb-10 xl:px-16"
        >
          <div className="hero-copy flex flex-col justify-center md:w-[42%] md:flex-1">
            <HeroName text="Louis Zhang" />
            <p className="hero-body mt-4 max-w-[28rem] text-base text-[var(--text)] md:mt-6">{HERO_BODY}</p>
            <div className="mt-4 flex flex-wrap gap-2 sm:gap-4 md:mt-8">
              <HeroActions />
            </div>
          </div>
          <motion.div style={{ y: shelfY }}>
            <HeroShelf />
          </motion.div>
        </motion.div>

        <div className="pointer-events-none absolute inset-0 mx-auto max-w-[1480px] px-6 md:px-10 xl:px-16">
          <div className="relative h-full max-md:mt-[56svh] max-md:h-[40svh] md:w-[40%]">
            <BeatCopy progress={p} beat={TEARDOWN} />
          </div>
        </div>
      </div>
    </section>
  );
}
