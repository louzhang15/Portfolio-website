"use client";

import { motion, useMotionTemplate, useMotionValueEvent, useScroll, useSpring, useTransform, type MotionValue } from "framer-motion";
import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { useMap } from "./devices";

/** `note` is a small factual line under the copy (no eyebrows above headings: DESIGN.md §3). */
export type Beat = {
  start: number;
  end: number;
  title: string;
  body: string;
  tools?: string[];
  note?: string;
  /** a row of real company logos, read faster than a sentence of names */
  logos?: boolean;
  status?: string;
  actions?: ReactNode;
  pad?: number;
};

/**
 * Each fade fills exactly half the gap to its neighbours: the outgoing beat reaches 0 at the gap's midpoint, where
 * the incoming one starts, so two headings never show at once and the blank moment is a single point. Timelines keep
 * their gaps short (≤ 0.04 of the track) so a copy block is readable on almost every frame.
 */
export const withPads = (timeline: Beat[]): Beat[] =>
  timeline.map((b, i) => {
    const before = i > 0 ? b.start - timeline[i - 1].end : Infinity;
    const after = i < timeline.length - 1 ? timeline[i + 1].start - b.end : Infinity;
    return { ...b, pad: Math.min(0.04, before / 2, after / 2) };
  });

/** The page's one orchestrated load moment: the name rises word by word. */
export function HeroName({ text }: { text: string }) {
  return (
    <h1 className="text-[clamp(2.75rem,7.5vw,7.5rem)] text-[var(--text)]">
      {text.split(" ").map((w, i) => (
        <span key={w} className="word-mask mr-[0.22em]">
          <span style={{ animationDelay: `${150 + i * 90}ms` }}>{w}</span>
        </span>
      ))}
    </h1>
  );
}

/**
 * True while `value` sits below `threshold`. State flips only on crossings, so a scroll-driven opacity can drive
 * `inert` / `aria-hidden` without re-rendering every frame.
 */
export function useHiddenBelow(value: MotionValue<number>, threshold = 0.05) {
  const [hidden, setHidden] = useState(() => value.get() < threshold);
  useMotionValueEvent(value, "change", (v) => setHidden(v < threshold));
  return hidden;
}

/** Availability line for recruiters: plain text, no dot, no pill. */
export const AVAILABILITY = "Open to 2027 internship opportunities";
export function OpenTo({ text = AVAILABILITY, className = "" }: { text?: string; className?: string }) {
  return (
    <p className={`w-fit text-[14px] font-medium text-[var(--text-secondary)] ${className}`}>
      {text}
    </p>
  );
}

const INTERNSHIPS = [
  { name: "Tesla", src: "/logo/tesla.jpg", slug: "tesla", bg: "#e82126", width: 1200, height: 800, scale: 1.35 },
  { name: "Lockheed Martin", src: "/logo/Lockheed.webp", slug: "lockheed-martin", bg: "#122446", width: 1200, height: 628, scale: 1.12 },
  { name: "City of Montréal", src: "/logo/city-of-montreal.gif", slug: "city-of-montreal", bg: "#ff0000", width: 1140, height: 570, scale: 1.2 },
];

export function InternLogos({ className = "" }: { className?: string }) {
  return (
    <div className={`intro-internships w-full max-w-[26rem] ${className}`}>
      <p className="mb-1.5 text-xs font-semibold text-[var(--text-secondary)]">Interned at</p>
      <ul role="list" className="grid grid-cols-3 gap-2">
        {INTERNSHIPS.map((c) => (
          <li key={c.slug}>
            <a
              href={`/portfolio/${c.slug}`}
              className="group flex h-full min-h-11 flex-col overflow-hidden rounded-md border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--border-hover)]"
            >
              <span className="intro-internship-mark block h-8 overflow-hidden sm:h-12" style={{ background: c.bg }}>
                <Image src={c.src} alt="" width={c.width} height={c.height} sizes="180px" className="h-full w-full object-contain" style={{ scale: c.scale }} />
              </span>
              <span className="flex flex-1 items-center justify-center px-1 py-1 text-center text-xs font-semibold leading-tight text-[var(--text)] group-hover:underline">
                {c.name}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function BeatCopy({ progress, beat, hero }: { progress: MotionValue<number>; beat: Beat; hero?: boolean }) {
  const pad = beat.pad ?? 0.03;
  const range = [Math.max(0, beat.start - pad), beat.start, beat.end, Math.min(1, beat.end + pad)];
  const first = beat.start === 0;
  const last = beat.end === 1;
  const opacity = useMap(progress, range, [first ? 1 : 0, 1, 1, last ? 1 : 0]);
  const y = useMap(progress, range, [first ? 0 : 24, 0, 0, last ? 0 : -24]);
  // the heading rises out of a mask line on the way in and lifts out of it on the way out, scrubbed by the scroll
  // (a clip-path reveal: the type moves, the window it shows through stays put)
  const still = useReducedMotionSafe();
  const rise = useMap(progress, range, [first || still ? 0 : 120, 0, 0, last || still ? 0 : -120]);
  const riseY = useMotionTemplate`${rise}%`;
  // faded-out beats still sit in the DOM: keep them out of the tab order and the accessibility tree
  const hidden = useHiddenBelow(opacity);
  return (
    <motion.div
      style={{ opacity, y }}
      aria-hidden={hidden || undefined}
      inert={hidden}
      className={`absolute inset-0 flex flex-col justify-center ${hero ? "intro-hero-copy" : ""}`}
    >
      {hero ? (
        <HeroName text={beat.title} />
      ) : (
        <h2 className="reveal-mask text-[clamp(2.25rem,4.5vw,3.75rem)] text-[var(--text)]">
          <motion.span className="block" style={{ y: riseY }}>
            {beat.title}
          </motion.span>
        </h2>
      )}
      <p className="mt-3 max-w-[34rem] text-base leading-[1.55] sm:mt-5 text-[var(--text-secondary)] sm:text-lg 2xl:max-w-[40rem] 2xl:text-xl">{beat.body}</p>
      {beat.tools && (
        <div className="mt-4 flex max-w-md flex-wrap gap-1.5 sm:mt-5">
          {beat.tools.map((t) => (
            <span key={t} className="tag">
              {t}
            </span>
          ))}
        </div>
      )}
      {beat.logos && <InternLogos className="mt-3 sm:mt-5" />}
      {beat.note && <p className="phone-tall-only mt-3 max-w-[34rem] sm:mt-4 text-sm text-[var(--text-tertiary)] 2xl:max-w-[40rem] 2xl:text-base">{beat.note}</p>}
      {beat.status && <OpenTo text={beat.status} className="mt-3 sm:mt-4" />}
      {beat.actions && <div className="intro-hero-actions mt-5 flex flex-wrap gap-3 sm:mt-7">{beat.actions}</div>}
    </motion.div>
  );
}

/**
 * Scales a fixed-size device to whatever box it is given, at any width and height. Tailwind scale classes only
 * knew the width, so on short or mid-width windows devices ran under the nav and pushed copy off-screen.
 */
export function Fit({ w, h, max = 1, children }: { w: number; h: number; max?: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setScale(Math.min(max, width / w, height / h));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [w, h, max]);
  return (
    <div ref={ref} className="relative h-full min-h-0 w-full min-w-0">
      <div
        className="absolute left-1/2 top-1/2 flex items-center justify-center"
        style={{ width: w, height: h, transform: `translate(-50%, -50%) scale(${scale})`, visibility: scale ? "visible" : "hidden" }}
      >
        {children}
      </div>
    </div>
  );
}

/** Pinned dark stage shared by the watch and phone chapters: key light, copy left, device right. */
export function DeviceStage({
  copy,
  device,
  overlay,
  backdrop,
  shadow,
}: {
  copy: ReactNode;
  device: ReactNode;
  overlay?: ReactNode;
  /** drawn over the studio wash and under the copy and device */
  backdrop?: ReactNode;
  shadow?: MotionValue<number>;
}) {
  return (
    <div className="sticky top-0 h-[100svh] overflow-hidden">
      <div
        className="absolute inset-0"
        style={{
          // soft studio wash: a warm key from the accent, a cool fill opposite (Stripe/Apple-style, very low contrast)
          background:
            "radial-gradient(55% 60% at 75% 10%,rgba(var(--accent-rgb),0.09),transparent 70%),radial-gradient(45% 55% at 10% 90%,rgba(96,120,160,0.08),transparent 70%)",
        }}
      />
      {backdrop}
      <div className="device-stage-layout relative mx-auto grid h-full max-w-[1480px] grid-rows-[minmax(0,1fr)_auto] items-center gap-2 px-6 pb-5 pt-16 md:px-10 xl:px-16 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] md:grid-rows-1 md:gap-8 md:pb-6">
        <div className="device-stage-copy relative order-2 h-[min(390px,56svh)] md:order-1 md:h-[400px] 2xl:h-[480px]">{copy}</div>
        <div className="device-stage-visual relative order-1 flex h-full min-h-0 items-center justify-center md:order-2 md:-mb-6">
          <motion.div
            className="absolute bottom-[12%] h-10 w-72 rounded-[50%] bg-[var(--mat-black)] blur-2xl"
            style={{ opacity: shadow ?? 0.5 }}
          />
          {device}
        </div>
      </div>
      {overlay}
    </div>
  );
}

/** A rest on the timeline: progress `at` holds still for `len` of the chapter's scroll track. */
export type Hold = [at: number, len: number];

/**
 * Raw scroll → timeline, with flat stretches at each hold. The scroll itself stays native (no scroll-jacking): the
 * animation simply waits on its readable moments, so the page feels heavier there. Holds must sit strictly inside
 * (0, 1), sorted; everything between them shares the remaining track linearly.
 */
function holdCurve(holds: Hold[]): [number[], number[]] {
  const move = 1 - holds.reduce((s, [, len]) => s + len, 0);
  const raw = [0];
  const out = [0];
  let rested = 0;
  for (const [at, len] of holds) {
    raw.push(at * move + rested, at * move + rested + len);
    out.push(at, at);
    rested += len;
  }
  raw.push(1);
  out.push(1);
  return [raw, out];
}

/**
 * Where each hold sits on the raw scroll track (its middle), for the step arrows: a step lands the animation at rest.
 * Written to a section as `data-stops` (fractions of its track, comma-separated); StepNav reads them from the DOM.
 */
export function holdStops(holds: Hold[]): number[] {
  const move = 1 - holds.reduce((s, [, len]) => s + len, 0);
  let rested = 0;
  return holds.map(([at, len]) => {
    const mid = at * move + rested + len / 2;
    rested += len;
    return mid;
  });
}
export const stopsAttr = (stops: number[]) => stops.map((v) => v.toFixed(4)).join(",");

/**
 * A chapter's scroll progress (0 → 1 across its pinned track), eased through a spring so every scroll-driven
 * animation glides into place instead of stepping with the wheel. Light damping keeps it responsive; the spring
 * also eases into and out of each hold.
 */
export function useSmoothProgress(ref: React.RefObject<HTMLElement | null>, holds: Hold[] = []) {
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const [raw, out] = holdCurve(holds);
  const timeline = useTransform(scrollYProgress, raw, out);
  return useSpring(timeline, { stiffness: 170, damping: 34, mass: 0.35, restDelta: 0.0005 });
}

/**
 * True when the browser can create a WebGL context and the device is not very low-end. Flips to false for good once
 * the 3D canvas reports a lost context (`proto:webgl-lost`), so the page drops to the static layouts.
 */
let webgl: boolean | null = null;
let lost = false;
const hasWebGL = () => {
  if (lost) return false;
  if (webgl === null) {
    try {
      // two cores or fewer can't hold the shared canvas at a usable frame rate. iOS Safari may under-report cores
      // (privacy rounding), and every iPhone that runs a current Safari handles the canvas, so it is never "low end".
      const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
      const lowEnd = !ios && (navigator.hardwareConcurrency ?? 8) <= 2;
      const c = document.createElement("canvas");
      const gl = c.getContext("webgl2") || c.getContext("webgl");
      webgl = !lowEnd && !!gl;
      // release the probe right away: iOS caps live contexts and memory, and a leaked probe counts against both
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      webgl = false;
    }
  }
  return webgl;
};
/**
 * Where the reader was when the page swapped layouts: the chapter under the middle of the screen and how far into it.
 * The static layouts are thousands of pixels shorter than the scroll-driven ones, so without this an iPhone that
 * drops its WebGL context mid-scroll throws the reader back up the page. DeviceEcosystem restores it after the swap.
 */
export let swapAnchor: { id: string; at: number } | null = null;
export const takeSwapAnchor = () => {
  const a = swapAnchor;
  swapAnchor = null;
  return a;
};
const captureAnchor = () => {
  const mid = window.innerHeight / 2;
  for (const el of document.querySelectorAll<HTMLElement>("main.proto > section[id]")) {
    const r = el.getBoundingClientRect();
    if (r.top <= mid && r.bottom > mid) {
      swapAnchor = { id: el.id, at: Math.min(1, Math.max(0, (mid - r.top) / r.height)) };
      return;
    }
  }
};
const subscribeWebGL = (notify: () => void) => {
  const onLost = () => {
    if (!lost) captureAnchor();
    lost = true;
    notify();
  };
  window.addEventListener("proto:webgl-lost", onLost);
  return () => window.removeEventListener("proto:webgl-lost", onLost);
};
export const useWebGL = () => useSyncExternalStore(subscribeWebGL, hasWebGL, () => true);

/**
 * prefers-reduced-motion, hydration-safe. framer's useReducedMotion is null on the server and true on the client's
 * first render, so the page rendered different layouts on each side and React threw the server HTML away. The server
 * snapshot here is `false`: hydrate the animated layout, then switch once mounted.
 */
const REDUCE = "(prefers-reduced-motion: reduce)";
const subscribeReduced = (notify: () => void) => {
  const q = window.matchMedia(REDUCE);
  q.addEventListener("change", notify);
  return () => q.removeEventListener("change", notify);
};
export const useReducedMotionSafe = () =>
  useSyncExternalStore(subscribeReduced, () => window.matchMedia(REDUCE).matches, () => false);

/** Buttons (DESIGN.md §4). */
export const btn =
  "inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 text-[15px] font-medium transition-[transform,background-color,border-color] duration-200 hover:-translate-y-px active:translate-y-0 active:scale-[0.98]";
export const btnPrimaryDark = `${btn} hero-glass-action hero-glass-primary`;
export const btnGhostDark = `${btn} hero-glass-action hero-glass-secondary`;
export const btnPrimaryLight = `${btn} bg-[var(--text-on-light)] text-[var(--bg-light)] hover:bg-[var(--mat-graphite)]`;
export const btnGhostLight = `${btn} border border-[var(--border-light)] text-[var(--text-on-light)] hover:border-[var(--border-light-hover)] hover:bg-[var(--surface-light)]`;

export const CONTACT = {
  email: "louzhang15@gmail.com",
  github: "https://github.com/louzhang15",
  linkedin: "https://www.linkedin.com/in/louis-zhang-ba2a17284/",
};

/**
 * Pointer-lag blueprint spotlight: a CAD drafting grid revealed softly around mouse cursors,
 * updating CSS variables and an optional desktop coordinate readout without React re-renders.
 */
function useBlueprintTracker(
  gridRef: React.RefObject<HTMLDivElement | null>,
  coordRef?: React.RefObject<HTMLDivElement | null>,
) {
  const still = useReducedMotionSafe();
  useEffect(() => {
    const el = gridRef.current;
    if (!el || still || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const at = { x: 0, y: 0 };
    const to = { x: 0, y: 0 };
    let raf = 0;
    let shown = false;
    const tick = () => {
      at.x += (to.x - at.x) * 0.14;
      at.y += (to.y - at.y) * 0.14;
      el.style.setProperty("--bx", `${at.x.toFixed(1)}px`);
      el.style.setProperty("--by", `${at.y.toFixed(1)}px`);
      if (coordRef?.current) {
        coordRef.current.textContent = `X ${String(Math.max(0, Math.round(at.x))).padStart(4, "0")} · Y ${String(Math.max(0, Math.round(at.y))).padStart(4, "0")} PX`;
      }
      raf = Math.abs(to.x - at.x) + Math.abs(to.y - at.y) > 0.5 ? requestAnimationFrame(tick) : 0;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = el.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
        if (shown) {
          shown = false;
          el.style.setProperty("--bo", "0");
          if (coordRef?.current) coordRef.current.style.opacity = "0";
        }
        return;
      }
      to.x = e.clientX - r.left;
      to.y = e.clientY - r.top;
      if (!shown) {
        at.x = to.x;
        at.y = to.y;
        shown = true;
        el.style.setProperty("--bo", "1");
        if (coordRef?.current) coordRef.current.style.opacity = "0.75";
      }
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const leave = () => {
      shown = false;
      el.style.setProperty("--bo", "0");
      if (coordRef?.current) coordRef.current.style.opacity = "0";
    };
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, [gridRef, coordRef, still]);
}

export function HeroBlueprint({ progress }: { progress: MotionValue<number> }) {
  const ref = useRef<HTMLDivElement>(null);
  const coordRef = useRef<HTMLDivElement>(null);
  const fade = useMap(progress, [0, 0.08], [1, 0]);
  useBlueprintTracker(ref, coordRef);
  return (
    <motion.div aria-hidden="true" style={{ opacity: fade }} className="pointer-events-none absolute inset-0">
      <div ref={ref} className="hero-blueprint absolute inset-0" />
      <div
        ref={coordRef}
        className="pointer-events-none absolute bottom-6 right-8 hidden font-mono text-[11px] tabular-nums tracking-[0.12em] text-[var(--text-tertiary)] transition-opacity duration-300 lg:block"
        style={{ opacity: 0 }}
      />
    </motion.div>
  );
}

export function FooterBlueprint() {
  const ref = useRef<HTMLDivElement>(null);
  useBlueprintTracker(ref);
  return <div ref={ref} aria-hidden="true" className="hero-blueprint pointer-events-none absolute inset-0" />;
}
