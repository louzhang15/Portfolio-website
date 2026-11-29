"use client";

import Link from "next/link";
import { type KeyboardEvent, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Stop, WorldData } from "./driveData";
import { car, SCREEN_RIGHT, SCREEN_UP, WORLD_RADIUS } from "./driveStore";
import { PALETTE } from "./palette";
import { buildRoads, ROAD_WIDTH, STOP_TRIGGER } from "./worldLayout";

const KIND_LABEL: Record<Stop["kind"], string> = { internship: "Internship", project: "Project", win: "Hackathon win", community: "Community", contact: "Contact" };

/** world -> map units, oriented like the 3D view (screen up = map up) */
const project = (x: number, z: number) => [x * SCREEN_RIGHT.x + z * SCREEN_RIGHT.z, -(x * SCREEN_UP.x + z * SCREEN_UP.z)] as const;

/** puts the car at the near edge of a stop's pad, facing it */
export function teleportTo(stop: Stop) {
  const back = STOP_TRIGGER[stop.kind] - 1.6;
  car.x = stop.x - SCREEN_UP.x * back;
  car.z = stop.z - SCREEN_UP.z * back;
  car.vx = 0;
  car.vz = 0;
  car.speed = 0;
  car.heading = Math.atan2(-(stop.x - car.x), -(stop.z - car.z));
  car.moved = true;
}

/** full map: every stop is a button that drops the car right there */
export default function MapOverlay({ world, visited, onClose }: { world: WorldData; visited: ReadonlySet<string>; onClose: () => void }) {
  const roads = useMemo(() => buildRoads(world.districts, world.stops), [world]);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  // after a jump, the keyboard goes back to the world (so Enter opens the stop), not to the Map button
  const jumped = useRef(false);
  const jump = (stop: Stop) => {
    teleportTo(stop);
    jumped.current = true;
    onClose();
  };
  // the stop under the pointer or keyboard focus, in the list or on the map: its pin grows and gets a name card
  const [hot, setHot] = useState<string | null>(null);
  const R = WORLD_RADIUS + 6;
  const hotStop = hot ? world.stops.find((s) => s.id === hot) : undefined;
  const [cx, cy] = project(car.x, car.z);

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
      // Keep Tab cycling through the map, including past the ends of the scrollable list.
      if (event.shiftKey ? document.activeElement === first : document.activeElement === last) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus();
      }
    }
  }

  const featured = world.stops.find((s) => s.featureImage && s.href);
  const groups: { title: string; kind: Stop["kind"] }[] = [
    { title: "Internships", kind: "internship" },
    { title: "Projects", kind: "project" },
    { title: "Hackathon wins", kind: "win" },
    { title: "Community", kind: "community" },
    { title: "Contact", kind: "contact" },
  ];

  return (
    <dialog
      ref={dialogRef}
      aria-label="World map"
      onKeyDown={handleKeyDown}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none items-stretch justify-center bg-[#1d2321]/35 p-3 text-[#1d2321] backdrop-blur-sm open:flex backdrop:bg-transparent sm:items-center sm:p-6"
    >
      <div className="flex max-h-full w-full max-w-[980px] flex-col overflow-hidden rounded-[8px] border border-[#1d2321]/15 bg-[#fbfaf6] shadow-2xl sm:flex-row">
        <div className="relative shrink-0 border-b border-[#1d2321]/10 bg-[#e7ecdf] sm:flex sm:w-[55%] sm:items-center sm:border-b-0 sm:border-r">
          <svg viewBox={`${-R} ${-R} ${R * 2} ${R * 2}`} className="mx-auto block aspect-square max-h-[42vh] w-full sm:max-h-none">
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
            {world.stops.map((s) => {
              const [x, y] = project(s.x, s.z);
              const seen = visited.has(s.id);
              const on = hot === s.id;
              return (
                <g
                  key={s.id}
                  transform={`translate(${x} ${y})`}
                  className="cursor-pointer"
                  style={{ opacity: hot && !on ? 0.45 : 1, transition: "opacity 160ms ease-out" }}
                  onClick={() => jump(s)}
                  onPointerEnter={() => setHot(s.id)}
                  onPointerLeave={() => setHot((h) => (h === s.id ? null : h))}
                >
                  {/* a larger invisible hit area: the pins are small on a phone */}
                  <circle r={7} fill="transparent" />
                  {s.id === featured?.id && <circle r={5.7} fill="none" stroke={s.accent} strokeWidth={1} />}
                  <circle
                    r={3.2}
                    fill={seen ? s.accent : PALETTE.paper}
                    stroke={s.accent}
                    strokeWidth={1.4}
                    style={{ transform: `scale(${on ? 1.45 : 1})`, transition: "transform 180ms cubic-bezier(0.16, 1, 0.3, 1)" }}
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
          <p className="pointer-events-none absolute bottom-2 left-3 flex items-center gap-1.5 font-label text-[11px] font-semibold text-[#3d4441]">
            <span className="h-2 w-2 rounded-full bg-[#1d2321] ring-2 ring-[#1d2321]/25" aria-hidden />
            You are here
          </p>
        </div>
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex items-center justify-between border-b border-[#1d2321]/10 px-4 py-3">
            <p className="font-label text-sm font-bold">Jump to a stop</p>
            <button ref={closeRef} type="button" onClick={onClose} className="inline-flex min-h-11 items-center rounded-[4px] px-3 font-label text-sm font-semibold text-[#3d4441] hover:bg-[#1d2321]/5 hover:text-[#1d2321] focus-visible:outline-[#1d2321]">
              Close
              <kbd className="ml-2 hidden rounded-[3px] border border-[#1d2321]/20 px-1 font-sans text-[10px] font-medium leading-4 text-[#5b625e] pointer-fine:inline">Esc</kbd>
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
            {featured?.href && (
              <section className="mx-1 mt-3 rounded-[5px] border border-[#1d2321]/20 bg-white p-3" aria-label="Featured engineering project">
                <h2 className="font-label text-base font-bold">{featured.title}</h2>
                <p className="mt-0.5 font-label text-[12px] font-semibold text-[#5b625e]">{featured.kicker}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button type="button" onClick={() => jump(featured)} className="min-h-11 rounded-[4px] border border-[#1d2321]/20 px-3 font-label text-xs font-bold hover:bg-[#1d2321]/5" aria-label={`Drive to ${featured.title}`}>
                    Drive here
                  </button>
                  <Link href={featured.href} className="inline-flex min-h-11 items-center rounded-[4px] bg-[#1d2321] px-3 font-label text-xs font-bold text-[#fbfaf6] hover:bg-black" aria-label={`Open the ${featured.title} case study`}>
                    Read case study
                  </Link>
                </div>
              </section>
            )}
            {groups.map((g) => {
              const items = world.stops.filter((s) => s.kind === g.kind && s.id !== featured?.id);
              if (!items.length) return null;
              return (
                <section key={g.kind} className="pt-3">
                  <h3 className="px-2 pb-1 font-label text-[13px] font-bold text-[#3d4441]">{g.title}</h3>
                  <ul>
                    {items.map((s) => (
                      <li key={s.id} className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => jump(s)}
                          onPointerEnter={() => setHot(s.id)}
                          onPointerLeave={() => setHot((h) => (h === s.id ? null : h))}
                          onFocus={() => setHot(s.id)}
                          onBlur={() => setHot((h) => (h === s.id ? null : h))}
                          className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-[4px] px-2 py-1.5 text-left hover:bg-[#1d2321]/[0.05]"
                          aria-label={`Drive to ${s.title} (${KIND_LABEL[s.kind]})`}
                        >
                          <span className="h-2.5 w-2.5 shrink-0 rounded-full border" style={{ borderColor: s.accent, background: visited.has(s.id) ? s.accent : "transparent" }} aria-hidden />
                          <span className="min-w-0">
                            <span className="block truncate font-label text-sm font-semibold text-[#1d2321]">{s.title}</span>
                            <span className="block truncate text-xs text-[#5b625e]">{s.kind === "contact" ? s.line : s.kicker}</span>
                          </span>
                        </button>
                        {s.href && (
                          <Link href={s.href} className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-[4px] px-2 font-label text-xs font-semibold text-[#5b625e] hover:bg-[#1d2321]/[0.05] hover:text-[#1d2321]" aria-label={`Open the ${s.title} case study`}>
                            Read
                            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                              <path d="M3 8h10M8.5 3.5 13 8l-4.5 4.5" />
                            </svg>
                          </Link>
                        )}
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        </div>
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
