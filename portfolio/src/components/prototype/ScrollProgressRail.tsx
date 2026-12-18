"use client";

import { useEffect, useRef, useState } from "react";

type RailChapter = { id: string; label: string };

const TRACK_PX = 184;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

const shortLabel = (label: string) =>
  label === "Lunar Transport" ? "Lunar" : label;

export default function ScrollProgressRail({
  chapters,
}: {
  chapters: ReadonlyArray<RailChapter>;
}) {
  const vFillRef = useRef<HTMLSpanElement>(null);
  const vCursorRef = useRef<HTMLSpanElement>(null);
  const hTrackRef = useRef<HTMLDivElement>(null);
  const hFillRef = useRef<HTMLSpanElement>(null);
  const hCursorRef = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (!chapters.length) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let tops: number[] = [];
    let scrollHeight = 0;
    let hTrackWidth = 0;

    let target = 0;
    let current = 0;
    let raf = 0;
    let lastTime = 0;

    const applyVisual = (v: number) => {
      if (vFillRef.current) {
        vFillRef.current.style.transform = `scaleY(${v})`;
      }
      if (vCursorRef.current) {
        vCursorRef.current.style.transform = `translate3d(-50%, ${v * TRACK_PX}px, 0)`;
      }
      if (hFillRef.current) {
        hFillRef.current.style.transform = `scaleX(${v})`;
      }
      if (hCursorRef.current) {
        hCursorRef.current.style.transform = `translate3d(${v * hTrackWidth}px, -50%, 0)`;
      }
    };

    const syncLayout = () => {
      const sy = window.scrollY;
      tops = chapters.map((c) => {
        const el = document.getElementById(c.id);
        return el ? el.getBoundingClientRect().top + sy : 0;
      });
      scrollHeight = document.documentElement.scrollHeight;
      hTrackWidth = hTrackRef.current?.clientWidth ?? 0;
    };

    const step = (now: number) => {
      const dt = lastTime ? Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000)) : 0.016;
      lastTime = now;
      const alpha = 1 - Math.exp(-dt * 12);
      current += (target - current) * alpha;

      if (Math.abs(target - current) < 0.0004) {
        current = target;
        applyVisual(current);
        raf = 0;
        lastTime = 0;
        return;
      }

      applyVisual(current);
      raf = requestAnimationFrame(step);
    };

    const measure = (immediate = false) => {
      if (document.documentElement.scrollHeight !== scrollHeight || tops.length !== chapters.length) {
        syncLayout();
      }
      const probe = window.innerHeight * 0.5;
      const sy = window.scrollY;

      let nextActive = 0;
      for (let i = 0; i < tops.length; i++) {
        if (tops[i] - sy <= probe) nextActive = i;
      }
      if (sy + window.innerHeight >= scrollHeight - 24) {
        nextActive = chapters.length - 1;
      }

      let nextTarget = 1;
      if (chapters.length > 1 && nextActive < chapters.length - 1) {
        const startY = nextActive === 0 ? 0 : tops[nextActive] - probe;
        const endY = tops[nextActive + 1] - probe;
        const segProgress = clamp01((sy - startY) / Math.max(1, endY - startY));
        nextTarget = (nextActive + segProgress) / (chapters.length - 1);
      }

      target = nextTarget;
      setActive((prev) => (prev === nextActive ? prev : nextActive));

      if (immediate || reduceMotion.matches) {
        if (raf) {
          cancelAnimationFrame(raf);
          raf = 0;
          lastTime = 0;
        }
        current = target;
        applyVisual(current);
        return;
      }

      if (!raf) {
        lastTime = 0;
        raf = requestAnimationFrame(step);
      }
    };

    const onScroll = () => measure(false);
    const onResize = () => {
      syncLayout();
      measure(true);
    };
    const onLoad = () => {
      syncLayout();
      measure(false);
    };

    syncLayout();
    measure(true);

    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            syncLayout();
            measure(false);
          })
        : null;
    ro?.observe(document.body);

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    window.addEventListener("load", onLoad);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      ro?.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("load", onLoad);
    };
  }, [chapters]);

  const currentLabel = chapters[active]?.label ?? "";

  return (
    <>
      <nav
        aria-label="Page scroll progress"
        className="fixed left-3 top-1/2 z-30 hidden w-7 -translate-y-1/2 flex-col items-center gap-4 xl:flex"
      >
        <div className="relative flex h-[208px] w-7 flex-col items-center justify-between">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3 left-1/2 top-3 w-px -translate-x-1/2 bg-[var(--border-hover)]"
          />
          <span
            ref={vFillRef}
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3 left-1/2 top-3 w-[2px] -translate-x-1/2 origin-top rounded-full bg-[var(--accent)] will-change-transform"
            style={{ transform: "scaleY(0)" }}
          />
          <span
            ref={vCursorRef}
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-3 z-20 -mt-px h-[2px] w-3.5 rounded-full bg-[var(--accent)] will-change-transform"
            style={{ transform: "translate3d(-50%, 0px, 0)" }}
          />

          {chapters.map((c, i) => {
            const isActive = i === active;
            const isPast = i < active;
            const tickClass =
              isPast || isActive
                ? "h-px w-1.5 rounded-full bg-[var(--accent)] opacity-85 transition-[width,background-color,opacity] duration-200 group-hover:w-3 group-hover:opacity-100"
                : "h-px w-1.5 rounded-full bg-[var(--border-hover)] transition-[width,background-color] duration-200 group-hover:w-3 group-hover:bg-[var(--text)]";
            return (
              <a
                key={c.id}
                href={`#${c.id}`}
                aria-label={`Jump to ${c.label} (${i + 1} of ${chapters.length})`}
                aria-current={isActive ? "location" : undefined}
                className="group relative z-10 flex h-6 w-7 items-center justify-center rounded-full"
              >
                <span aria-hidden="true" className={tickClass} />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-full ml-2 -translate-x-1 whitespace-nowrap rounded-[var(--radius-md)] bg-[var(--mat-graphite)] px-2.5 py-1 text-[11px] font-medium tracking-wide text-[var(--mat-alu-hi)] opacity-0 shadow-sm transition-[opacity,transform] duration-150 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
                >
                  {c.label}
                </span>
              </a>
            );
          })}
        </div>

        <span
          key={active}
          className="scroll-rail-label select-none font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--text-secondary)]"
        >
          {shortLabel(currentLabel)}
        </span>
      </nav>

      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-12 z-30 h-2 bg-[linear-gradient(to_bottom,rgba(var(--bg-rgb),0.72),transparent)] px-4 xl:hidden"
      >
        <div
          ref={hTrackRef}
          className="relative flex h-full w-full items-center justify-between"
        >
          <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-[var(--border-hover)]" />
          <span
            ref={hFillRef}
            className="absolute inset-x-0 top-1/2 h-[2px] -translate-y-1/2 origin-left rounded-full bg-[var(--accent)] will-change-transform"
            style={{ transform: "scaleX(0)" }}
          />
          <span
            ref={hCursorRef}
            className="absolute left-0 top-1/2 -ml-px h-[7px] w-[2px] rounded-full bg-[var(--accent)] will-change-transform"
            style={{ transform: "translate3d(0px, -50%, 0)" }}
          />
          {chapters.map((c, i) => (
            <span
              key={c.id}
              className={
                i <= active
                  ? "relative h-[4px] w-px bg-[var(--accent)] opacity-75 transition-colors duration-200"
                  : "relative h-[4px] w-px bg-[var(--border-hover)] transition-colors duration-200"
              }
            />
          ))}
        </div>
      </div>
    </>
  );
}
