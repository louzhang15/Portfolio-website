"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { GAME_CONTACT } from "@/data/gameContact";
import type { Stop, WorldData } from "./driveData";
import DriveList from "./DriveList";
import { driveStore, input } from "./driveStore";
import MapOverlay from "./MapOverlay";
import Minimap from "./Minimap";
import TouchStick from "./TouchStick";

/* the 3D chunk (three + R3F + the world) only loads when the visitor actually drives */
const DriveScene = dynamic(() => import("./DriveScene"), { ssr: false, loading: () => null });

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
const control = "min-h-11 rounded-[4px] border border-[#1d2321]/15 bg-white px-1.5 font-label text-[13px] font-semibold text-[#1d2321] hover:border-[#1d2321]/40 active:bg-[#e7ecdf] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1d2321] pointer-coarse:min-w-11";

function StopCard({ stop, visible }: { stop: Stop; visible: boolean }) {
  return (
    <div
      className={`pointer-events-auto mx-auto w-full max-w-[440px] transition-all duration-200 ease-out ${visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"}`}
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
  const [choice, setChoice] = useState<"drive" | "list" | null>(null);
  const [lost, setLost] = useState(false);
  const [doneDismissed, setDoneDismissed] = useState(false);
  const [ready, setReady] = useState(false);
  const router = useRouter();

  const nearbyId = useSyncExternalStore(driveStore.subscribe, driveStore.getNearby, () => null);
  const visited = useSyncExternalStore(driveStore.subscribe, driveStore.getVisited, driveStore.getVisited);
  const moved = useSyncExternalStore(driveStore.subscribe, driveStore.getMoved, () => false);
  const nearby = world.stops.find((s) => s.id === nearbyId) ?? null;
  const featured = world.stops.find((s) => s.featureImage && s.href);
  const contact = world.stops.find((s) => s.kind === "contact");
  // keep the last card mounted while it fades out
  const [shown, setShown] = useState<Stop | null>(null);
  if (nearby && nearby !== shown) setShown(nearby);

  // everyone with WebGL gets the world (reduced motion only calms the camera); the list is one tap away
  const mode = lost || caps === "nogl" ? "list" : (choice ?? (caps === "unknown" ? "pending" : "drive"));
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
    if (stop?.href) router.push(stop.href);
  }, [world, router]);
  // stays on under the welcome card: its capture handler takes Enter/Space/Esc, and a drive key starts driving (closing the card)
  useKeyboard(mode === "drive" && !mapOpen, openNearby, openMap);

  // the welcome card: Enter (or Esc / Space) skips straight to driving
  useEffect(() => {
    if (!showWelcome) return;
    const skip = (e: KeyboardEvent) => {
      if (e.code !== "Enter" && e.code !== "NumpadEnter" && e.code !== "Escape" && e.code !== "Space") return;
      if (e.target instanceof HTMLElement && e.target.closest("a") && (e.code === "Enter" || e.code === "NumpadEnter")) return;
      if (e.target instanceof HTMLElement && e.target.closest("button") && e.code !== "Escape") {
        // a focused button handles Enter itself (List view, etc.)
        if (!(e.target as HTMLElement).closest('[aria-label="Welcome"]')) return;
        if ((e.target as HTMLElement).textContent?.includes("Browse")) return;
      }
      e.preventDefault();
      e.stopImmediatePropagation();
      (document.activeElement as HTMLElement | null)?.blur?.();
      setWelcomeClosed(true);
    };
    // capture, so the driving handler (Enter = open a stop) never sees this key
    window.addEventListener("keydown", skip, true);
    return () => window.removeEventListener("keydown", skip, true);
  }, [showWelcome]);

  useEffect(() => {
    if (mode !== "drive") return;
    // warm the case-study routes the visitor is driving towards
    for (const s of world.stops) if (s.href) router.prefetch(s.href);
  }, [mode, world, router]);

  if (mode === "list") {
    return <DriveList world={world} onDrive={caps !== "nogl" && !lost ? () => setChoice("drive") : undefined} />;
  }

  return (
    <main className="fixed inset-0 overflow-hidden bg-[#e7ecdf] text-[#1d2321] select-none [-webkit-tap-highlight-color:transparent] [&_:is(a,button):focus-visible]:outline-[#1d2321] [&_:is(a,button)]:touch-manipulation">
      <h1 className="sr-only">Louis Zhang: drive around the portfolio</h1>
      {mode === "drive" && (
        <DriveScene world={world} onReady={() => setReady(true)} onLost={() => setLost(true)} />
      )}
      {mode === "drive" && ready && !showWelcome && !mapOpen && <TouchStick />}

      {/* top bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-3 px-4 pt-[calc(env(safe-area-inset-top)+0.75rem)] sm:px-5 sm:pt-4">
        <div className={`${panel} pointer-events-auto flex items-center gap-3 px-3`}>
          <Link href="/" className="inline-flex min-h-11 items-center gap-1.5 font-label text-sm font-semibold text-[#3d4441] hover:text-[#1d2321]">
            <Icon d={ARROW_LEFT} />
            Portfolio
          </Link>
          <span className="hidden h-4 w-px bg-[#1d2321]/15 sm:block" aria-hidden />
          <span className="hidden font-label text-sm font-bold sm:inline">Louis Zhang</span>
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className={`${panel} pointer-events-auto p-1.5`} role="group" aria-label="Driving controls">
            <button type="button" onClick={(e) => openMap(e.currentTarget)} className="mx-auto block rounded-full" aria-label="Open the map">
              <span className="hidden sm:block">
                <Minimap world={world} size={132} />
              </span>
              <span className="block sm:hidden">
                <Minimap world={world} size={96} />
              </span>
            </button>
            <div className="flex items-center justify-between gap-2 px-1 pb-0.5 pt-1.5">
              <span
                key={visited.size}
                className={`font-label text-[11px] font-semibold tabular-nums ${visited.size > 0 ? "inline-block animate-[drive-pop_700ms_ease-out] text-[#1d2321]" : "text-[#5b625e]"}`}
              >
                {visited.size}/{world.stops.length} found
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1 px-0.5 pb-0.5 pt-1">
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
          <p className="mt-0.5 text-[15px] text-[#3d4441]">Mechanical engineering · Polytechnique Montréal</p>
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
              [["M"], "Map"],
              [["Space"], "Drift"],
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
          <p className="mt-4 text-xs text-[#5b625e] pointer-fine:hidden">Steer with the stick in the bottom-left corner: push it the way you want to go. Tap Map to jump to a stop or Reset to return to the start.</p>

          <div className="mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              tabIndex={showWelcome ? 0 : -1}
              onClick={(e) => {
                // hand the keyboard back to the world, so Enter opens the stop you drive to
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

      {/* where you are: the district name, shown here so nothing in the 3D world can ever cover it */}
      <div className="pointer-events-none absolute inset-x-0 top-[calc(env(safe-area-inset-top)+4.25rem)] z-20 flex justify-start px-4 sm:top-[1.35rem] sm:justify-center" aria-live="polite">
        {/* phones: left of the minimap, wrapping if long */}
        <p
          key={district ?? "none"}
          className={`${panel} max-w-[55%] px-3 py-1.5 font-label text-[13px] font-semibold leading-snug tracking-[0.02em] sm:max-w-none text-[#1d2321] transition-opacity duration-300 ${district && !showWelcome && !mapOpen ? "animate-[drive-area_500ms_ease-out] opacity-100" : "opacity-0"}`}
        >
          {district ?? ""}
        </p>
      </div>

      {/* little cheers (bowling) */}
      {toast && (
        <div key={toast.id} className="pointer-events-none absolute inset-x-0 top-[38%] z-20 flex justify-center">
          <p className="animate-[drive-toast_1.8s_ease-out_forwards] font-label text-4xl font-bold text-[#1d2321] opacity-0 [text-shadow:0_2px_0_#fbfaf6]">{toast.text}</p>
        </div>
      )}

      {mapOpen && <MapOverlay world={world} visited={visited} onClose={closeMap} />}

      {/* everything found: a small thank-you with the way to reach out */}
      {visited.size === world.stops.length && !doneDismissed && (
        <div className="pointer-events-none absolute inset-x-0 top-[calc(env(safe-area-inset-top)+4.5rem)] z-20 flex justify-center px-4 sm:top-5">
          <div className={`${panel} pointer-events-auto flex max-w-[420px] items-start gap-3 px-4 py-3`} role="status">
            <div className="min-w-0">
              <p className="font-label text-[11px] font-semibold uppercase tracking-[0.14em] text-[#705000]">All {world.stops.length} found</p>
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
      {/* on touch screens the card sits above the fixed stick (bottom-left), so neither covers the other */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] pointer-coarse:pb-[calc(env(safe-area-inset-bottom)+8.5rem)] sm:pb-6">
        {shown && <StopCard stop={shown} visible={Boolean(nearby)} />}
      </div>

      {/* controls hint */}
      <div
        className={`pointer-events-none absolute bottom-0 left-0 z-20 hidden px-5 pb-6 transition-opacity duration-700 pointer-fine:block ${nearby || showWelcome || moved ? "opacity-0" : "opacity-100"}`}
      >
        <p className={`${panel} px-3 py-2 font-label text-xs text-[#5b625e]`}>
          <b className="text-[#1d2321]">WASD</b> or <b className="text-[#1d2321]">arrows</b> to drive · <b className="text-[#1d2321]">Shift</b> boost ·{" "}
          <b className="text-[#1d2321]">Space</b> drift · <b className="text-[#1d2321]">R</b> reset
        </p>
      </div>
      <div
        className={`pointer-events-none absolute bottom-0 left-0 z-20 hidden pb-[calc(env(safe-area-inset-bottom)+3.4rem)] pl-[calc(env(safe-area-inset-left)+8.25rem)] transition-opacity duration-500 pointer-coarse:flex ${moved || nearby || showWelcome ? "opacity-0" : "opacity-100"}`}
      >
        <p className={`${panel} px-3 py-2 font-label text-xs font-semibold text-[#1d2321]`}>Push the stick to drive</p>
      </div>

      {/* light loading state: no assets to wait for, only the 3D chunk and a first frame */}
      <div
        className={`absolute inset-0 z-30 grid place-items-center bg-[#e7ecdf] transition-opacity duration-500 ${ready ? "pointer-events-none opacity-0" : "opacity-100"}`}
        aria-hidden={ready}
      >
        <div className={`w-48 text-center ${ready ? "invisible" : ""}`}>
          <p className="font-label text-lg font-bold">Louis Zhang</p>
          <p className="mt-1 text-xs text-[#5b625e]">Warming up the engine…</p>
          <div className="mt-4 h-px w-full overflow-hidden bg-[#1d2321]/15">
            <div className="h-full w-1/3 animate-[drive-load_1.1s_ease-in-out_infinite] bg-[#1d2321]" />
          </div>
        </div>
      </div>
      <style>{`@keyframes drive-load{0%{transform:translateX(-100%)}100%{transform:translateX(300%)}}@keyframes drive-area{0%{opacity:0;transform:translateY(-6px);letter-spacing:.3em}100%{opacity:1;transform:none}}@keyframes drive-toast{0%{opacity:0;transform:scale(.8)}12%{opacity:1;transform:scale(1.06)}25%{transform:scale(1)}75%{opacity:1}100%{opacity:0;transform:translateY(-12px)}}@keyframes drive-pop{0%{transform:scale(1)}30%{transform:scale(1.35);color:#c9971c}100%{transform:scale(1)}}`}</style>
    </main>
  );
}
