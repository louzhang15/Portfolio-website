"use client";

import { useState } from "react";
import { massLedger } from "./lunarData";

const PLOT_MAX = 200;
const GRID_TICKS = [0, 50, 100, 150, 200] as const;
const TARGET_KG = 95;

const PAD_LEFT = 52;
const PAD_RIGHT = 104;
const PLOT_TOP = 36;
const PLOT_BOTTOM = 198;
const PLOT_H = PLOT_BOTTOM - PLOT_TOP;
const SLOT_W = (640 - PAD_LEFT - PAD_RIGHT) / massLedger.length;
const BAR_W = 58;

const SHORT_LABELS = ["Concept", "Stage 2", "Stage 3", "Proposed"];

const yFor = (kg: number) => PLOT_BOTTOM - (kg / PLOT_MAX) * PLOT_H;

function deltaSummary(index: number) {
  if (index === 0) return "Baseline";
  const prev = massLedger[index - 1].kg;
  const curr = massLedger[index].kg;
  const diff = curr - prev;
  const pct = (diff / prev) * 100;
  const sign = diff > 0 ? "+" : "−";
  return `${sign}${Math.abs(diff).toFixed(1)} kg (${sign}${Math.abs(pct).toFixed(1)}%) vs prev.`;
}

export default function LunarMassChart() {
  const [active, setActive] = useState(2);
  const current = massLedger[active];
  const points = massLedger
    .map((row, i) => `${(PAD_LEFT + SLOT_W * (i + 0.5)).toFixed(1)},${yFor(row.kg).toFixed(1)}`)
    .join(" ");
  const targetY = yFor(TARGET_KG);

  return (
    <figure className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border)] bg-[var(--surface-light)]">
      {/* Live design-review inspector strip */}
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b border-[var(--border)] bg-[var(--bg-light)] px-5 py-4">
        <div className="min-w-0">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-tertiary)]">
            {current.label} · {deltaSummary(active)}
          </p>
          <p className="mt-1 text-base font-semibold text-[var(--text)] sm:text-lg">
            {current.detail}
          </p>
        </div>
        <p className="wide shrink-0 font-mono text-2xl font-medium tabular-nums text-[var(--accent-on-light)] sm:text-3xl">
          {current.proposed ? "≈ " : ""}
          {current.kg} kg
        </p>
      </div>

      {/* Design-engineered SVG mass bar + trajectory view */}
      <div className="px-3 pt-4 sm:px-5 sm:pt-5">
        <svg
          viewBox="0 0 640 248"
          role="img"
          aria-label={`Telescoping tube mass across design reviews: Concept review ${massLedger[0].kg} kg, Stage 2 review ${massLedger[1].kg} kg, Stage 3 design ${massLedger[2].kg} kg, Proposed fix approximately ${massLedger[3].kg} kg.`}
          className="h-auto w-full select-none"
        >
          <defs>
            <pattern
              id="lunar-proposed-hatch"
              width="8"
              height="8"
              patternTransform="rotate(45 0 0)"
              patternUnits="userSpaceOnUse"
            >
              <line x1="0" y1="0" x2="0" y2="8" stroke="var(--accent)" strokeWidth="2.5" strokeOpacity="0.45" />
            </pattern>
          </defs>

          {/* Horizontal scale gridlines */}
          {GRID_TICKS.map((tick) => {
            const y = yFor(tick);
            return (
              <g key={tick}>
                <line
                  x1={PAD_LEFT}
                  x2={640 - PAD_RIGHT}
                  y1={y}
                  y2={y}
                  stroke="var(--text)"
                  strokeOpacity={tick === 0 ? 0.25 : 0.08}
                  strokeWidth={1}
                />
                <text
                  x={PAD_LEFT - 10}
                  y={y + 4}
                  textAnchor="end"
                  fill="var(--text-tertiary)"
                  fontSize="11"
                  fontFamily="var(--font-mono)"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          <text
            x={PAD_LEFT - 10}
            y={18}
            textAnchor="end"
            fill="var(--text-tertiary)"
            fontSize="10"
            fontFamily="var(--font-mono)"
          >
            KG
          </text>

          {/* 95 kg proposed thermal-agreement target */}
          <line
            x1={PAD_LEFT}
            x2={640 - PAD_RIGHT}
            y1={targetY}
            y2={targetY}
            stroke="var(--accent)"
            strokeWidth={1.5}
            strokeDasharray="5 4"
            strokeOpacity={0.85}
          />
          <text
            x={640 - PAD_RIGHT + 8}
            y={targetY - 2}
            textAnchor="start"
            fill="var(--accent-on-light)"
            fontSize="10"
            fontFamily="var(--font-mono)"
          >
            TARGET
          </text>
          <text
            x={640 - PAD_RIGHT + 8}
            y={targetY + 11}
            textAnchor="start"
            fill="var(--accent-on-light)"
            fontSize="10"
            fontFamily="var(--font-mono)"
          >
            ≈ 95 KG
          </text>

          {/* Mass trajectory connecting line */}
          <polyline
            fill="none"
            stroke="var(--text)"
            strokeOpacity={0.28}
            strokeWidth={2}
            points={points}
          />

          {/* 4 interactive stage bars */}
          {massLedger.map((row, i) => {
            const cx = PAD_LEFT + SLOT_W * (i + 0.5);
            const x = cx - BAR_W / 2;
            const y = yFor(row.kg);
            const h = Math.max(4, PLOT_BOTTOM - y);
            const on = active === i;

            return (
              <g
                key={row.label}
                onMouseEnter={() => setActive(i)}
                onClick={() => setActive(i)}
                className="cursor-pointer"
              >
                {/* Invisible wider hit band for easy hover/tap selection */}
                <rect x={PAD_LEFT + SLOT_W * i} y={PLOT_TOP} width={SLOT_W} height={PLOT_H} fill="transparent" />

                {row.proposed ? (
                  <>
                    <rect
                      x={x}
                      y={y}
                      width={BAR_W}
                      height={h}
                      rx={4}
                      fill="url(#lunar-proposed-hatch)"
                      stroke="var(--accent)"
                      strokeWidth={on ? 2.5 : 1.5}
                      strokeDasharray="5 3"
                    />
                  </>
                ) : (
                  <rect
                    x={x}
                    y={y}
                    width={BAR_W}
                    height={h}
                    rx={4}
                    fill={on ? "var(--accent)" : "var(--text)"}
                    fillOpacity={on ? 0.92 : 0.24}
                  />
                )}

                {/* Vertex marker for trajectory clarity */}
                <circle
                  cx={cx}
                  cy={y}
                  r={on ? 5 : 3.5}
                  fill={on || row.proposed ? "var(--accent)" : "var(--text)"}
                  stroke="var(--surface-light)"
                  strokeWidth={2}
                />

                {/* Top bar mass value (halo clears reference lines) */}
                <text
                  x={cx}
                  y={y - 10}
                  textAnchor="middle"
                  fill={on ? "var(--accent-on-light)" : "var(--text)"}
                  stroke="var(--surface-light)"
                  strokeWidth={4}
                  paintOrder="stroke"
                  fontSize="12"
                  fontWeight={on ? 600 : 500}
                  fontFamily="var(--font-mono)"
                >
                  {row.proposed ? "≈ " : ""}
                  {row.kg} kg
                </text>

                {/* X-axis stage short label */}
                <text
                  x={cx}
                  y={PLOT_BOTTOM + 22}
                  textAnchor="middle"
                  fill={on ? "var(--text)" : "var(--text-secondary)"}
                  fontSize="12"
                  fontWeight={on ? 600 : 400}
                >
                  {SHORT_LABELS[i]}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Keyboard & touch-accessible review selector row */}
      <div
        role="group"
        aria-label="Design review stage selector"
        className="grid grid-cols-2 gap-2 border-t border-[var(--border)] px-4 py-3 md:grid-cols-4 md:px-5"
      >
        {massLedger.map((row, i) => {
          const on = active === i;
          return (
            <button
              key={row.label}
              type="button"
              aria-pressed={on}
              onClick={() => setActive(i)}
              className={`flex min-h-11 flex-col items-start justify-center rounded-[var(--radius)] border px-3 py-2 text-left transition-colors cursor-pointer ${
                on
                  ? "border-[var(--accent)] bg-[rgba(var(--accent-rgb),0.1)] text-[var(--text)]"
                  : "border-[var(--border)] bg-[var(--surface-light)] text-[var(--text-secondary)] hover:border-[var(--border-hover)] hover:text-[var(--text)]"
              }`}
            >
              <span className="text-xs font-semibold">{row.label}</span>
              <span className={`font-mono text-xs tabular-nums ${on ? "text-[var(--accent-on-light)]" : "text-[var(--text-tertiary)]"}`}>
                {row.proposed ? "≈ " : ""}
                {row.kg} kg
              </span>
            </button>
          );
        })}
      </div>

      <figcaption className="border-t border-[var(--border)] bg-[var(--bg-light)] px-5 py-3 text-sm text-[var(--text-tertiary)]">
        Concept review slide 5, Stage 2 review slide 8, Stage 3 report abstract and table 2.
      </figcaption>
    </figure>
  );
}
