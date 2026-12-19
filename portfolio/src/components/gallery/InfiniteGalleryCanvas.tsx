"use client";

import { ArrowLeft, ArrowUpRight, CarFront, Minus, Plus, RotateCcw, Search } from "lucide-react";
import { openCommandPalette } from "@/components/CommandPalette";
import Image from "next/image";
import Link from "next/link";
import {
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import "../prototype/prototype.css";
import "./gallery.css";
import {
  CARD_H,
  CARD_W,
  GALLERY_CATEGORIES,
  INITIAL_CAM_X,
  INITIAL_CAM_Y,
  TILE_H,
  TILE_W,
  type GalleryCardData,
  type GalleryCategory,
} from "./galleryData";

const MIN_ZOOM = 0.6;
const MAX_ZOOM = 1.35;
const ZOOM_STEP = 0.15;
const DRAG_THRESHOLD_PX = 6;
const MINIMAP_SCALE = 0.09;
const MINIMAP_W = Math.round(TILE_W * MINIMAP_SCALE); // 185
const MINIMAP_H = Math.round(TILE_H * MINIMAP_SCALE); // 95

const TILE_OFFSETS: readonly number[] = [-1, 0, 1];

const getInitialCamera = (vw: number) => ({
  x: INITIAL_CAM_X,
  y: INITIAL_CAM_Y,
  zoom: vw < 640 ? 0.78 : 1,
});

const wrap = (v: number, size: number) => ((v % size) + size) % size;

const shortestDelta = (from: number, to: number, size: number) => {
  let d = (to - from) % size;
  if (d > size / 2) d -= size;
  if (d < -size / 2) d += size;
  return d;
};

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function LatexMiniVisual() {
  return (
    <div className="grid h-full w-full grid-cols-[4fr_auto_6fr] items-stretch gap-2 bg-[var(--bg-light)] p-3">
      <div className="flex flex-col justify-center gap-1.5 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] p-2.5 shadow-sm">
        <span className="font-mono text-[9px] text-[var(--text-tertiary)]">PDF / DOCX</span>
        <span className="h-1.5 w-3/5 rounded-full bg-[var(--text)] opacity-70" />
        <span className="h-px w-full bg-[var(--border-hover)]" />
        <span className="h-1 w-full rounded-full bg-[var(--border-hover)]" />
        <span className="h-1 w-4/5 rounded-full bg-[var(--border-hover)]" />
        <span className="mt-1 h-1.5 w-2/5 rounded-full bg-[var(--text)] opacity-50" />
        <span className="h-1 w-11/12 rounded-full bg-[var(--border-hover)]" />
        <span className="h-1 w-3/4 rounded-full bg-[var(--border-hover)]" />
      </div>
      <span aria-hidden="true" className="self-center font-mono text-sm font-semibold text-[var(--accent)]">
        →
      </span>
      <div className="flex flex-col justify-center rounded-[6px] bg-[var(--mat-graphite)] p-2.5 font-mono text-[9px] leading-[1.6] text-[var(--mat-alu-hi)]">
        <span className="text-[var(--accent)]">\section&#123;Experience&#125;</span>
        <span className="opacity-75">\resumeSubheading</span>
        <span className="mt-1 text-[var(--accent)]">\section&#123;Projects&#125;</span>
        <span className="opacity-75">\resumeItem&#123;...&#125;</span>
        <span className="mt-1 text-[var(--accent)]">\section&#123;Skills&#125;</span>
      </div>
    </div>
  );
}

const GalleryCard = memo(function GalleryCard({
  card,
  dimmed,
  highlighted,
  isCanonical,
  onFocusCard,
}: {
  card: GalleryCardData;
  dimmed: boolean;
  highlighted: boolean;
  isCanonical: boolean;
  onFocusCard: (card: GalleryCardData) => void;
}) {
  const isDrawing = card.fit === "drawing";
  const isBrand = card.fit === "brand";
  const isContain = card.fit === "contain";

  return (
    <Link
      href={card.href}
      draggable={false}
      tabIndex={isCanonical ? undefined : -1}
      onFocus={isCanonical ? () => onFocusCard(card) : undefined}
      style={{ left: card.x, top: card.y, width: CARD_W, height: CARD_H }}
      className={`gallery-card group absolute flex flex-col overflow-hidden rounded-[14px] border bg-[var(--surface)] shadow-[0_18px_40px_-28px_rgba(0,0,0,0.3)] ${
        dimmed
          ? "scale-[0.96] border-[var(--border-light)] opacity-20"
          : highlighted
            ? "border-[var(--accent)] opacity-100 ring-1 ring-[var(--accent)]/40"
            : "border-[var(--border-light)] opacity-100"
      }`}
    >
      <div
        className={`relative h-[172px] w-full shrink-0 overflow-hidden ${
          isDrawing
            ? "gallery-drawing-grid"
            : isBrand
              ? card.brandClass ?? "bg-[var(--mat-graphite)]"
              : isContain || card.fit === "cover"
                ? "bg-[var(--mat-ink)]"
                : "bg-[var(--bg-light)]"
        }`}
      >
        {card.visual === "latex" ? (
          <div className="gallery-card-media h-full w-full">
            <LatexMiniVisual />
          </div>
        ) : card.image ? (
          <div className="gallery-card-media relative h-full w-full">
            <Image
              src={card.image}
              alt={isCanonical ? card.title : ""}
              fill
              sizes="360px"
              draggable={false}
              unoptimized={card.unoptimized}
              className={
                isBrand
                  ? "object-contain p-7"
                  : isDrawing
                    ? "object-contain p-2.5"
                    : isContain
                      ? "object-contain"
                      : "object-cover"
              }
              style={card.fit === "cover" ? { objectPosition: card.objectPosition } : undefined}
            />
          </div>
        ) : null}

        <div className="pointer-events-none absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-2">
          <span
            className={`rounded-[6px] px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.06em] ${
              isDrawing || card.visual === "latex"
                ? "border border-[var(--border-light)] bg-[rgba(var(--bg-rgb),0.9)] text-[var(--text-secondary)]"
                : "bg-[rgba(20,21,24,0.82)] text-[var(--mat-alu-hi)] backdrop-blur-sm"
            }`}
          >
            {card.category}
          </span>
          {card.badge && (
            <span className="truncate rounded-[6px] bg-[var(--accent)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent-ink)]">
              {card.badge}
            </span>
          )}
        </div>
      </div>

      <div className="flex h-[92px] flex-col justify-between px-4 py-3">
        <div className="min-w-0">
          <h2 className="truncate text-[16px] font-semibold leading-snug text-[var(--text)]">
            {card.title}
          </h2>
          <p className="mt-0.5 truncate text-[12px] text-[var(--text-secondary)]">
            {card.subtitle}
          </p>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="truncate font-mono text-[11px] tabular-nums text-[var(--accent-on-light)]">
            {card.metric ?? "Case study"}
          </span>
          <ArrowUpRight
            aria-hidden="true"
            className="h-3.5 w-3.5 shrink-0 text-[var(--text-tertiary)] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[var(--text)]"
          />
        </div>
      </div>
    </Link>
  );
});

export default function InfiniteGalleryCanvas({ cards }: { cards: GalleryCardData[] }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const coordsRef = useRef<HTMLSpanElement>(null);
  const minimapRef = useRef<HTMLDivElement>(null);
  const minimapRectRef = useRef<HTMLDivElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);

  const camRef = useRef({
    x: INITIAL_CAM_X,
    y: INITIAL_CAM_Y,
    vx: 0,
    vy: 0,
    zoom: 1,
    targetZoom: 1,
    targetX: INITIAL_CAM_X,
    targetY: INITIAL_CAM_Y,
    gliding: false,
    vw: 1440,
    vh: 900,
  });

  const rafRef = useRef(0);
  const lastTimeRef = useRef(0);
  const reduceMotionRef = useRef(false);
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const dragMetaRef = useRef({
    didDrag: false,
    downX: 0,
    downY: 0,
    lastPinchDist: 0,
    lastMoveTime: 0,
  });
  const suppressClickRef = useRef(false);
  const clearSuppressTimerRef = useRef<number | null>(null);
  const minimapDraggingRef = useRef(false);

  const [filter, setFilter] = useState<GalleryCategory>("All");
  const [zoomPct, setZoomPct] = useState(100);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

  const applyCamera = useCallback(() => {
    const cam = camRef.current;
    const wx = wrap(cam.x, TILE_W);
    const wy = wrap(cam.y, TILE_H);
    const tx = cam.vw / 2 - wx * cam.zoom;
    const ty = cam.vh / 2 - wy * cam.zoom;

    if (worldRef.current) {
      worldRef.current.style.transform = `translate3d(${tx}px, ${ty}px, 0) scale(${cam.zoom})`;
    }
    if (bgRef.current) {
      const major = 96 * cam.zoom;
      const minor = 24 * cam.zoom;
      bgRef.current.style.backgroundSize = `${major}px ${major}px, ${major}px ${major}px, ${minor}px ${minor}px, ${minor}px ${minor}px`;
      bgRef.current.style.backgroundPosition = `${tx}px ${ty}px`;
    }
    if (coordsRef.current) {
      const rx = String(Math.round(wx)).padStart(4, "0");
      const ry = String(Math.round(wy)).padStart(4, "0");
      coordsRef.current.textContent = `X ${rx} · Y ${ry}`;
    }
    if (minimapRectRef.current) {
      const viewW = Math.min(MINIMAP_W, (cam.vw / cam.zoom) * MINIMAP_SCALE);
      const viewH = Math.min(MINIMAP_H, (cam.vh / cam.zoom) * MINIMAP_SCALE);
      const mx = wx * MINIMAP_SCALE - viewW / 2;
      const my = wy * MINIMAP_SCALE - viewH / 2;
      minimapRectRef.current.style.width = `${viewW}px`;
      minimapRectRef.current.style.height = `${viewH}px`;
      minimapRectRef.current.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
    }
  }, []);

  const syncZoomPct = useCallback((z: number) => {
    const next = Math.round(z * 100);
    setZoomPct((prev) => (prev === next ? prev : next));
  }, []);

  const ensureLoop = useCallback(() => {
    if (rafRef.current) return;
    lastTimeRef.current = 0;

    const tick = (now: number) => {
      const cam = camRef.current;
      const dt = lastTimeRef.current
        ? Math.min(0.05, Math.max(0.001, (now - lastTimeRef.current) / 1000))
        : 0.016;
      lastTimeRef.current = now;
      let active = false;

      if (reduceMotionRef.current) {
        cam.x = cam.gliding ? cam.targetX : cam.x;
        cam.y = cam.gliding ? cam.targetY : cam.y;
        cam.zoom = cam.targetZoom;
        cam.vx = 0;
        cam.vy = 0;
        cam.gliding = false;
        syncZoomPct(cam.zoom);
      } else {
        // Zoom easing
        if (Math.abs(cam.targetZoom - cam.zoom) > 0.0005) {
          const za = 1 - Math.exp(-dt * 12);
          cam.zoom += (cam.targetZoom - cam.zoom) * za;
          active = true;
        } else if (cam.zoom !== cam.targetZoom) {
          cam.zoom = cam.targetZoom;
        }

        if (cam.gliding) {
          const dx = shortestDelta(cam.x, cam.targetX, TILE_W);
          const dy = shortestDelta(cam.y, cam.targetY, TILE_H);
          if (Math.hypot(dx, dy) < 0.6) {
            cam.x = cam.targetX;
            cam.y = cam.targetY;
            cam.gliding = false;
          } else {
            const ga = 1 - Math.exp(-dt * 10);
            cam.x += dx * ga;
            cam.y += dy * ga;
            active = true;
          }
        } else if (pointersRef.current.size === 0 && (Math.abs(cam.vx) > 0 || Math.abs(cam.vy) > 0)) {
          cam.x += cam.vx * dt;
          cam.y += cam.vy * dt;
          const damp = Math.exp(-dt * 5.2);
          cam.vx *= damp;
          cam.vy *= damp;
          if (Math.hypot(cam.vx, cam.vy) < 4) {
            cam.vx = 0;
            cam.vy = 0;
          } else {
            active = true;
          }
        }
      }

      cam.x = wrap(cam.x, TILE_W);
      cam.y = wrap(cam.y, TILE_H);
      applyCamera();

      if (active) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = 0;
        lastTimeRef.current = 0;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [applyCamera, syncZoomPct]);

  const markInteracted = useCallback(() => {
    setHasInteracted((prev) => (prev ? prev : true));
  }, []);

  const zoomAt = useCallback(
    (nextZoomRaw: number, clientX?: number, clientY?: number) => {
      const cam = camRef.current;
      const nextZoom = clamp(nextZoomRaw, MIN_ZOOM, MAX_ZOOM);
      const ax = clientX ?? cam.vw / 2;
      const ay = clientY ?? cam.vh / 2;
      // Keep the world point under (ax, ay) stationary when zooming
      const worldX = cam.x + (ax - cam.vw / 2) / cam.zoom;
      const worldY = cam.y + (ay - cam.vh / 2) / cam.zoom;
      cam.gliding = false;
      cam.vx = 0;
      cam.vy = 0;
      cam.targetZoom = nextZoom;
      cam.zoom = nextZoom;
      cam.x = wrap(worldX - (ax - cam.vw / 2) / nextZoom, TILE_W);
      cam.y = wrap(worldY - (ay - cam.vh / 2) / nextZoom, TILE_H);
      syncZoomPct(nextZoom);
      applyCamera();
      markInteracted();
    },
    [applyCamera, markInteracted, syncZoomPct]
  );

  const resetView = useCallback(() => {
    const cam = camRef.current;
    const init = getInitialCamera(cam.vw);
    cam.vx = 0;
    cam.vy = 0;
    cam.targetX = init.x;
    cam.targetY = init.y;
    cam.targetZoom = init.zoom;
    cam.gliding = true;
    syncZoomPct(init.zoom);
    setFilter("All");
    setStatusMsg("View reset to center");
    ensureLoop();
  }, [ensureLoop, syncZoomPct]);

  const handleFocusCard = useCallback(
    (card: GalleryCardData) => {
      const cam = camRef.current;
      cam.vx = 0;
      cam.vy = 0;
      cam.targetX = card.x + CARD_W / 2;
      cam.targetY = card.y + CARD_H / 2;
      cam.gliding = true;
      markInteracted();
      ensureLoop();
    },
    [ensureLoop, markInteracted]
  );

  // Measure viewport, handle reduced-motion, wheel/trackpad, and keyboard shortcuts
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    reduceMotionRef.current = mq.matches;
    const onMq = (e: MediaQueryListEvent) => {
      reduceMotionRef.current = e.matches;
    };
    mq.addEventListener("change", onMq);

    const updateSize = (initial = false) => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      camRef.current.vw = vw;
      camRef.current.vh = vh;
      if (initial) {
        const init = getInitialCamera(vw);
        camRef.current.x = init.x;
        camRef.current.y = init.y;
        camRef.current.targetX = init.x;
        camRef.current.targetY = init.y;
        camRef.current.zoom = init.zoom;
        camRef.current.targetZoom = init.zoom;
        syncZoomPct(init.zoom);
      }
      applyCamera();
    };
    updateSize(true);

    const onResize = () => updateSize(false);
    window.addEventListener("resize", onResize);

    const stage = stageRef.current;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      markInteracted();
      const cam = camRef.current;
      cam.gliding = false;

      if (e.ctrlKey || e.metaKey) {
        const factor = Math.exp(-e.deltaY * 0.008);
        zoomAt(cam.targetZoom * factor, e.clientX, e.clientY);
        return;
      }

      cam.vx = 0;
      cam.vy = 0;
      cam.x = wrap(cam.x + e.deltaX / cam.zoom, TILE_W);
      cam.y = wrap(cam.y + e.deltaY / cam.zoom, TILE_H);
      applyCamera();
    };
    stage?.addEventListener("wheel", onWheel, { passive: false });

    const onKeyDown = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;

      if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        zoomAt(camRef.current.targetZoom + ZOOM_STEP);
        setStatusMsg(`Zoom ${Math.round(camRef.current.targetZoom * 100)}%`);
        return;
      }
      if (e.key === "-" || e.key === "_") {
        e.preventDefault();
        zoomAt(camRef.current.targetZoom - ZOOM_STEP);
        setStatusMsg(`Zoom ${Math.round(camRef.current.targetZoom * 100)}%`);
        return;
      }
      if (e.key === "0") {
        e.preventDefault();
        resetView();
        return;
      }

      // Leave arrow keys to the composite toolbar when focus is inside it
      if (toolbarRef.current?.contains(t)) return;

      const step = 140 / camRef.current.zoom;
      const cam = camRef.current;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        cam.targetX = wrap(cam.x - step, TILE_W);
        cam.targetY = cam.y;
        cam.gliding = true;
        markInteracted();
        ensureLoop();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        cam.targetX = wrap(cam.x + step, TILE_W);
        cam.targetY = cam.y;
        cam.gliding = true;
        markInteracted();
        ensureLoop();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        cam.targetX = cam.x;
        cam.targetY = wrap(cam.y - step, TILE_H);
        cam.gliding = true;
        markInteracted();
        ensureLoop();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        cam.targetX = cam.x;
        cam.targetY = wrap(cam.y + step, TILE_H);
        cam.gliding = true;
        markInteracted();
        ensureLoop();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (clearSuppressTimerRef.current !== null) {
        window.clearTimeout(clearSuppressTimerRef.current);
      }
      mq.removeEventListener("change", onMq);
      window.removeEventListener("resize", onResize);
      stage?.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [applyCamera, ensureLoop, markInteracted, resetView, syncZoomPct, zoomAt]);

  // Roving tabindex fallback for composite toolbar when native focusgroup is unavailable
  useEffect(() => {
    const bar = toolbarRef.current;
    if (!bar || "focusGroup" in HTMLElement.prototype) return;

    const items = Array.from(bar.querySelectorAll<HTMLButtonElement>("button"));
    if (!items.length) return;
    items.forEach((b, i) => {
      b.tabIndex = i === 0 ? 0 : -1;
    });

    const onFocusIn = (e: FocusEvent) => {
      const target = e.target as HTMLButtonElement | null;
      if (!target || !items.includes(target)) return;
      items.forEach((b) => {
        b.tabIndex = b === target ? 0 : -1;
      });
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const idx = items.indexOf(document.activeElement as HTMLButtonElement);
      if (idx === -1) return;
      const rtl = getComputedStyle(bar).direction === "rtl";
      let nextIdx = -1;
      if (e.key === "ArrowRight") nextIdx = (idx + (rtl ? -1 : 1) + items.length) % items.length;
      else if (e.key === "ArrowLeft") nextIdx = (idx + (rtl ? 1 : -1) + items.length) % items.length;
      else if (e.key === "Home") nextIdx = 0;
      else if (e.key === "End") nextIdx = items.length - 1;
      if (nextIdx !== -1) {
        e.preventDefault();
        items[nextIdx].focus();
      }
    };

    bar.addEventListener("focusin", onFocusIn);
    bar.addEventListener("keydown", onKeyDown);
    return () => {
      bar.removeEventListener("focusin", onFocusIn);
      bar.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const onStagePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;

    if (clearSuppressTimerRef.current !== null) {
      window.clearTimeout(clearSuppressTimerRef.current);
      clearSuppressTimerRef.current = null;
    }
    suppressClickRef.current = false;

    const pointers = pointersRef.current;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.size === 1) {
      dragMetaRef.current = {
        didDrag: false,
        downX: e.clientX,
        downY: e.clientY,
        lastPinchDist: 0,
        lastMoveTime: performance.now(),
      };
      camRef.current.vx = 0;
      camRef.current.vy = 0;
      camRef.current.gliding = false;
    } else if (pointers.size === 2) {
      const [a, b] = Array.from(pointers.values());
      dragMetaRef.current.didDrag = true;
      dragMetaRef.current.lastPinchDist = Math.hypot(b.x - a.x, b.y - a.y);
      setIsDragging(true);
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture errors on unsupported devices.
      }
    }
  };

  const onStagePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const pointers = pointersRef.current;
    const prev = pointers.get(e.pointerId);
    if (!prev) return;

    const meta = dragMetaRef.current;
    const now = performance.now();

    if (pointers.size === 2) {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const [a, b] = Array.from(pointers.values());
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      if (meta.lastPinchDist > 10 && dist > 10) {
        const midX = (a.x + b.x) / 2;
        const midY = (a.y + b.y) / 2;
        zoomAt(camRef.current.zoom * (dist / meta.lastPinchDist), midX, midY);
      }
      meta.lastPinchDist = dist;
      return;
    }

    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (!meta.didDrag && Math.hypot(e.clientX - meta.downX, e.clientY - meta.downY) >= DRAG_THRESHOLD_PX) {
      meta.didDrag = true;
      setIsDragging(true);
      markInteracted();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture errors on unsupported devices.
      }
    }
    if (!meta.didDrag) return;

    const cam = camRef.current;
    cam.x = wrap(cam.x - dx / cam.zoom, TILE_W);
    cam.y = wrap(cam.y - dy / cam.zoom, TILE_H);
    const dt = Math.max(0.008, (now - meta.lastMoveTime) / 1000);
    meta.lastMoveTime = now;
    const instVx = -dx / cam.zoom / dt;
    const instVy = -dy / cam.zoom / dt;
    cam.vx = cam.vx * 0.45 + instVx * 0.55;
    cam.vy = cam.vy * 0.45 + instVy * 0.55;
    applyCamera();
  };

  const finishStagePointer = (e: ReactPointerEvent<HTMLDivElement>) => {
    const pointers = pointersRef.current;
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore capture errors.
    }

    if (pointers.size === 0) {
      const wasDrag = dragMetaRef.current.didDrag;
      setIsDragging(false);
      if (wasDrag) {
        suppressClickRef.current = true;
        clearSuppressTimerRef.current = window.setTimeout(() => {
          suppressClickRef.current = false;
          clearSuppressTimerRef.current = null;
        }, 0);
        // Coast smoothly after releasing drag
        if (!reduceMotionRef.current && Math.hypot(camRef.current.vx, camRef.current.vy) > 40) {
          ensureLoop();
        } else {
          camRef.current.vx = 0;
          camRef.current.vy = 0;
        }
      }
    }
  };

  const onStageClickCapture = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (!suppressClickRef.current) return;
    suppressClickRef.current = false;
    if (clearSuppressTimerRef.current !== null) {
      window.clearTimeout(clearSuppressTimerRef.current);
      clearSuppressTimerRef.current = null;
    }
    e.preventDefault();
    e.stopPropagation();
  };

  const moveMinimapTo = (clientX: number, clientY: number, immediate: boolean) => {
    const box = minimapRef.current?.getBoundingClientRect();
    if (!box) return;
    const tx = clamp((clientX - box.left) / box.width, 0, 1) * TILE_W;
    const ty = clamp((clientY - box.top) / box.height, 0, 1) * TILE_H;
    const cam = camRef.current;
    cam.vx = 0;
    cam.vy = 0;
    if (immediate) {
      cam.gliding = false;
      cam.x = tx;
      cam.y = ty;
      applyCamera();
    } else {
      cam.targetX = tx;
      cam.targetY = ty;
      cam.gliding = true;
      ensureLoop();
    }
    markInteracted();
  };

  const handleFilterClick = (cat: GalleryCategory) => {
    setFilter(cat);
    const count = cat === "All" ? cards.length : cards.filter((c) => c.category === cat).length;
    setStatusMsg(
      cat === "All"
        ? `Showing all ${count} projects`
        : `Showing ${count} ${cat.toLowerCase()} projects`
    );
    markInteracted();
  };

  const atMinZoom = zoomPct <= Math.round(MIN_ZOOM * 100);
  const atMaxZoom = zoomPct >= Math.round(MAX_ZOOM * 100);

  return (
    <main className="proto">
      <div className="gallery-root relative h-[100svh] w-full overflow-hidden">
        <h1 className="sr-only">Louis Zhang — Infinite Project Canvas</h1>

        {/* Blueprint grid background synced with camera */}
        <div
          ref={bgRef}
          aria-hidden="true"
          className="gallery-blueprint-bg pointer-events-none fixed inset-0"
        />

        {/* Interactive 2D infinite pannable stage */}
        <div
          id="infinite-gallery-stage"
          ref={stageRef}
          onPointerDown={onStagePointerDown}
          onPointerMove={onStagePointerMove}
          onPointerUp={finishStagePointer}
          onPointerCancel={finishStagePointer}
          onClickCapture={onStageClickCapture}
          className={`fixed inset-0 touch-none select-none overflow-hidden ${
            isDragging ? "cursor-grabbing" : "cursor-grab"
          }`}
        >
          <div
            ref={worldRef}
            style={{
              transform: `translate3d(${720 - INITIAL_CAM_X}px, ${450 - INITIAL_CAM_Y}px, 0) scale(1)`,
            }}
            className="absolute left-0 top-0 origin-top-left will-change-transform"
          >
            {TILE_OFFSETS.map((ty) =>
              TILE_OFFSETS.map((tx) => {
                const isCanonical = tx === 0 && ty === 0;
                return (
                  <div
                    key={`${tx}:${ty}`}
                    aria-hidden={isCanonical ? undefined : true}
                    style={{
                      position: "absolute",
                      left: tx * TILE_W,
                      top: ty * TILE_H,
                      width: TILE_W,
                      height: TILE_H,
                    }}
                  >
                    {cards.map((card) => {
                      const dimmed = filter !== "All" && card.category !== filter;
                      const highlighted = filter !== "All" && card.category === filter;
                      return (
                        <GalleryCard
                          key={`${tx}:${ty}:${card.id}`}
                          card={card}
                          dimmed={dimmed}
                          highlighted={highlighted}
                          isCanonical={isCanonical}
                          onFocusCard={handleFocusCard}
                        />
                      );
                    })}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Top HUD */}
        <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-2 p-3 sm:p-5">
          <div className="pointer-events-auto flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex min-h-11 items-center gap-2 rounded-[10px] border border-[var(--border-light)] bg-[rgba(var(--bg-rgb),0.9)] px-3.5 text-[13px] font-semibold text-[var(--text)] shadow-sm backdrop-blur-md transition-colors hover:border-[var(--border-light-hover)] hover:bg-[var(--surface)]"
            >
              <ArrowLeft aria-hidden="true" className="h-4 w-4" />
              <span>Louis Zhang</span>
            </Link>
            <span
              ref={coordsRef}
              aria-hidden="true"
              className="hidden min-h-11 items-center rounded-[10px] border border-[var(--border-light)] bg-[rgba(var(--bg-rgb),0.86)] px-3 font-mono text-[11px] tabular-nums tracking-wider text-[var(--text-secondary)] shadow-sm backdrop-blur-md sm:inline-flex"
            >
              X {String(INITIAL_CAM_X).padStart(4, "0")} · Y {String(INITIAL_CAM_Y).padStart(4, "0")}
            </span>
          </div>

          <div className="pointer-events-auto flex items-center gap-2">
            <span
              aria-hidden="true"
              className={`hidden min-h-11 items-center rounded-[10px] border border-[var(--border-light)] bg-[rgba(var(--bg-rgb),0.82)] px-3 font-mono text-[11px] text-[var(--text-secondary)] backdrop-blur-md transition-opacity duration-300 md:inline-flex ${
                hasInteracted ? "opacity-0" : "opacity-100"
              }`}
            >
              Drag or scroll to pan
            </span>
            <button
              type="button"
              onClick={openCommandPalette}
              aria-label="Open quick search (Command K)"
              className="hidden min-h-11 items-center gap-1.5 rounded-[10px] border border-[var(--border-light)] bg-[rgba(var(--bg-rgb),0.88)] px-3 text-[12px] font-medium text-[var(--text-secondary)] shadow-sm backdrop-blur-md transition-colors hover:border-[var(--border-light-hover)] hover:text-[var(--text)] sm:inline-flex"
            >
              <Search aria-hidden="true" className="h-3.5 w-3.5" />
              <kbd className="font-mono text-[10px]">⌘K</kbd>
            </button>
            <Link
              href="/game"
              className="nav-game hidden min-h-11 items-center gap-2 px-3.5 text-[13px] font-semibold transition-transform hover:-translate-y-px sm:inline-flex"
            >
              <CarFront aria-hidden="true" className="h-4 w-4" strokeWidth={2} />
              <span>Play 3D game</span>
            </Link>
          </div>
        </header>

        {/* Accessible composite toolbar */}
        <div
          ref={toolbarRef}
          role="toolbar"
          aria-label="Gallery controls"
          aria-controls="infinite-gallery-stage"
          {...({ focusgroup: "toolbar wrap" } as Record<string, string>)}
          className="gallery-toolbar fixed bottom-4 left-1/2 z-30 flex max-w-[calc(100vw-24px)] -translate-x-1/2 items-center gap-1 overflow-x-auto rounded-[12px] border border-[var(--border-light)] bg-[rgba(var(--bg-rgb),0.94)] p-1 shadow-[0_18px_40px_-20px_rgba(0,0,0,0.3)] backdrop-blur-md [scrollbar-width:none]"
        >
          <div role="group" aria-label="Filter projects" className="flex items-center gap-0.5">
            {GALLERY_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                aria-pressed={filter === cat}
                aria-label={cat}
                onClick={() => handleFilterClick(cat)}
                className="inline-flex shrink-0 items-center justify-center rounded-[8px] px-3 text-[12px] font-medium text-[var(--text-secondary)] transition-colors sm:px-3.5"
              >
                {cat}
              </button>
            ))}
          </div>

          <span role="separator" aria-orientation="vertical" className="mx-0.5" />

          <div role="group" aria-label="Zoom and view" className="flex items-center gap-0.5">
            <button
              type="button"
              aria-label="Zoom out"
              aria-disabled={atMinZoom}
              title="Zoom out (−)"
              onClick={() => {
                if (atMinZoom) return;
                const next = camRef.current.targetZoom - ZOOM_STEP;
                zoomAt(next);
                setStatusMsg(`Zoom ${Math.round(clamp(next, MIN_ZOOM, MAX_ZOOM) * 100)}%`);
              }}
              className="inline-flex items-center justify-center rounded-[8px] text-[var(--text)] transition-colors"
            >
              <Minus aria-hidden="true" className="h-4 w-4" />
            </button>
            <span
              aria-hidden="true"
              className="hidden w-11 text-center font-mono text-[11px] font-medium tabular-nums text-[var(--text-secondary)] sm:inline-block"
            >
              {zoomPct}%
            </span>
            <button
              type="button"
              aria-label="Zoom in"
              aria-disabled={atMaxZoom}
              title="Zoom in (+)"
              onClick={() => {
                if (atMaxZoom) return;
                const next = camRef.current.targetZoom + ZOOM_STEP;
                zoomAt(next);
                setStatusMsg(`Zoom ${Math.round(clamp(next, MIN_ZOOM, MAX_ZOOM) * 100)}%`);
              }}
              className="inline-flex items-center justify-center rounded-[8px] text-[var(--text)] transition-colors"
            >
              <Plus aria-hidden="true" className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Reset view"
              title="Reset view (0)"
              onClick={resetView}
              className="inline-flex items-center justify-center rounded-[8px] text-[var(--text)] transition-colors"
            >
              <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Outside live region for toolbar action announcements */}
        <p role="status" className="sr-only">
          {statusMsg}
        </p>

        {/* Bottom-right interactive minimap (md+) */}
        <div
          ref={minimapRef}
          aria-hidden="true"
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            minimapDraggingRef.current = true;
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // Ignore
            }
            moveMinimapTo(e.clientX, e.clientY, false);
          }}
          onPointerMove={(e) => {
            if (!minimapDraggingRef.current) return;
            moveMinimapTo(e.clientX, e.clientY, true);
          }}
          onPointerUp={(e) => {
            minimapDraggingRef.current = false;
            try {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                e.currentTarget.releasePointerCapture(e.pointerId);
              }
            } catch {
              // Ignore
            }
          }}
          onPointerCancel={() => {
            minimapDraggingRef.current = false;
          }}
          style={{ width: MINIMAP_W, height: MINIMAP_H }}
          className="fixed bottom-4 right-5 z-30 hidden cursor-crosshair overflow-hidden rounded-[12px] border border-[var(--border-light)] bg-[rgba(var(--bg-rgb),0.9)] shadow-[0_14px_30px_-16px_rgba(0,0,0,0.28)] backdrop-blur-md md:block"
        >
          {cards.map((c) => {
            const dim = filter !== "All" && c.category !== filter;
            return (
              <span
                key={c.id}
                style={{
                  left: c.x * MINIMAP_SCALE,
                  top: c.y * MINIMAP_SCALE,
                  width: CARD_W * MINIMAP_SCALE,
                  height: CARD_H * MINIMAP_SCALE,
                }}
                className={`pointer-events-none absolute rounded-[2px] transition-opacity duration-200 ${
                  dim
                    ? "bg-[var(--border-hover)] opacity-45"
                    : "bg-[var(--mat-graphite)] opacity-75"
                }`}
              />
            );
          })}
          <div
            ref={minimapRectRef}
            className="pointer-events-none absolute left-0 top-0 rounded-[3px] border-[1.5px] border-[var(--accent)] bg-[rgba(var(--accent-rgb),0.12)] will-change-transform"
          />
        </div>
      </div>
    </main>
  );
}
