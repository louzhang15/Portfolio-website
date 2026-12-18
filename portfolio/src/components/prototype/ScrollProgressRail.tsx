"use client";

import { useEffect, useRef, useState } from "react";

type RailChapter = { id: string; label: string };

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

const shortLabel = (label: string) =>
  label === "Lunar Transport" ? "Lunar" : label;

export default function ScrollProgressRail({
  chapters,
}: {
  chapters: ReadonlyArray<RailChapter>;
}) {
  const fillRef = useRef<HTMLSpanElement>(null);
  const pctRef = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (!chapters.length) return;
    let frame = 0;

    const measure = () => {
      frame = 0;
      const probe = window.innerHeight * 0.5;
      const scrollY = window.scrollY;
      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight
      );

      let nextActive = 0;
      chapters.forEach((c, i) => {
        const el = document.getElementById(c.id);
        if (el && el.getBoundingClientRect().top <= probe) {
          nextActive = i;
        }
      });
      if (scrollY + window.innerHeight >= document.documentElement.scrollHeight - 24) {
        nextActive = chapters.length - 1;
      }

      const overallRatio = maxScroll > 0 ? clamp01(scrollY / maxScroll) : 0;
      const overallPct = Math.round(overallRatio * 100);

      let railFill = 1;
      if (chapters.length > 1 && nextActive < chapters.length - 1) {
        const currEl = document.getElementById(chapters[nextActive].id);
        const nextEl = document.getElementById(chapters[nextActive + 1].id);
        if (currEl && nextEl) {
          const currDocTop = currEl.getBoundingClientRect().top + scrollY;
          const nextDocTop = nextEl.getBoundingClientRect().top + scrollY;
          const startY = nextActive === 0 ? 0 : currDocTop - probe;
          const endY = nextDocTop - probe;
          const segProgress = clamp01((scrollY - startY) / Math.max(1, endY - startY));
          railFill = (nextActive + segProgress) / (chapters.length - 1);
        } else {
          railFill = nextActive / (chapters.length - 1);
        }
      }

      if (fillRef.current) {
        fillRef.current.style.transform = `scaleY(${railFill})`;
      }
      if (pctRef.current) {
        pctRef.current.textContent = `${String(overallPct).padStart(2, "0")}%`;
      }
      setActive((prev) => (prev === nextActive ? prev : nextActive));
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };

    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [chapters]);

  const currentLabel = chapters[active]?.label ?? "";

  return (
    <nav
      aria-label="Page scroll progress"
      className="fixed left-3 top-1/2 z-30 hidden w-8 -translate-y-1/2 flex-col items-center gap-2.5 xl:flex"
    >
      <span
        ref={pctRef}
        aria-hidden="true"
        className="font-mono text-[10px] font-semibold tabular-nums tracking-wider text-[var(--text-secondary)]"
      >
        00%
      </span>

      <div className="relative flex h-[236px] w-7 flex-col items-center justify-between">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3 left-1/2 top-3 w-[2px] -translate-x-1/2 rounded-full bg-[var(--border-hover)]"
        />
        <span
          ref={fillRef}
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3 left-1/2 top-3 w-[2px] -translate-x-1/2 origin-top rounded-full bg-[var(--accent)]"
          style={{ transform: "scaleY(0)" }}
        />

        {chapters.map((c, i) => {
          const isActive = i === active;
          const isPast = i < active;
          const dotClass = isActive
            ? "h-2.5 w-2.5 rounded-full bg-[var(--accent)] ring-2 ring-[var(--bg)] shadow-[0_0_0_1px_var(--accent)] transition-transform duration-200"
            : isPast
              ? "h-1.5 w-1.5 rounded-full bg-[var(--accent)] opacity-80 transition-transform duration-200 group-hover:scale-125"
              : "h-1.5 w-1.5 rounded-full border border-[var(--text-tertiary)] bg-[var(--bg)] transition-transform duration-200 group-hover:scale-125 group-hover:border-[var(--text)]";
          return (
            <a
              key={c.id}
              href={`#${c.id}`}
              aria-label={`Jump to ${c.label} (${i + 1} of ${chapters.length})`}
              aria-current={isActive ? "location" : undefined}
              className="group relative z-10 flex h-6 w-7 items-center justify-center rounded-full"
            >
              <span aria-hidden="true" className={dotClass} />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-full ml-2 flex -translate-x-1 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-md)] border border-[var(--border-hover)] bg-[var(--mat-graphite)] px-2.5 py-1 font-mono text-[11px] font-medium text-[var(--mat-alu-hi)] opacity-0 shadow-md transition-[opacity,transform] duration-150 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
              >
                {String(i + 1).padStart(2, "0")} · {c.label}
              </span>
            </a>
          );
        })}
      </div>

      <span aria-hidden="true" className="h-3 w-px bg-[var(--border-hover)]" />
      <span className="scroll-rail-label select-none font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[var(--accent-on-light)]">
        {String(active + 1).padStart(2, "0")} · {shortLabel(currentLabel)}
      </span>
    </nav>
  );
}
