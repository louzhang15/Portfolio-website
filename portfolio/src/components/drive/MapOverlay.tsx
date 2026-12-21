"use client";

import Link from "next/link";
import { type KeyboardEvent, type MouseEvent, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Stop, WorldData } from "./driveData";
import { car, driveStore, SCREEN_RIGHT, SCREEN_UP, WORLD_RADIUS } from "./driveStore";
import { BOWLING } from "./extrasLayout";
import { PALETTE } from "./palette";
import { getCachedRoads, ROAD_WIDTH, STOP_TRIGGER } from "./worldLayout";

/** world -> map units, oriented like the 3D view (screen up = map up) */
const project = (x: number, z: number) => [x * SCREEN_RIGHT.x + z * SCREEN_RIGHT.z, -(x * SCREEN_UP.x + z * SCREEN_UP.z)] as const;

/** puts the car at the near edge of a stop's pad, facing it */
export function teleportTo(stop: Stop) {
  const back = STOP_TRIGGER[stop.kind] - 1.6;
  car.x = stop.x - SCREEN_UP.x * back;
  car.z = stop.z - SCREEN_UP.z * back;
  car.y = 0;
  car.vy = 0;
  car.airborne = false;
  car.vx = 0;
  car.vz = 0;
  car.speed = 0;
  car.heading = Math.atan2(-(stop.x - car.x), -(stop.z - car.z));
  car.moved = true;
}

type MapFilter = "all" | "unvisited" | Stop["kind"];
const FILTER_PILLS: readonly { id: MapFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "unvisited", label: "Unvisited" },
  { id: "internship", label: "Internships" },
  { id: "project", label: "Projects" },
  { id: "win", label: "Wins" },
  { id: "community", label: "Community" },
];

/** full map: every stop is a button that drops the car right there, with filters + backdrop light-dismiss */
export default function MapOverlay({ world, visited, onClose }: { world: WorldData; visited: ReadonlySet<string>; onClose: () => void }) {
  const roads = useMemo(() => getCachedRoads(world), [world]);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const jumped = useRef(false);
  const [filter, setFilter] = useState<MapFilter>("all");
  const [hot, setHot] = useState<string | null>(null);

  const jump = (stop: Stop) => {
    teleportTo(stop);
    jumped.current = true;
    onClose();
  };

  const trackNext = () => {
    let best: Stop | null = null;
    let bestD = Infinity;
    for (const s of world.stops) {
      if (visited.has(s.id)) continue;
      const d = Math.hypot(s.x - car.x, s.z - car.z);
      if (d < bestD) {
        best = s;
        bestD = d;
      }
    }
    if (best) {
      driveStore.setCompassMode(best.id);
      driveStore.toast(`Guide → ${best.title}`);
    } else {
      driveStore.setCompassMode("auto");
    }
    onClose();
  };

  const R = WORLD_RADIUS + 6;
  const hotStop = hot ? world.stops.find((s) => s.id === hot) : undefined;
  const [cx, cy] = project(car.x, car.z);
  const [b1x, b1y] = project(BOWLING.laneFromX, BOWLING.z);
  const [b2x, b2y] = project(BOWLING.laneToX, BOWLING.z);

  const matches = (s: Stop) => {
    if (filter === "all") return true;
    if (filter === "unvisited") return !visited.has(s.id);
    return s.kind === filter;
  };

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const opener = document.activeElement;
    dialog.showModal();
    closeRef.current?.focus({ preventScroll: true });

    return () => {
      dialog.close();
      if (jumped.current) {
        (document.activeElement as HTMLElement | null)?.blur?.();
        return;
      }
      if (opener instanceof HTMLElement && opener.isConnected && document.activeElement !== opener) {
        opener.focus({ preventScroll: true });
      }
    };
  }, []);

  function handleKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.code === "KeyM" && !event.repeat) {
      event.preventDefault();
      event.stopPropagation();
      onClose();
    } else if (event.key === "Tab") {
      const controls = event.currentTarget.querySelectorAll<HTMLElement>("button:enabled, a[href]");
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey ? document.activeElement === first : document.activeElement === last) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus();
      }
    }
  }

  // Fallback light-dismiss for Safari / browsers lacking native <dialog closedby="any">
  function handleBackdropClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target !== dialogRef.current) return;
    const panel = panelRef.current;
    if (panel) {
      const rect = panel.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (inside) return;
    }
    onClose();
  }

  const featured = world.stops.find((s) => s.featureImage && s.href);
  const groups: { title: string; kind: Stop["kind"] }[] = [
    { title: "Internships", kind: "internship" },
    { title: "Projects", kind: "project" },
    { title: "Hackathon wins", kind: "win" },
    { title: "Community", kind: "community" },
    { title: "Contact", kind: "contact" },
  ];
  const unvisitedCount = world.stops.length - visited.size;

  return (
    <dialog
      ref={dialogRef}
      {...({ closedby: "any" } as Record<string, string>)}
      aria-labelledby="world-map-title"
      onKeyDown={handleKeyDown}
      onClick={handleBackdropClick}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none items-center justify-center bg-[#1d2321]/40 p-3 text-[#1d2321] backdrop-blur-sm open:flex backdrop:bg-transparent md:p-6"
    >
      <div
        ref={panelRef}
        className="grid h-full w-full max-w-[1080px] grid-rows-[auto_clamp(150px,30dvh,260px)_minmax(0,1fr)] overflow-hidden rounded-[8px] border border-[#1d2321]/15 bg-[#fbfaf6] shadow-2xl md:h-[min(680px,100%)] md:grid-cols-[minmax(0,1.2fr)_minmax(340px,1fr)] md:grid-rows-[auto_minmax(0,1fr)]"
      >
        <header className="flex items-center justify-between gap-3 border-b border-[#1d2321]/15 px-4 py-2 md:col-span-2 md:px-6">
          <div className="flex items-center gap-3">
            <h2 id="world-map-title" className="font-label text-xl font-bold tracking-tight">World map</h2>
            <span className="font-label text-xs font-semibold tabular-nums text-[#5b625e]">
              {visited.size}/{world.stops.length} found
            </span>
          </div>
          <div className="flex items-center gap-2">
            {unvisitedCount > 0 && (
              <button
                type="button"
                onClick={trackNext}
                className="hidden min-h-9 items-center gap-1.5 rounded-[4px] border border-[#e4572e]/35 bg-[#e4572e]/10 px-3 font-label text-xs font-bold text-[#a43e21] hover:bg-[#e4572e]/20 sm:inline-flex"
              >
                Track next unvisited
              </button>
            )}
            <button ref={closeRef} type="button" onClick={onClose} className="inline-flex min-h-11 min-w-11 items-center gap-2 rounded-[4px] px-3 font-label text-sm font-semibold text-[#3d4441] hover:bg-[#1d2321]/5 hover:text-[#1d2321] focus-visible:outline-[#1d2321]">
              Close
              <kbd aria-hidden className="hidden rounded-[3px] border border-[#1d2321]/20 px-1 font-sans text-[10px] font-medium leading-4 text-[#5b625e] pointer-fine:inline">Esc</kbd>
            </button>
          </div>
        </header>
        <div className="flex min-h-0 flex-col border-b border-[#1d2321]/15 bg-[#e7ecdf] p-2 md:border-r md:border-b-0 md:p-4">
          <svg aria-hidden viewBox={`${-R} ${-R} ${R * 2} ${R * 2}`} className="block min-h-0 w-full flex-1">
            <circle r={WORLD_RADIUS + 2} fill={PALETTE.ground} />
            {roads.segments.map((s, i) => {
              const [ax, ay] = project(s.ax, s.az);
              const [bx, by] = project(s.bx, s.bz);
              return <line key={i} x1={ax} y1={ay} x2={bx} y2={by} stroke={PALETTE.road} strokeWidth={ROAD_WIDTH} strokeLinecap="round" />;
            })}
            {roads.plazas.map((p, i) => {
              const [x, y] = project(p.x, p.z);
              return <circle key={i} cx={x} cy={y} r={p.r} fill={PALETTE.road} />;
            })}
            {/* Bowling lane marker */}
            <line x1={b1x} y1={b1y} x2={b2x} y2={b2y} stroke="#e9d9b8" strokeWidth={2.8} strokeLinecap="round" />
            {world.stops.map((s) => {
              const [x, y] = project(s.x, s.z);
              const seen = visited.has(s.id);
              const on = hot === s.id;
              const match = matches(s);
              return (
                <g
                  key={s.id}
                  transform={`translate(${x} ${y})`}
                  className="cursor-pointer motion-safe:transition-opacity motion-safe:duration-150"
                  style={{ opacity: !match ? 0.18 : hot && !on ? 0.45 : 1 }}
                  onClick={() => jump(s)}
                  onPointerEnter={() => setHot(s.id)}
                  onPointerLeave={() => setHot((h) => (h === s.id ? null : h))}
                >
                  <circle r={7} fill="transparent" />
                  {s.id === featured?.id && <circle r={5.7} fill="none" stroke={s.accent} strokeWidth={1} />}
                  <circle
                    r={3.2}
                    fill={seen ? s.accent : PALETTE.paper}
                    stroke={s.accent}
                    strokeWidth={1.4}
                    className="motion-safe:transition-transform motion-safe:duration-150"
                    style={{ transform: `scale(${on ? 1.45 : 1})` }}
                  />
                  <title>{s.title}</title>
                </g>
              );
            })}
            <g transform={`translate(${cx} ${cy})`}>
              <circle r={2.4} fill={PALETTE.ink} />
              <circle r={4.6} fill="none" stroke={PALETTE.ink} strokeOpacity={0.35} strokeWidth={0.8} />
            </g>
            {hotStop && <PinCard stop={hotStop} r={R} />}
          </svg>
          <div className="mx-2 flex shrink-0 items-center justify-between gap-2 font-label text-xs font-semibold text-[#3d4441]">
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#1d2321] ring-2 ring-[#1d2321]/25" aria-hidden />
              You are here
            </span>
            <span className="text-[11px] font-medium text-[#5b625e]">The bowling lane is west of the start</span>
          </div>
        </div>
        <section className="flex min-h-0 min-w-0 flex-col" aria-labelledby="map-locations-title">
          <div className="shrink-0 border-b border-[#1d2321]/10 px-3 py-2.5 md:px-4">
            <h3 id="map-locations-title" className="sr-only">Locations</h3>
            <div role="group" aria-label="Filter stops" className="flex flex-wrap gap-1">
              {FILTER_PILLS.map((p) => {
                const on = filter === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setFilter(p.id)}
                    className={`min-h-8 rounded-[4px] border px-2.5 font-label text-[11px] font-semibold transition-colors ${
                      on
                        ? "border-[#1d2321] bg-[#1d2321] text-[#fbfaf6]"
                        : "border-[#1d2321]/15 bg-white text-[#3d4441] hover:border-[#1d2321]/40"
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 pb-3 md:px-4">
            {featured?.href && matches(featured) && (
              <section className="mx-1 mt-3 rounded-[5px] border border-[#1d2321]/20 bg-white p-3" aria-label="Featured engineering project">
                <h4 className="font-label text-base font-bold">{featured.title}</h4>
                <p className="mt-0.5 font-label text-[12px] font-semibold text-[#5b625e]">{featured.kicker}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button type="button" onClick={() => jump(featured)} className="min-h-11 rounded-[4px] border border-[#1d2321]/20 px-3 font-label text-xs font-bold hover:bg-[#1d2321]/5" aria-label={`Drive here: ${featured.title}`}>
                    Drive here
                  </button>
                  <Link href={featured.href} className="inline-flex min-h-11 items-center rounded-[4px] bg-[#1d2321] px-3 font-label text-xs font-bold text-[#fbfaf6] hover:bg-black" aria-label={`Read case study: ${featured.title}`}>
                    Read case study
                  </Link>
                </div>
              </section>
            )}
            {groups.map((g) => {
              const items = world.stops.filter((s) => s.kind === g.kind && s.id !== featured?.id && matches(s));
              if (!items.length) return null;
              return (
                <section key={g.kind} className="pt-4">
                  <h4 className="px-2 pb-1 font-label text-[13px] font-bold text-[#3d4441]">{g.title}</h4>
                  <ul className="divide-y divide-[#1d2321]/10">
                    {items.map((s) => {
                      const detail = s.kind === "contact" ? s.line : s.kicker;
                      return (
                        <li key={s.id} className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => jump(s)}
                            onPointerEnter={() => setHot(s.id)}
                            onPointerLeave={() => setHot((h) => (h === s.id ? null : h))}
                            onFocus={() => setHot(s.id)}
                            onBlur={() => setHot((h) => (h === s.id ? null : h))}
                            className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-[4px] px-2 py-1.5 text-left hover:bg-[#1d2321]/[0.05] focus-visible:outline-2 focus-visible:-outline-offset-2"
                          >
                            <span className="h-2.5 w-2.5 shrink-0 rounded-full border" style={{ borderColor: s.accent, background: visited.has(s.id) ? s.accent : "transparent" }} aria-hidden />
                            <span className="min-w-0">
                              <span className="sr-only">Drive to </span>
                              <span className="block wrap-break-word font-label text-sm font-semibold text-[#1d2321]">{s.title}</span>
                              <span className="block wrap-break-word text-xs text-[#5b625e]">{detail}</span>
                            </span>
                          </button>
                          {s.href && (
                            <Link href={s.href} className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1 rounded-[4px] px-2 font-label text-xs font-semibold text-[#5b625e] hover:bg-[#1d2321]/[0.05] hover:text-[#1d2321] focus-visible:outline-2 focus-visible:-outline-offset-2" aria-label={`Read the ${s.title} case study`}>
                              Read
                              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                                <path d="M3 8h10M8.5 3.5 13 8l-4.5 4.5" />
                              </svg>
                            </Link>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })}
          </div>
        </section>
      </div>
    </dialog>
  );
}

/** The hovered pin's name card: a small dark label beside the pin, flipped to stay inside the map. */
function PinCard({ stop, r }: { stop: Stop; r: number }) {
  const [x, y] = project(stop.x, stop.z);
  const w = 11 + stop.title.length * 2.45;
  const left = x + 6 + w > r - 2;
  const tx = left ? x - 6 - w : x + 6;
  const ty = Math.max(-r + 2, Math.min(r - 12, y - 5));
  return (
    <g pointerEvents="none" transform={`translate(${tx} ${ty})`}>
      <rect width={w} height={10} rx={2} fill={PALETTE.ink} />
      <rect x={2.5} y={3.5} width={3} height={3} rx={0.8} fill={stop.accent} />
      <text x={8} y={6.9} fontSize={4.4} fontWeight={600} fill="#fbfaf6" className="font-label">
        {stop.title}
      </text>
    </g>
  );
}
