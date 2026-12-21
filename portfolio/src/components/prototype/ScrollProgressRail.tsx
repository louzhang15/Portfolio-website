"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";

type RailChapter = { id: string; label: string };

type LayoutCache = {
  tops: number[];
  anchors: number[];
  maxScroll: number;
  scrollHeight: number;
  hTrackWidth: number;
};

type DragState = {
  pointerId: number;
  downY: number;
  didDrag: boolean;
  clickedIndex: number | null;
};

const TRACK_PX = 184;
const TRACK_PAD_PX = 12;
const HEADER_OFFSET_PX = 48;
const DRAG_THRESHOLD_PX = 3;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

const shortLabel = (label: string) =>
  label === "Lunar Transport" ? "Lunar" : label;

export default function ScrollProgressRail({
  chapters,
}: {
  chapters: ReadonlyArray<RailChapter>;
}) {
  const vTrackRef = useRef<HTMLDivElement>(null);
  const vFillRef = useRef<HTMLSpanElement>(null);
  const vCursorRef = useRef<HTMLSpanElement>(null);
  const hTrackRef = useRef<HTMLDivElement>(null);
  const hFillRef = useRef<HTMLSpanElement>(null);
  const hCursorRef = useRef<HTMLSpanElement>(null);

  const layoutRef = useRef<LayoutCache>({
    tops: [],
    anchors: [],
    maxScroll: 0,
    scrollHeight: 0,
    hTrackWidth: 0,
  });
  const animRef = useRef({ target: 0, current: 0, raf: 0, lastTime: 0 });
  const dragRef = useRef<DragState | null>(null);
  const draggingRef = useRef(false);
  const suppressClickRef = useRef(false);
  const clearSuppressTimerRef = useRef<number | null>(null);
  const reduceMotionRef = useRef(false);

  const [active, setActive] = useState(0);
  const [dragging, setDragging] = useState(false);

  const applyVisual = useCallback((v: number) => {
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
      hCursorRef.current.style.transform = `translate3d(${v * layoutRef.current.hTrackWidth}px, -50%, 0)`;
    }
  }, []);

  const syncLayout = useCallback(() => {
    const sy = window.scrollY;
    const scrollHeight = document.documentElement.scrollHeight;
    const maxScroll = Math.max(0, scrollHeight - window.innerHeight);
    const tops = chapters.map((c) => {
      const el = document.getElementById(c.id);
      return el ? el.getBoundingClientRect().top + sy : 0;
    });

    const anchors: number[] = [];
    for (let i = 0; i < tops.length; i++) {
      let a = 0;
      if (i === 0) {
        a = 0;
      } else if (i === tops.length - 1) {
        a = maxScroll;
      } else {
        a = Math.min(maxScroll, Math.max(0, tops[i] - HEADER_OFFSET_PX));
      }
      if (i > 0 && a < anchors[i - 1]) {
        a = anchors[i - 1];
      }
      anchors.push(a);
    }

    layoutRef.current = {
      tops,
      anchors,
      maxScroll,
      scrollHeight,
      hTrackWidth: hTrackRef.current?.clientWidth ?? 0,
    };
  }, [chapters]);

  const scrollYToRatio = useCallback((sy: number) => {
    const { anchors } = layoutRef.current;
    const n = anchors.length;
    if (n <= 1) return 1;
    if (sy <= anchors[0]) return 0;
    if (sy >= anchors[n - 1]) return 1;

    let i = 0;
    for (let k = 0; k < n - 1; k++) {
      if (sy >= anchors[k]) i = k;
    }
    const span = Math.max(1, anchors[i + 1] - anchors[i]);
    return (i + clamp01((sy - anchors[i]) / span)) / (n - 1);
  }, []);

  const ratioToScrollY = useCallback((r: number) => {
    const { anchors, maxScroll } = layoutRef.current;
    const n = anchors.length;
    const clamped = clamp01(r);
    if (n <= 1 || clamped >= 1) return maxScroll;
    if (clamped <= 0) return anchors[0];

    const scaled = clamped * (n - 1);
    const i = Math.min(n - 2, Math.floor(scaled));
    const frac = scaled - i;
    return anchors[i] + frac * (anchors[i + 1] - anchors[i]);
  }, []);

  const activeForScrollY = useCallback((sy: number) => {
    const { tops, scrollHeight } = layoutRef.current;
    if (!tops.length) return 0;
    if (sy + window.innerHeight >= scrollHeight - 24) {
      return tops.length - 1;
    }
    const probe = window.innerHeight * 0.5;
    let nextActive = 0;
    for (let i = 0; i < tops.length; i++) {
      if (tops[i] - sy <= probe) nextActive = i;
    }
    return nextActive;
  }, []);

  const clientYToRatio = useCallback((clientY: number) => {
    const track = vTrackRef.current;
    if (!track) return 0;
    const rect = track.getBoundingClientRect();
    return clamp01((clientY - (rect.top + TRACK_PAD_PX)) / TRACK_PX);
  }, []);

  useEffect(() => {
    if (!chapters.length) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    reduceMotionRef.current = reduceMotion.matches;
    const onMotionChange = (e: MediaQueryListEvent) => {
      reduceMotionRef.current = e.matches;
    };
    reduceMotion.addEventListener("change", onMotionChange);

    const anim = animRef.current;

    const step = (now: number) => {
      const dt = anim.lastTime
        ? Math.min(0.05, Math.max(0.001, (now - anim.lastTime) / 1000))
        : 0.016;
      anim.lastTime = now;
      const alpha = 1 - Math.exp(-dt * 12);
      anim.current += (anim.target - anim.current) * alpha;

      if (Math.abs(anim.target - anim.current) < 0.0004) {
        anim.current = anim.target;
        applyVisual(anim.current);
        anim.raf = 0;
        anim.lastTime = 0;
        return;
      }

      applyVisual(anim.current);
      anim.raf = requestAnimationFrame(step);
    };

    const measure = (immediate = false) => {
      if (draggingRef.current) return;
      if (
        document.documentElement.scrollHeight !== layoutRef.current.scrollHeight ||
        layoutRef.current.anchors.length !== chapters.length
      ) {
        syncLayout();
      }

      const sy = window.scrollY;
      const nextActive = activeForScrollY(sy);
      const nextTarget = scrollYToRatio(sy);

      anim.target = nextTarget;
      setActive((prev) => (prev === nextActive ? prev : nextActive));

      if (immediate || reduceMotionRef.current) {
        if (anim.raf) {
          cancelAnimationFrame(anim.raf);
          anim.raf = 0;
          anim.lastTime = 0;
        }
        anim.current = anim.target;
        applyVisual(anim.current);
        return;
      }

      if (!anim.raf) {
        anim.lastTime = 0;
        anim.raf = requestAnimationFrame(step);
      }
    };

    const onScroll = () => measure(false);
    const onResize = () => {
      if (draggingRef.current) return;
      syncLayout();
      measure(true);
    };
    const onLoad = () => {
      if (draggingRef.current) return;
      syncLayout();
      measure(false);
    };

    syncLayout();
    measure(true);

    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            if (draggingRef.current) return;
            syncLayout();
            measure(false);
          })
        : null;
    ro?.observe(document.body);

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    window.addEventListener("load", onLoad);

    return () => {
      if (anim.raf) {
        cancelAnimationFrame(anim.raf);
        anim.raf = 0;
        anim.lastTime = 0;
      }
      if (clearSuppressTimerRef.current !== null) {
        window.clearTimeout(clearSuppressTimerRef.current);
        clearSuppressTimerRef.current = null;
      }
      document.body.style.userSelect = "";
      draggingRef.current = false;
      ro?.disconnect();
      reduceMotion.removeEventListener("change", onMotionChange);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("load", onLoad);
    };
  }, [activeForScrollY, applyVisual, chapters, scrollYToRatio, syncLayout]);

  const scrubToRatio = useCallback(
    (r: number) => {
      const clamped = clamp01(r);
      const destY = ratioToScrollY(clamped);
      const anim = animRef.current;
      if (anim.raf) {
        cancelAnimationFrame(anim.raf);
        anim.raf = 0;
        anim.lastTime = 0;
      }
      anim.target = clamped;
      anim.current = clamped;
      applyVisual(clamped);

      const nextActive = activeForScrollY(destY);
      setActive((prev) => (prev === nextActive ? prev : nextActive));
      window.scrollTo({ top: destY, behavior: "instant" });
    },
    [activeForScrollY, applyVisual, ratioToScrollY]
  );

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !e.isPrimary) return;
    e.preventDefault();

    if (clearSuppressTimerRef.current !== null) {
      window.clearTimeout(clearSuppressTimerRef.current);
      clearSuppressTimerRef.current = null;
    }
    suppressClickRef.current = false;

    if (
      document.documentElement.scrollHeight !== layoutRef.current.scrollHeight ||
      layoutRef.current.anchors.length !== chapters.length
    ) {
      syncLayout();
    }

    const anchorEl = (e.target as Element | null)?.closest("a[data-chapter-index]");
    const rawIdx = anchorEl?.getAttribute("data-chapter-index");
    const clickedIndex = rawIdx !== null && rawIdx !== undefined ? Number(rawIdx) : null;

    dragRef.current = {
      pointerId: e.pointerId,
      downY: e.clientY,
      didDrag: false,
      clickedIndex:
        clickedIndex !== null && Number.isInteger(clickedIndex) ? clickedIndex : null,
    };

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore environments where pointer capture is unsupported.
    }

    draggingRef.current = true;
    setDragging(true);
    document.body.style.userSelect = "none";
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    if (!drag.didDrag && Math.abs(e.clientY - drag.downY) >= DRAG_THRESHOLD_PX) {
      drag.didDrag = true;
    }
    if (!drag.didDrag) return;

    scrubToRatio(clientYToRatio(e.clientY));
  };

  const finishPointer = (e: ReactPointerEvent<HTMLDivElement>, cancelled: boolean) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    dragRef.current = null;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore capture release errors on detached pointers.
    }

    document.body.style.userSelect = "";
    draggingRef.current = false;
    setDragging(false);

    if (!cancelled) {
      suppressClickRef.current = true;
      clearSuppressTimerRef.current = window.setTimeout(() => {
        suppressClickRef.current = false;
        clearSuppressTimerRef.current = null;
      }, 0);

      if (!drag.didDrag) {
        const destY =
          drag.clickedIndex !== null &&
          drag.clickedIndex >= 0 &&
          drag.clickedIndex < layoutRef.current.anchors.length
            ? layoutRef.current.anchors[drag.clickedIndex]
            : ratioToScrollY(clientYToRatio(e.clientY));
        window.scrollTo({
          top: destY,
          behavior: reduceMotionRef.current ? "instant" : "smooth",
        });
      }
    }
  };

  const onClickCapture = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (!suppressClickRef.current) return;
    suppressClickRef.current = false;
    if (clearSuppressTimerRef.current !== null) {
      window.clearTimeout(clearSuppressTimerRef.current);
      clearSuppressTimerRef.current = null;
    }
    e.preventDefault();
    e.stopPropagation();
  };

  const currentLabel = chapters[active]?.label ?? "";

  return (
    <>
      <nav
        aria-label="Page scroll progress"
        className="fixed left-3 top-1/2 z-30 hidden w-7 -translate-y-1/2 flex-col items-center xl:flex"
      >
        <div
          ref={vTrackRef}
          title="Drag to scroll"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={(e) => finishPointer(e, false)}
          onPointerCancel={(e) => finishPointer(e, true)}
          onClickCapture={onClickCapture}
          className="relative flex h-[216px] w-7 cursor-grab touch-none select-none flex-col items-center justify-between active:cursor-grabbing"
        >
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
            className="pointer-events-none absolute left-1/2 top-3 z-20 -mt-px will-change-transform"
            style={{ transform: "translate3d(-50%, 0px, 0)" }}
          >
            <span
              className={
                dragging
                  ? "block h-[3px] w-4 rounded-full bg-[var(--accent)] shadow-[0_0_10px_rgba(var(--accent-rgb),0.45)] transition-[width,height,box-shadow] duration-150"
                  : "block h-[2px] w-3.5 rounded-full bg-[var(--accent)] transition-[width,height,box-shadow] duration-150"
              }
            />
            {dragging && (
              <span className="absolute left-full top-1/2 ml-2 -translate-y-1/2 whitespace-nowrap rounded-[var(--radius-md)] bg-[var(--mat-graphite)] px-2.5 py-1 text-[11px] font-medium tracking-wide text-[var(--mat-alu-hi)] shadow-sm">
                {currentLabel}
              </span>
            )}
          </span>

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
                data-chapter-index={i}
                draggable={false}
                aria-label={`Jump to ${c.label} (${i + 1} of ${chapters.length})`}
                aria-current={isActive ? "location" : undefined}
                className="group relative z-10 flex h-6 min-h-6 w-7 shrink-0 items-center justify-center rounded-full"
              >
                <span aria-hidden="true" className={tickClass} />
                <span
                  aria-hidden="true"
                  className={
                    dragging
                      ? "hidden"
                      : "pointer-events-none absolute left-full ml-2 -translate-x-1 whitespace-nowrap rounded-[var(--radius-md)] bg-[var(--mat-graphite)] px-2.5 py-1 text-[11px] font-medium tracking-wide text-[var(--mat-alu-hi)] opacity-0 shadow-sm transition-[opacity,transform] duration-150 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
                  }
                >
                  {c.label}
                </span>
              </a>
            );
          })}
        </div>

        <span
          key={active}
          className="scroll-rail-label absolute left-1/2 top-full mt-4 -translate-x-1/2 select-none whitespace-nowrap font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--text-secondary)]"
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
