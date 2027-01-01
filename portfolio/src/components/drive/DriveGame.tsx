"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type KeyboardEvent as ReactKeyboardEvent, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { GAME_CONTACT } from "@/data/gameContact";
import type { Stop, WorldData } from "./driveData";
import { routeStart } from "@/components/FeedbackLayer";
import { useSteppedProgress } from "@/components/useSteppedProgress";
import DriveList from "./DriveList";
import { type Atmosphere, car, driveStore, hydrateDriveSession, input, saveDriveSession } from "./driveStore";
import MapOverlay from "./MapOverlay";
import Minimap from "./Minimap";
import TouchStick from "./TouchStick";

/* the 3D chunk (three + R3F + the world) only loads when the visitor actually drives */
const sceneCode = () => import("./DriveScene");
const DriveScene = dynamic(sceneCode, { ssr: false, loading: () => null });

type Caps = "unknown" | "drive" | "reduced" | "nogl";

let glSupport: boolean | null = null;
function hasWebGL() {
  if (glSupport === null) {
    try {
      const c = document.createElement("canvas");
      glSupport = Boolean(c.getContext("webgl2") || c.getContext("webgl"));
    } catch {
      glSupport = false;
    }
  }
  return glSupport;
}
const REDUCED = "(prefers-reduced-motion: reduce)";
const subscribeCaps = (cb: () => void) => {
  const mq = window.matchMedia(REDUCED);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const getCaps = (): Caps => (!hasWebGL() ? "nogl" : window.matchMedia(REDUCED).matches ? "reduced" : "drive");
const getServerCaps = (): Caps => "unknown";

const SM_QUERY = "(min-width: 640px)";
const subscribeSm = (cb: () => void) => {
  const mq = window.matchMedia(SM_QUERY);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};
const getIsSm = () => window.matchMedia(SM_QUERY).matches;
const getServerIsSm = () => true;

const KEYS: Record<string, "up" | "down" | "left" | "right" | "boost" | "drift"> = {
  KeyW: "up",
  ArrowUp: "up",
  KeyS: "down",
  ArrowDown: "down",
  KeyA: "left",
  ArrowLeft: "left",
  KeyD: "right",
  ArrowRight: "right",
  ShiftLeft: "boost",
  ShiftRight: "boost",
  Space: "drift",
};

function useKeyboard(active: boolean, onEnter: () => void, onMap: () => void) {
  useEffect(() => {
    if (!active) return;
    const held = new Set<string>();
    const apply = () => {
      input.throttle = (held.has("up") ? 1 : 0) - (held.has("down") ? 1 : 0);
      input.steer = (held.has("left") ? 1 : 0) - (held.has("right") ? 1 : 0);
      input.boost = held.has("boost");
      input.handbrake = held.has("drift");
    };
    const typing = (e: KeyboardEvent) => e.target instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
    const down = (e: KeyboardEvent) => {
      if (typing(e) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.code === "Space" && e.target instanceof Element && e.target.closest("button")) return;
      const k = KEYS[e.code];
      if (k) {
        e.preventDefault();
        held.add(k);
        apply();
      } else if (e.code === "KeyM" && !e.repeat) {
        onMap();
      } else if (e.code === "KeyR" && !e.repeat) {
        input.reset = true;
      } else if (e.code === "KeyH" && !e.repeat) {
        input.horn = true;
      } else if (e.code === "KeyL" && !e.repeat) {
        driveStore.cycleAtmosphere();
      } else if (e.code === "KeyV" && !e.repeat) {
        driveStore.toggleSound();
      } else if (e.code === "KeyG" && !e.repeat) {
        driveStore.toggleCompass();
      } else if (e.code === "Enter" && !e.repeat && !(e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement)) {
        onEnter();
      }
    };
    const up = (e: KeyboardEvent) => {
      const k = KEYS[e.code];
      if (!k) return;
      held.delete(k);
      apply();
    };
    const clear = () => {
      held.clear();
      apply();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
      clear();
    };
  }, [active, onEnter, onMap]);
}

/* drawn icons, one 1.75 stroke, in place of text glyphs */
function Icon({ d, className = "h-4 w-4" }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}
const ARROW_LEFT = "M13 8H3M7.5 3.5 3 8l4.5 4.5";
const CLOSE = "M4 4l8 8M12 4l-8 8";

const panel = "rounded-[6px] border border-[#1d2321]/12 bg-[#fbfaf6]/92 shadow-[0_1px_2px_rgba(29,35,33,0.06),0_8px_24px_-12px_rgba(29,35,33,0.25)] backdrop-blur-md";
const control = "min-h-10 rounded-[4px] border border-[#1d2321]/15 bg-white px-2 font-label text-[12px] font-semibold text-[#1d2321] hover:border-[#1d2321]/40 active:bg-[#e7ecdf] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d2321] pointer-coarse:min-h-11 pointer-coarse:min-w-11";
const utilBtn = "min-h-8 rounded-[4px] border border-[#1d2321]/12 bg-white/85 px-1.5 font-label text-[10.5px] font-semibold text-[#3d4441] transition-colors hover:border-[#1d2321]/35 hover:text-[#1d2321] pointer-coarse:min-h-11";

const ATM_LABEL = { day: "Day", golden: "Golden", dusk: "Dusk" } as const;

/** Zero-rerender live speed & boost bar driven directly through DOM refs */
function TelemetryPill({ hidden }: { hidden: boolean }) {
  const speedRef = useRef<HTMLSpanElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const badgeRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let raf = 0;
    let last = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (document.hidden || now - last < 50) return;
      last = now;
      const kmh = Math.round(Math.abs(car.speed) * 2.4);
      if (speedRef.current) speedRef.current.textContent = String(kmh).padStart(2, "0");
      if (barRef.current) {
        const pct = Math.min(100, (Math.abs(car.speed) / 28) * 100);
        barRef.current.style.transform = `scaleX(${pct / 100})`;
        barRef.current.style.backgroundColor = car.boosting ? "#e4572e" : "#1d2321";
      }
      if (badgeRef.current) {
        badgeRef.current.style.opacity = car.airborne ? "1" : car.drifting ? "1" : car.boosting ? "1" : "0";
        badgeRef.current.textContent = car.airborne ? "AIR" : car.drifting ? "DRIFT" : "BOOST";
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div
      className={`pointer-events-none absolute bottom-0 left-0 z-20 hidden px-5 pb-6 transition-opacity duration-300 pointer-fine:sm:block ${hidden ? "opacity-0" : "opacity-100"}`}
      aria-hidden
    >
      <div className={`${panel} flex items-center gap-3 px-3 py-2`}>
        <div className="flex items-baseline gap-1 font-label tabular-nums">
          <span ref={speedRef} className="w-[1.8em] text-right text-lg font-bold leading-none text-[#1d2321]">00</span>
          <span className="text-[10px] font-semibold uppercase tracking-wide text-[#5b625e]">km/h</span>
        </div>
        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-[#1d2321]/12">
          <div ref={barRef} className="h-full w-full origin-left rounded-full bg-[#1d2321] transition-colors duration-150" style={{ transform: "scaleX(0)" }} />
        </div>
        <span ref={badgeRef} className="rounded-[3px] bg-[#e4572e] px-1.5 py-0.5 font-label text-[9px] font-bold tracking-wider text-white opacity-0 transition-opacity duration-150">
          BOOST
        </span>
      </div>
    </div>
  );
}

function StopCard({ stop, visible }: { stop: Stop; visible: boolean }) {
  return (
    <div
      className={`pointer-events-auto mx-auto w-full max-w-[440px] transition-[opacity,transform] duration-300 ease-out motion-safe:[transition-timing-function:linear(0,0.42_14%,0.88_29%,1.05_44%,1.01_64%,1)] ${visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"}`}
      aria-live="polite"
    >
      <div className={`${panel} overflow-hidden`}>
        <div className="px-4 py-3.5">
          <p className="font-label text-xl font-bold leading-tight text-balance text-[#1d2321]">{stop.title}</p>
          <p className="mt-1 flex items-center gap-2 font-label text-xs font-semibold text-[#3d4441]">
            <span className="h-2 w-2 shrink-0 rounded-[2px]" style={{ background: stop.accent }} aria-hidden />
            {stop.kicker}
          </p>
          <p className="mt-2 line-clamp-3 text-sm leading-snug text-[#5b625e]">{stop.line}</p>
          {stop.href ? (
            <Link
              href={stop.href}
              tabIndex={visible ? 0 : -1}
              onClick={() => saveDriveSession()}
              className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-[4px] bg-[#1d2321] px-3.5 font-label text-sm font-semibold text-[#fbfaf6] hover:bg-black"
            >
              {stop.featureImage ? "Explore the engineering case study" : "Open case study"}
              <kbd className="hidden rounded-[3px] border border-white/25 px-1 font-sans text-[10px] font-medium text-white/70 pointer-fine:inline">Enter</kbd>
            </Link>
          ) : (
            <div className="mt-3 flex flex-wrap gap-2">
              {stop.links.map((l) => (
                <a
                  key={l.label}
                  href={l.href}
                  tabIndex={visible ? 0 : -1}
                  target={l.href.startsWith("http") ? "_blank" : undefined}
                  rel={l.href.startsWith("http") ? "noreferrer" : undefined}
                  className="inline-flex min-h-11 items-center rounded-[4px] border border-[#1d2321]/20 bg-white px-3.5 font-label text-sm font-semibold text-[#1d2321] hover:border-[#1d2321]/50"
                >
                  {l.label}
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function DriveGame({ world }: { world: WorldData }) {
  const caps = useSyncExternalStore(subscribeCaps, getCaps, getServerCaps);
  const isSm = useSyncExternalStore(subscribeSm, getIsSm, getServerIsSm);
  const [choice, setChoice] = useState<"drive" | "list" | null>(null);
  const [lost, setLost] = useState(false);
  const [doneDismissed, setDoneDismissed] = useState(false);
  const [ready, setReady] = useState(false);
  const [downloaded, setDownloaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [slow, setSlow] = useState(false);
  const router = useRouter();

  // Restore visited stops, parked position, lighting, and strikes across case-study round-trips
  useEffect(() => {
    hydrateDriveSession();
    const onHide = () => saveDriveSession();
    window.addEventListener("pagehide", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      saveDriveSession();
    };
  }, []);

  const nearbyId = useSyncExternalStore(driveStore.subscribe, driveStore.getNearby, () => null);
  const lastNearbyId = useSyncExternalStore(driveStore.subscribe, driveStore.getLastNearby, () => null);
  const visited = useSyncExternalStore(driveStore.subscribe, driveStore.getVisited, driveStore.getVisited);
  const moved = useSyncExternalStore(driveStore.subscribe, driveStore.getMoved, () => false);
  const atmosphere = useSyncExternalStore(driveStore.subscribe, driveStore.getAtmosphere, () => "day" as Atmosphere);
  const soundOn = useSyncExternalStore(driveStore.subscribe, driveStore.getSoundOn, () => false);
  const compassMode = useSyncExternalStore(driveStore.subscribe, driveStore.getCompassMode, () => "auto");

  const nearby = world.stops.find((s) => s.id === nearbyId) ?? null;
  const shown = world.stops.find((s) => s.id === (nearbyId ?? lastNearbyId)) ?? null;
  const featured = world.stops.find((s) => s.featureImage && s.href);

  const mode = lost || failed || caps === "nogl" ? "list" : (choice ?? (caps === "unknown" ? "pending" : "drive"));
  const [mapOpen, setMapOpen] = useState(false);
  const [welcomeClosed, setWelcomeClosed] = useState(false);
  const toast = useSyncExternalStore(driveStore.subscribe, driveStore.getToast, () => null);
  const district = useSyncExternalStore(driveStore.subscribe, driveStore.getDistrict, () => null);
  const showWelcome = ready && !welcomeClosed && !moved && !mapOpen;
  const mapButton = useRef<HTMLButtonElement>(null);

  const openMap = useCallback((opener?: HTMLButtonElement) => {
    (opener ?? mapButton.current)?.focus({ preventScroll: true });
    setMapOpen(true);
  }, []);
  const closeMap = useCallback(() => setMapOpen(false), []);

  const openNearby = useCallback(() => {
    const id = driveStore.getNearby();
    const stop = world.stops.find((s) => s.id === id);
    if (stop?.href) {
      saveDriveSession();
      routeStart();
      router.push(stop.href);
    }
  }, [world, router]);

  // Roving arrow key navigation for the HUD control toolbar (Modern Web Guidance toolbar pattern)
  const onToolbarKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    const buttons = [...e.currentTarget.querySelectorAll<HTMLButtonElement>("button:not(:disabled)")];
    const idx = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (idx === -1) return;
    e.preventDefault();
    e.stopPropagation();
    const next = buttons[(idx + (e.key === "ArrowRight" ? 1 : -1) + buttons.length) % buttons.length];
    next?.focus();
  };

  useKeyboard(mode === "drive" && !mapOpen, openNearby, openMap);

  useEffect(() => {
    if (!showWelcome) return;
    const skip = (e: KeyboardEvent) => {
      if (e.code !== "Enter" && e.code !== "NumpadEnter" && e.code !== "Escape" && e.code !== "Space") return;
      if (e.target instanceof HTMLElement && e.target.closest("a") && (e.code === "Enter" || e.code === "NumpadEnter")) return;
      if (e.target instanceof HTMLElement && e.target.closest("button") && e.code !== "Escape") {
        if (!(e.target as HTMLElement).closest('[aria-label="Welcome"]')) return;
        if ((e.target as HTMLElement).textContent?.includes("Browse")) return;
      }
      e.preventDefault();
      e.stopImmediatePropagation();
      (document.activeElement as HTMLElement | null)?.blur?.();
      setWelcomeClosed(true);
    };
    window.addEventListener("keydown", skip, true);
    return () => window.removeEventListener("keydown", skip, true);
  }, [showWelcome]);

  // the scene renders only once its code is here, so a dropped download leads to the list instead of a crashed page
  useEffect(() => {
    if (mode !== "drive") return;
    let stale = false;
    sceneCode().then(
      () => !stale && setDownloaded(true),
      () => !stale && setFailed(true),
    );
    const t = window.setTimeout(() => setSlow(true), 5000);
    return () => {
      stale = true;
      window.clearTimeout(t);
    };
  }, [mode]);
  const percent = useSteppedProgress(downloaded ? 0.6 : 0, downloaded ? 0.97 : 0.58, mode === "drive" && !ready);

  useEffect(() => {
    if (mode !== "drive") return;
    for (const s of world.stops) if (s.href) router.prefetch(s.href);
  }, [mode, world, router]);

  if (mode === "list") {
    const notice = failed
      ? "The 3D world did not download. Check your connection, then tap Drive instead."
      : lost
        ? "The graphics card stopped the 3D world. Reload the page to drive again. Every stop is listed here."
        : caps === "nogl"
          ? "3D graphics are off in this browser, so this is the list. Turn on hardware acceleration in the browser settings to drive."
          : undefined;
    return (
      <DriveList
        world={world}
        notice={notice}
        onDrive={
          caps !== "nogl" && !lost
            ? () => {
                setFailed(false);
                setReady(false);
                setSlow(false);
                setChoice("drive");
              }
            : undefined
        }
      />
    );
  }

  return (
    <main className="fixed inset-0 overflow-hidden bg-[#e7ecdf] text-[#1d2321] select-none [-webkit-tap-highlight-color:transparent] [&_:is(a,button):focus-visible]:outline-[#1d2321] [&_:is(a,button)]:touch-manipulation">
      <h1 className="sr-only">Louis Zhang: drive around the portfolio</h1>
      {mode === "drive" && downloaded && (
        <DriveScene world={world} paused={mapOpen} onReady={() => setReady(true)} onLost={() => setLost(true)} />
      )}
      {mode === "drive" && ready && !showWelcome && !mapOpen && <TouchStick />}

      {/* top bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-3 px-4 pt-[calc(env(safe-area-inset-top)+0.75rem)] sm:px-5 sm:pt-4">
        <div className={`${panel} pointer-events-auto flex items-center gap-2.5 px-3`}>
          <Link href="/" className="inline-flex min-h-11 items-center gap-1.5 font-label text-sm font-semibold text-[#3d4441] hover:text-[#1d2321]">
            <Icon d={ARROW_LEFT} />
            Portfolio
          </Link>
          <span className="h-4 w-px bg-[#1d2321]/15" aria-hidden />
          <Link href="/gallery" className="inline-flex min-h-11 items-center font-label text-sm font-semibold text-[#3d4441] hover:text-[#1d2321]">
            Canvas
          </Link>
          <span className="hidden h-4 w-px bg-[#1d2321]/15 sm:block" aria-hidden />
          <span className="hidden font-label text-sm font-bold sm:inline">Louis Zhang</span>
        </div>

        <div className="flex flex-col items-end gap-1.5">
          <div className={`${panel} pointer-events-auto p-1.5`}>
            {/* phones skip the minimap: the Map button opens the full map, and the world stays visible */}
            {isSm && (
              <button type="button" onClick={(e) => openMap(e.currentTarget)} className="mx-auto block rounded-full" aria-label="Open the map">
                <Minimap world={world} size={132} paused={mapOpen} />
              </button>
            )}
            <div className="flex items-center justify-between gap-2 px-1 pb-0.5 pt-1.5">
              <span
                key={visited.size}
                className={`font-label text-[11px] font-semibold tabular-nums ${visited.size > 0 ? "inline-block animate-[drive-pop_700ms_ease-out] text-[#1d2321]" : "text-[#5b625e]"}`}
              >
                {visited.size}/{world.stops.length} found
              </span>
            </div>
            <div
              role="toolbar"
              aria-label="Driving controls"
              onKeyDown={onToolbarKeyDown}
              className="grid grid-cols-3 gap-1 px-0.5 pb-0.5 pt-1"
            >
              <button ref={mapButton} type="button" onClick={(e) => openMap(e.currentTarget)} className={control}>
                Map
              </button>
              <button type="button" onClick={() => setChoice("list")} className={control}>
                List
              </button>
              <button type="button" onClick={() => { input.reset = true; }} className={control} aria-label="Reset car">
                Reset
              </button>
            </div>
            {/* Atmosphere, Sound & 3D Compass quick toggles */}
            <div className="mt-1 grid grid-cols-3 gap-1 px-0.5">
              <button
                type="button"
                onClick={() => driveStore.cycleAtmosphere()}
                aria-label={`Change lighting (currently ${ATM_LABEL[atmosphere]})`}
                title="Cycle Day / Golden / Dusk (L)"
                className={utilBtn}
              >
                {ATM_LABEL[atmosphere]}
              </button>
              <button
                type="button"
                aria-pressed={soundOn}
                onClick={() => driveStore.toggleSound()}
                aria-label={soundOn ? "Mute sound" : "Enable sound"}
                title="Toggle sound effects (V)"
                className={`${utilBtn} ${soundOn ? "border-[#e4572e]/50 bg-[#e4572e]/12 text-[#a43e21]" : ""}`}
              >
                {soundOn ? "SFX On" : "Muted"}
              </button>
              <button
                type="button"
                aria-pressed={compassMode !== "off"}
                onClick={() => driveStore.toggleCompass()}
                aria-label={compassMode === "off" ? "Show waypoint arrow" : "Hide waypoint arrow"}
                title="Toggle guide arrow (G)"
                className={`${utilBtn} ${compassMode !== "off" ? "border-[#1d2321]/30 bg-[#e7ecdf] text-[#1d2321]" : ""}`}
              >
                {compassMode === "off" ? "No Guide" : "Guide"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* first visit: who this is, what to do, and a way out for anyone who would rather read */}
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 z-30 flex justify-center px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] transition-all duration-300 sm:inset-y-0 sm:items-center sm:pb-0 ${showWelcome ? "opacity-100" : "translate-y-3 opacity-0"}`}
        aria-hidden={!showWelcome}
      >
        <div className={`${panel} ${showWelcome ? "pointer-events-auto" : ""} w-full max-w-[440px] bg-[#fbfaf6] p-5 sm:p-6`} role="dialog" aria-label="Welcome">
          <h2 className="font-label text-[1.7rem] font-bold leading-tight text-[#1d2321]">Louis Zhang</h2>
          <p className="mt-0.5 text-[15px] text-[#3d4441]">Mechanical engineering, Polytechnique Montréal</p>
          <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-[#a43e21]">
            <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[#e4572e]" />
            {GAME_CONTACT.availability}
          </p>

          <p className="mt-4 text-sm leading-relaxed text-pretty text-[#3d4441]">
            Explore my work by car: <b className="font-semibold text-[#1d2321]">{world.stops.length} stops</b> with my projects, internships at Tesla, Lockheed Martin
            and the City of Montréal, hackathon wins and community roles. Pull up to one to see it.
          </p>
          {featured?.href && (
            <Link
              href={featured.href}
              tabIndex={showWelcome ? 0 : -1}
              className="mt-3 flex min-h-11 items-center justify-between gap-3 rounded-[4px] border border-[#1d2321]/15 bg-[#e7ecdf] px-3 font-label text-sm font-bold hover:bg-[#dfe5d7] hover:underline"
            >
              {featured.title}
              <span aria-hidden>↗</span>
            </Link>
          )}

          {/* controls as keys, not a sentence */}
          <dl className="mt-4 hidden grid-cols-2 gap-x-4 gap-y-2 text-xs text-[#5b625e] pointer-fine:grid">
            {[
              [["W", "A", "S", "D"], "Drive (or arrows)"],
              [["Enter"], "Open a stop"],
              [["Shift"], "Boost"],
              [["Space"], "Drift"],
              [["L"], "Day / Golden / Dusk"],
              [["V", "H"], "Sound / Horn"],
              [["M", "G"], "Map / Guide"],
              [["R"], "Reset car"],
            ].map(([keys, label]) => (
              <div key={label as string} className="flex items-center gap-2">
                <dt className="flex gap-0.5">
                  {(keys as string[]).map((k) => (
                    <kbd key={k} className="min-w-[1.5rem] rounded-[4px] border border-[#1d2321]/20 border-b-2 bg-white px-1.5 py-0.5 text-center font-label text-[11px] font-semibold text-[#1d2321]">
                      {k}
                    </kbd>
                  ))}
                </dt>
                <dd>{label as string}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-xs text-[#5b625e] pointer-fine:hidden">Drive with the left stick. The buttons on the right boost, drift and honk. Tap Map to jump to any stop.</p>

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              tabIndex={showWelcome ? 0 : -1}
              onClick={(e) => {
                e.currentTarget.blur();
                setWelcomeClosed(true);
              }}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-[4px] bg-[#1d2321] px-4 font-label text-sm font-semibold text-[#fbfaf6] hover:bg-black"
            >
              Start driving
              <kbd className="hidden rounded-[3px] border border-white/25 px-1 font-sans text-[10px] font-medium text-white/70 pointer-fine:inline">Enter</kbd>
            </button>
            <button
              type="button"
              tabIndex={showWelcome ? 0 : -1}
              onClick={() => setChoice("list")}
              className="min-h-11 flex-1 rounded-[4px] border border-[#1d2321]/20 bg-white px-4 font-label text-sm font-semibold text-[#1d2321] hover:border-[#1d2321]/45"
            >
              Browse as a list
            </button>
          </div>
        </div>
      </div>

      {/* district indicator */}
      <div className="pointer-events-none absolute inset-x-0 top-[calc(env(safe-area-inset-top)+4.25rem)] z-20 flex justify-start px-4 sm:top-[1.35rem] sm:justify-center" aria-live="polite">
        <p
          key={district ?? "none"}
          className={`${panel} max-w-[55%] px-3 py-1.5 font-label text-[13px] font-semibold leading-snug tracking-[0.02em] text-[#1d2321] transition-opacity duration-300 sm:max-w-none ${district && !showWelcome && !mapOpen ? "animate-[drive-area_500ms_ease-out] opacity-100" : "opacity-0"}`}
        >
          {district ?? ""}
        </p>
      </div>

      {/* transient discovery & bowling toasts */}
      {toast && (
        <div key={toast.id} className="pointer-events-none absolute inset-x-0 top-[36%] z-20 flex justify-center px-4" role="status" aria-live="polite">
          <p className="animate-[drive-toast_1.9s_ease-out_forwards] rounded-[8px] border border-[#1d2321]/12 bg-[#fbfaf6]/94 px-4 py-1.5 font-label text-2xl font-bold text-[#1d2321] opacity-0 shadow-md backdrop-blur-sm sm:text-3xl">
            {toast.text}
          </p>
        </div>
      )}

      {mapOpen && <MapOverlay world={world} visited={visited} onClose={closeMap} />}

      {/* everything found */}
      {visited.size === world.stops.length && !doneDismissed && (
        <div className="pointer-events-none absolute inset-x-0 top-[calc(env(safe-area-inset-top)+4.5rem)] z-20 flex justify-center px-4 sm:top-5">
          <div className={`${panel} pointer-events-auto flex max-w-[420px] items-start gap-3 px-4 py-3`} role="status">
            <div className="min-w-0">
              <p className="font-label text-[13px] font-semibold text-[#705000]">All {world.stops.length} found</p>
              <p className="mt-0.5 text-sm leading-snug text-[#1d2321]">
                Thanks for driving by. The mailbox in the south-west has my email, LinkedIn and GitHub.
              </p>
            </div>
            <button type="button" onClick={() => setDoneDismissed(true)} className="-my-2 -mr-2 grid h-11 w-11 shrink-0 place-items-center rounded-[4px] text-[#5b625e] hover:bg-[#1d2321]/5 hover:text-[#1d2321]" aria-label="Dismiss">
              <Icon d={CLOSE} />
            </button>
          </div>
        </div>
      )}

      {/* proximity card */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] pointer-coarse:pb-[calc(env(safe-area-inset-bottom)+10.5rem)] sm:pb-6">
        {shown && <StopCard stop={shown} visible={Boolean(nearby)} />}
      </div>

      {/* desktop telemetry pill once driving (zero rerenders) */}
      <TelemetryPill hidden={!ready || showWelcome || mapOpen || !moved} />

      {/* controls hint before first move; on phones it sits above the stick, clear of the action buttons */}
      <div
        className={`pointer-events-none absolute bottom-0 left-0 z-20 hidden px-5 pb-6 transition-opacity duration-700 pointer-fine:block ${nearby || showWelcome || moved ? "opacity-0" : "opacity-100"}`}
      >
        <p className={`${panel} px-3 py-2 font-label text-xs text-[#5b625e]`}>
          <b className="text-[#1d2321]">WASD</b> drive, <b className="text-[#1d2321]">Shift</b> boost,{" "}
          <b className="text-[#1d2321]">Space</b> drift, <b className="text-[#1d2321]">H</b> horn, <b className="text-[#1d2321]">L</b> dusk
        </p>
      </div>
      <div
        className={`pointer-events-none absolute bottom-0 left-0 z-20 hidden pb-[calc(env(safe-area-inset-bottom)+136px)] pl-[calc(env(safe-area-inset-left)+28px)] transition-opacity duration-500 pointer-coarse:flex ${moved || nearby || showWelcome ? "opacity-0" : "opacity-100"}`}
      >
        <p className={`${panel} px-3 py-2 font-label text-xs font-semibold text-[#1d2321]`}>Push the stick to drive</p>
      </div>

      {/* light loading state */}
      <div
        className={`absolute inset-0 z-30 grid place-items-center bg-[#e7ecdf] transition-opacity duration-500 ${ready ? "pointer-events-none opacity-0" : "opacity-100"}`}
        aria-hidden={ready}
      >
        <div className={`w-64 text-center ${ready ? "invisible" : ""}`}>
          <p className="font-label text-lg font-bold">Louis Zhang</p>
          <p className="mt-1 flex justify-between gap-4 text-sm text-[#5b625e]">
            <span role="status">{downloaded ? "Building the roads" : "Downloading the 3D world"}</span>
            <span className="tabular-nums">{percent}%</span>
          </p>
          <div className="mt-3 h-1 w-full overflow-hidden rounded-[2px] bg-[#1d2321]/15">
            <div className="h-full origin-left bg-[#1d2321] transition-transform duration-150" style={{ transform: `scaleX(${percent / 100})` }} />
          </div>
          {/* the space is always held, so the bar does not jump when the button arrives */}
          <div className={slow ? "mt-6" : "invisible mt-6"}>
            <p className="text-sm text-[#5b625e]">This is slower than usual.</p>
            <button type="button" onClick={() => setChoice("list")} className={`${control} mt-2 min-h-11 px-4 text-sm`}>
              Browse as a list
            </button>
          </div>
        </div>
      </div>
      <style>{`@keyframes drive-area{0%{opacity:0;transform:translateY(-6px);letter-spacing:.3em}100%{opacity:1;transform:none}}@keyframes drive-toast{0%{opacity:0;transform:scale(.82)}12%{opacity:1;transform:scale(1.04)}25%{transform:scale(1)}75%{opacity:1}100%{opacity:0;transform:translateY(-12px)}}@keyframes drive-pop{0%{transform:scale(1)}30%{transform:scale(1.35);color:#c9971c}100%{transform:scale(1)}}`}</style>
    </main>
  );
}
