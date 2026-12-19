"use client";

import { ArrowLeft, ArrowUpRight, ChevronLeft, ChevronRight, MapPin, Pause, Play, ZoomIn } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  MAP_H,
  MAP_W,
  MTL_ISLAND_PATH,
  MTL_LAVAL_PATH,
  MTL_PARK_PATH,
  MTL_PINS,
  MTL_SOUTH_SHORE_PATH,
  NA_ARCS,
  NA_BORDER_PATH,
  NA_LAKES_PATHS,
  NA_LAND_PATH,
  NA_PINS,
  QUICK_JUMPS,
  TOUR_STOPS,
  pinMatchesFilter,
  type MapFilter,
  type MapPin as MapPinData,
  type MapView,
} from "./journeyMapData";

const FILTERS: readonly { id: MapFilter; label: string }[] = [
  { id: "All", label: "All" },
  { id: "Internships", label: "Internships" },
  { id: "Hackathons", label: "Hackathons" },
  { id: "Community", label: "Community & Judging" },
];

export default function JourneyMap({ id }: { id: string }) {
  const [view, setView] = useState<MapView>("na");
  const [selectedId, setSelectedId] = useState<string>("montreal-qc");
  const [filter, setFilter] = useState<MapFilter>("All");
  const [touring, setTouring] = useState(false);

  const pins = view === "na" ? NA_PINS : MTL_PINS;
  const selected: MapPinData =
    pins.find((p) => p.id === selectedId) ?? (view === "na" ? NA_PINS[2] : MTL_PINS[5]);

  const jumpTo = (nextView: MapView, pinId: string) => {
    setView(nextView);
    setSelectedId(pinId);
  };

  const switchView = (nextView: MapView) => {
    setTouring(false);
    setView(nextView);
    setSelectedId(nextView === "na" ? "montreal-qc" : "mtl-concordia");
  };

  const stepTour = (dir: 1 | -1) => {
    setTouring(false);
    const currIdx = TOUR_STOPS.findIndex((s) => s.pinId === selected.id && s.view === view);
    const nextIdx =
      currIdx === -1 ? 0 : (currIdx + dir + TOUR_STOPS.length) % TOUR_STOPS.length;
    const next = TOUR_STOPS[nextIdx];
    jumpTo(next.view, next.pinId);
  };

  useEffect(() => {
    if (!touring) return;
    const timer = window.setInterval(() => {
      setSelectedId((prevId) => {
        const idx = TOUR_STOPS.findIndex((s) => s.pinId === prevId);
        const next = TOUR_STOPS[(idx + 1) % TOUR_STOPS.length];
        setView(next.view);
        return next.pinId;
      });
    }, 3200);
    return () => window.clearInterval(timer);
  }, [touring]);

  const visibleMilestones =
    filter === "All"
      ? selected.milestones
      : selected.milestones.filter((m) => m.category === filter || selected.id === "montreal-qc");

  return (
    <section
      id={id}
      data-theme="light"
      aria-labelledby="journey-map-heading"
      className="white scroll-mt-12 border-t border-[var(--border)] px-6 py-16 sm:py-24 md:px-10 xl:px-16"
    >
      <div className="mx-auto max-w-[1352px]">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2
              id="journey-map-heading"
              className="reveal-heading text-[clamp(2rem,4.5vw,3.5rem)]"
            >
              <span className="block">Where I&apos;ve built.</span>
            </h2>
            <p className="mt-3 max-w-[54ch] text-base leading-relaxed text-[var(--text-secondary)] sm:text-[17px]">
              From Montréal campuses and downtown offices to Harvard University and Sparks, Nevada — click any pin or zoom into Montréal to explore.
            </p>
          </div>
        </div>

        {/* Scale, tour & category controls */}
        <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Map region"
              className="inline-flex rounded-[10px] border border-[var(--border-light)] bg-[var(--bg-light)] p-1"
            >
              <button
                type="button"
                aria-pressed={view === "na"}
                onClick={() => switchView("na")}
                className={`min-h-10 rounded-[7px] px-3 text-[13px] font-medium transition-colors ${
                  view === "na"
                    ? "bg-[var(--text)] text-[var(--bg)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text)]"
                }`}
              >
                North America
              </button>
              <button
                type="button"
                aria-pressed={view === "mtl"}
                onClick={() => switchView("mtl")}
                className={`min-h-10 rounded-[7px] px-3 text-[13px] font-medium transition-colors ${
                  view === "mtl"
                    ? "bg-[var(--text)] text-[var(--bg)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text)]"
                }`}
              >
                Montréal (9 venues)
              </button>
            </div>

            <div className="inline-flex items-center gap-1 rounded-[10px] border border-[var(--border-light)] bg-[var(--surface)] p-1">
              <button
                type="button"
                onClick={() => setTouring((t) => !t)}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-[7px] px-2.5 text-[12px] font-medium text-[var(--text)] transition-colors hover:bg-[var(--bg-light)]"
              >
                {touring ? (
                  <Pause aria-hidden="true" className="h-3.5 w-3.5 text-[var(--accent-on-light)]" />
                ) : (
                  <Play aria-hidden="true" className="h-3.5 w-3.5 text-[var(--accent-on-light)]" />
                )}
                <span>{touring ? "Pause" : "Tour"}</span>
              </button>
              <button
                type="button"
                aria-label="Previous stop"
                onClick={() => stepTour(-1)}
                className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-[7px] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-light)] hover:text-[var(--text)]"
              >
                <ChevronLeft aria-hidden="true" className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Next stop"
                onClick={() => stepTour(1)}
                className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-[7px] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-light)] hover:text-[var(--text)]"
              >
                <ChevronRight aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div
            role="group"
            aria-label="Filter locations by type"
            className="flex max-w-full flex-wrap items-center gap-1.5"
          >
            {FILTERS.map((f) => {
              const on = filter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setFilter(f.id)}
                  className={`min-h-10 rounded-[8px] border px-3 text-[12px] font-medium transition-colors ${
                    on
                      ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]"
                      : "border-[var(--border-light)] bg-[var(--surface)] text-[var(--text-secondary)] hover:border-[var(--border-light-hover)] hover:text-[var(--text)]"
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Main interactive map + live location inspector */}
        <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
          {/* Dark machined telemetry map */}
          <div className="on-dark relative flex flex-col overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--mat-pcb)] p-3 shadow-[0_24px_50px_-30px_rgba(0,0,0,0.45)] sm:p-4 lg:sticky lg:top-20">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2">
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-secondary)] sm:text-[11px]">
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[var(--accent)]" />
                <span>{view === "na" ? "North America · 3 hubs" : "Island of Montréal · 9 venues"}</span>
              </div>
              <button
                type="button"
                onClick={() => switchView(view === "na" ? "mtl" : "na")}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-[7px] border border-[var(--border)] bg-[var(--mat-graphite)] px-2.5 font-mono text-[11px] font-medium text-[var(--mat-alu-hi)] transition-colors hover:border-[var(--accent)] hover:text-[var(--text)]"
              >
                {view === "na" ? (
                  <>
                    <ZoomIn aria-hidden="true" className="h-3.5 w-3.5 text-[var(--accent)]" />
                    <span>Zoom into Montréal</span>
                  </>
                ) : (
                  <>
                    <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5 text-[var(--accent)]" />
                    <span>North America</span>
                  </>
                )}
              </button>
            </div>

            <div className="relative overflow-hidden rounded-[10px] border border-[var(--border)] bg-[var(--mat-ink)]">
              <svg
                viewBox={`0 0 ${MAP_W} ${MAP_H}`}
                role="img"
                aria-label={
                  view === "na"
                    ? "Interactive map of North America showing Montréal, Harvard University, and Sparks Nevada"
                    : "Interactive map of the Island of Montréal showing internships, hackathons, speaking, and judging venues"
                }
                className="block h-auto w-full select-none"
              >
                {/* Drafting graticule */}
                <g stroke="var(--border)" strokeWidth="1" opacity="0.6">
                  {[1, 2, 3, 4, 5, 6, 7].map((i) => (
                    <line key={`vx-${i}`} x1={(MAP_W / 8) * i} y1={0} x2={(MAP_W / 8) * i} y2={MAP_H} />
                  ))}
                  {[1, 2, 3, 4].map((i) => (
                    <line key={`hy-${i}`} x1={0} y1={(MAP_H / 5) * i} x2={MAP_W} y2={(MAP_H / 5) * i} />
                  ))}
                </g>

                {view === "na" ? (
                  <>
                    <path
                      d={NA_LAND_PATH}
                      fill="var(--mat-graphite)"
                      stroke="var(--mat-steel)"
                      strokeWidth="1.25"
                      strokeLinejoin="round"
                    />
                    {NA_LAKES_PATHS.map((d, idx) => (
                      <path
                        key={idx}
                        d={d}
                        fill="var(--mat-ink)"
                        stroke="var(--mat-steel)"
                        strokeWidth="0.8"
                      />
                    ))}
                    <path
                      d={NA_BORDER_PATH}
                      fill="none"
                      stroke="var(--mat-alu-mid)"
                      strokeWidth="1"
                      strokeDasharray="4 4"
                      opacity="0.55"
                    />

                    {/* Flight arcs from Montréal */}
                    {NA_ARCS.map((arc) => (
                      <g key={arc.id}>
                        <path
                          d={arc.d}
                          fill="none"
                          stroke="var(--accent)"
                          strokeWidth="1.75"
                          strokeDasharray="5 5"
                          className="map-flight-arc"
                          opacity="0.88"
                        />
                        <text
                          x={arc.lx}
                          y={arc.ly}
                          textAnchor="middle"
                          fontSize="11"
                          fontFamily="var(--font-mono)"
                          fill="var(--mat-alu-hi)"
                          stroke="var(--mat-ink)"
                          strokeWidth="3"
                          paintOrder="stroke"
                        >
                          {arc.label}
                        </text>
                      </g>
                    ))}
                  </>
                ) : (
                  <>
                    {/* Laval & South Shore framing the St. Lawrence & Rivière des Prairies */}
                    <path
                      d={MTL_LAVAL_PATH}
                      fill="var(--mat-chip)"
                      stroke="var(--mat-graphite-hi)"
                      strokeWidth="1"
                    />
                    <path
                      d={MTL_SOUTH_SHORE_PATH}
                      fill="var(--mat-chip)"
                      stroke="var(--mat-graphite-hi)"
                      strokeWidth="1"
                    />
                    <path
                      d={MTL_ISLAND_PATH}
                      fill="var(--mat-graphite)"
                      stroke="var(--mat-alu-mid)"
                      strokeWidth="1.4"
                      strokeLinejoin="round"
                    />
                    <path
                      d={MTL_PARK_PATH}
                      fill="var(--mat-chip-edge)"
                      stroke="var(--mat-steel)"
                      strokeWidth="0.8"
                      opacity="0.7"
                    />
                    <text
                      x="250"
                      y="392"
                      fontSize="10"
                      fontFamily="var(--font-mono)"
                      fill="var(--text-tertiary)"
                      letterSpacing="0.14em"
                    >
                      SAINT LAWRENCE RIVER
                    </text>
                    <text
                      x="472"
                      y="54"
                      fontSize="10"
                      fontFamily="var(--font-mono)"
                      fill="var(--text-tertiary)"
                      letterSpacing="0.14em"
                    >
                      RIVIÈRE DES PRAIRIES
                    </text>
                    <text
                      x="512"
                      y="214"
                      fontSize="9"
                      fontFamily="var(--font-mono)"
                      fill="var(--text-tertiary)"
                      opacity="0.8"
                    >
                      Mt. Royal
                    </text>
                  </>
                )}

                {/* Interactive venue pins */}
                {pins.map((pin) => {
                  const isActive = pin.id === selected.id;
                  const matched = pinMatchesFilter(pin, filter);
                  return (
                    <g
                      key={pin.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`${pin.name} (${pin.locationLabel})`}
                      aria-pressed={isActive}
                      onClick={() => {
                        setTouring(false);
                        setSelectedId(pin.id);
                      }}
                      onDoubleClick={() => {
                        if (pin.zoomToView) switchView(pin.zoomToView);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setTouring(false);
                          setSelectedId(pin.id);
                        }
                      }}
                      className={`cursor-pointer focus:outline-none ${matched ? "opacity-100" : "opacity-25"}`}
                    >
                      {/* Generous invisible hit area */}
                      <circle cx={pin.x} cy={pin.y} r="18" fill="transparent" />

                      {/* Radar pulse ring on active pin */}
                      {isActive && (
                        <circle
                          cx={pin.x}
                          cy={pin.y}
                          r="12"
                          fill="none"
                          stroke="var(--accent)"
                          strokeWidth="1.5"
                          className="map-pin-pulse"
                        />
                      )}

                      {/* Outer ring */}
                      <circle
                        cx={pin.x}
                        cy={pin.y}
                        r={isActive ? 9 : 6.5}
                        fill="var(--mat-ink)"
                        stroke={isActive ? "var(--accent)" : "var(--mat-alu-hi)"}
                        strokeWidth={isActive ? 2.2 : 1.5}
                      />

                      {/* Core dot */}
                      <circle
                        cx={pin.x}
                        cy={pin.y}
                        r={isActive ? 4 : 2.5}
                        fill={isActive ? "var(--accent)" : "var(--mat-alu-hi)"}
                      />

                      {/* Haloed label */}
                      <text
                        x={pin.x + pin.labelOffset.dx}
                        y={pin.y + pin.labelOffset.dy}
                        textAnchor={pin.labelOffset.anchor}
                        fontSize={isActive ? 12 : 11}
                        fontWeight={isActive ? 600 : 500}
                        fontFamily="var(--font-mono)"
                        fill={isActive ? "var(--text)" : "var(--mat-alu-hi)"}
                        stroke="var(--mat-ink)"
                        strokeWidth="3.5"
                        paintOrder="stroke"
                      >
                        {pin.shortName}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 font-mono text-[11px] tabular-nums text-[var(--text-secondary)]">
              <span>{selected.coordsLabel}</span>
              <span>{selected.distanceNote ?? "Click any pin to inspect"}</span>
            </div>
          </div>

          {/* Right live location inspector */}
          <aside
            aria-label="Selected location details"
            className="flex flex-col justify-between rounded-[var(--radius-xl)] border border-[var(--border-light)] bg-[var(--bg-light)] p-5 sm:p-6"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--accent-on-light)]">
                    <MapPin aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{selected.locationLabel}</span>
                  </p>
                  <h3 className="mt-1.5 text-2xl leading-tight text-[var(--text)]">
                    {selected.name}
                  </h3>
                </div>
                {selected.zoomToView && (
                  <button
                    type="button"
                    onClick={() => switchView(selected.zoomToView!)}
                    className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-[8px] bg-[var(--text)] px-3 text-xs font-semibold text-[var(--bg)] transition-colors hover:bg-[var(--mat-graphite-hi)]"
                  >
                    Zoom in
                    <ZoomIn aria-hidden="true" className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <ul className="mt-5 space-y-3">
                {visibleMilestones.map((m) => (
                  <li
                    key={`${selected.id}-${m.title}`}
                    className="rounded-[12px] border border-[var(--border-light)] bg-[var(--surface)] p-3.5"
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="text-[15px] font-semibold text-[var(--text)]">
                        {m.title}
                      </span>
                      <span className="font-mono text-[11px] tabular-nums text-[var(--text-tertiary)]">
                        {m.date}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[12px] font-medium text-[var(--accent-on-light)]">
                      {m.role}
                    </p>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--text-secondary)]">
                      {m.detail}
                    </p>
                    {m.href && (
                      <Link
                        href={m.href}
                        className="mt-2 inline-flex min-h-9 items-center gap-1 text-[12px] font-semibold text-[var(--text)] underline-offset-4 transition-colors hover:text-[var(--accent-on-light)] hover:underline"
                      >
                        Read case study
                        <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            {/* Quick-jump venue chips */}
            <div className="mt-5 border-t border-[var(--border-light)] pt-4">
              <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--text-tertiary)]">
                Quick jump
              </p>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_JUMPS.map((q) => {
                  const on = selected.id === q.pinId && view === q.view;
                  return (
                    <button
                      key={q.pinId}
                      type="button"
                      onClick={() => {
                        setTouring(false);
                        jumpTo(q.view, q.pinId);
                      }}
                      className={`min-h-9 rounded-[7px] border px-2.5 text-[12px] font-medium transition-colors ${
                        on
                          ? "border-[var(--text)] bg-[var(--text)] text-[var(--bg)]"
                          : "border-[var(--border-light)] bg-[var(--surface)] text-[var(--text-secondary)] hover:border-[var(--border-light-hover)] hover:text-[var(--text)]"
                      }`}
                    >
                      {q.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
