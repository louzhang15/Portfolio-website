"use client";

import { Pause, Play, RotateCw } from "lucide-react";
import { useEffect, useState } from "react";
import { useReducedMotionSafe } from "./stage";

const DISCIPLINES = [
  "MECHANICAL DESIGN",
  "AEROSPACE STRUCTURES",
  "CELL MANUFACTURING",
  "ROBOTICS & EMBEDDED",
  "FULL-STACK SOFTWARE",
] as const;

const BOARD_COLS = 20;

const STATS = [
  { value: "3", label: "Engineering internships", note: "Tesla · Lockheed Martin · Montréal" },
  { value: "3×", label: "Hackathon wins", note: "HackHarvard · ConUHacks · RoboHacks" },
  { value: "42%", label: "Packed launch savings", note: "Lunar tube · 1.90 mm rail gap" },
  { value: "1,498.5 g", label: "Dragon weighed mass", note: "1,500 g limit · $311.23 BOM" },
] as const;

const padChars = (s: string) => s.padEnd(BOARD_COLS, " ").slice(0, BOARD_COLS).split("");

export default function VerifiedSpecsStrip() {
  const reduced = useReducedMotionSafe();
  const [index, setIndex] = useState(0);
  const [flipSeq, setFlipSeq] = useState(0);
  const [paused, setPaused] = useState(false);

  const running = !reduced && !paused;

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setIndex((i) => (i + 1) % DISCIPLINES.length);
      setFlipSeq((s) => s + 1);
    }, 3800);
    return () => window.clearInterval(id);
  }, [running]);

  const stepNext = () => {
    setIndex((i) => (i + 1) % DISCIPLINES.length);
    setFlipSeq((s) => s + 1);
  };

  const label = DISCIPLINES[index];
  const cells = padChars(label);

  return (
    <section
      aria-label="Verified engineering highlights"
      data-theme="light"
      className="white border-t border-[var(--border-light)] bg-[var(--bg)] px-6 py-14 sm:py-16 md:px-10 xl:px-16"
    >
      <div className="mx-auto max-w-[1352px]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex w-full max-w-[33rem] flex-col gap-2 sm:w-auto sm:flex-row sm:items-center sm:gap-3">
            <div className="flex items-center gap-2.5 rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--mat-graphite)] px-3 py-2.5 shadow-sm">
              <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full bg-[var(--accent)]" />
              <span className="sr-only">Focus area: {label.toLowerCase()}</span>
              <div
                aria-hidden="true"
                className="grid w-full grid-cols-[repeat(20,minmax(0,1fr))] gap-[2px] sm:w-[22.5rem]"
              >
                {cells.map((ch, col) => (
                  <span
                    key={flipSeq > 0 ? `${flipSeq}-${col}-${ch}` : `init-${col}`}
                    data-flip={flipSeq > 0 ? "true" : undefined}
                    style={flipSeq > 0 ? { animationDelay: `${col * 14}ms` } : undefined}
                    className="split-flap-cell h-7 text-[11px] font-medium sm:h-8 sm:text-xs"
                  >
                    {ch === " " ? "\u00a0" : ch}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={stepNext}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius)] border border-[var(--border-light)] bg-[var(--surface-light)] px-3 text-xs font-medium text-[var(--text)] transition-colors hover:border-[var(--border-hover)] hover:bg-[var(--surface-hover)] cursor-pointer"
              >
                <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                Next
              </button>
              {!reduced && (
                <button
                  type="button"
                  onClick={() => setPaused((p) => !p)}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-[var(--radius)] border border-[var(--border-light)] bg-[var(--surface-light)] px-3 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-hover)] hover:text-[var(--text)] cursor-pointer"
                >
                  {paused ? <Play className="h-3.5 w-3.5" aria-hidden="true" /> : <Pause className="h-3.5 w-3.5" aria-hidden="true" />}
                  {paused ? "Play" : "Pause"}
                </button>
              )}
            </div>
          </div>

          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-tertiary)] tabular-nums">
            Measured hardware &amp; software output
          </p>
        </div>

        <dl className="mt-8 grid grid-cols-2 border-y border-[var(--border-light)] lg:grid-cols-4">
          {STATS.map((s, i) => (
            <div
              key={s.label}
              className={`py-5 transition-colors duration-200 hover:bg-[var(--bg-light)]/60 ${i % 2 === 1 ? "pl-5 max-lg:border-l max-lg:border-[var(--border-light)]" : "pr-5"} ${i >= 2 ? "max-lg:border-t max-lg:border-[var(--border-light)]" : ""} ${i > 0 ? "lg:border-l lg:border-[var(--border-light)] lg:pl-6" : ""} lg:pr-6`}
            >
              <dt className="text-sm font-medium text-[var(--text)]">{s.label}</dt>
              <dd className="mt-1.5 font-mono text-[1.35rem] font-medium tracking-tight text-[var(--accent-on-light)] tabular-nums sm:text-3xl">
                {s.value}
              </dd>
              <dd className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">{s.note}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
