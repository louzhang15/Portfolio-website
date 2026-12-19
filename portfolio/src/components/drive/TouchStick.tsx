"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { input } from "./driveStore";

/** Knob travel, px. Short, so a small thumb movement already means full speed. */
const RADIUS = 48;
/** Fixed stick: centre offset from the bottom-left corner, px (safe-area insets added on top). */
const EDGE = 28 + RADIUS;
/** Touches starting within this distance of the fixed centre grab the stick (generous, thumbs miss). */
const GRAB = RADIUS * 2.2;

/**
 * Phones get a fixed thumb stick in the bottom-left corner, always visible, the way mobile games do it: the thumb
 * always comes back to the same place. A mouse keeps drag-anywhere, where the stick appears under the pointer.
 * Writes straight to the input store and moves the knob through refs, so a drag never re-renders React.
 */
export default function TouchStick() {
  const base = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLDivElement>(null);
  const origin = useRef<{ id: number; x: number; y: number } | null>(null);
  // coarse pointers (phones, tablets) get the fixed stick; read once on mount
  // (mounted only after the game is ready, never server-rendered, so reading the media query here is safe)
  const [fixed] = useState(() => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches);

  /** The fixed stick's centre in viewport px, from its rendered position (respects safe-area insets). */
  const centre = () => {
    const r = base.current?.getBoundingClientRect();
    return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null;
  };

  const show = (x: number, y: number) => {
    const b = base.current;
    if (!b || fixed) return;
    b.style.opacity = "1";
    b.style.transform = `translate(${x - RADIUS}px, ${y - RADIUS}px)`;
  };
  const moveKnob = (dx: number, dy: number) => {
    if (knob.current) knob.current.style.transform = `translate(${dx}px, ${dy}px)`;
  };
  const setActive = (on: boolean) => {
    if (base.current && fixed) base.current.dataset.active = on ? "true" : "false";
  };
  const end = useCallback(() => {
    origin.current = null;
    input.stickActive = false;
    input.stickX = 0;
    input.stickY = 0;
    if (base.current) {
      if (!base.current.dataset.fixed) base.current.style.opacity = "0";
      base.current.dataset.active = "false";
    }
    if (knob.current) knob.current.style.transform = "";
  }, []);

  useEffect(() => {
    window.addEventListener("blur", end);
    return () => {
      window.removeEventListener("blur", end);
      end();
    };
  }, [end]);

  const endPointer = (e: PointerEvent<HTMLDivElement>) => {
    if (origin.current?.id === e.pointerId) end();
  };

  const steerTo = (x: number, y: number, o: { x: number; y: number }) => {
    let dx = x - o.x;
    let dy = y - o.y;
    const len = Math.hypot(dx, dy);
    // past the rim the knob stays on the rim and keeps pointing the way the thumb is
    if (len > RADIUS) {
      dx = (dx / len) * RADIUS;
      dy = (dy / len) * RADIUS;
    }
    input.stickX = dx / RADIUS;
    input.stickY = -dy / RADIUS;
    moveKnob(dx, dy);
  };

  return (
    <>
      <div
        className="absolute inset-0 z-10 touch-none select-none"
        onPointerDown={(e) => {
          if (origin.current || e.button > 0) return;
          let o = { x: e.clientX, y: e.clientY };
          if (fixed) {
            const c = centre();
            // Near the stick, steer immediately. Elsewhere, drag relative to the first touch.
            if (c && Math.hypot(e.clientX - c.x, e.clientY - c.y) <= GRAB) o = c;
          }
          e.currentTarget.setPointerCapture(e.pointerId);
          origin.current = { id: e.pointerId, ...o };
          input.stickActive = true;
          input.stickX = 0;
          input.stickY = 0;
          setActive(true);
          show(o.x, o.y);
          // a touch that lands off-centre already steers
          if (fixed) steerTo(e.clientX, e.clientY, o);
        }}
        onPointerMove={(e) => {
          const o = origin.current;
          if (!o || o.id !== e.pointerId) return;
          if (!fixed && Math.hypot(e.clientX - o.x, e.clientY - o.y) > RADIUS) {
            // mouse: drag the base along so the stick never "runs out"
            const dx = e.clientX - o.x;
            const dy = e.clientY - o.y;
            const len = Math.hypot(dx, dy);
            o.x += (dx / len) * (len - RADIUS);
            o.y += (dy / len) * (len - RADIUS);
            show(o.x, o.y);
          }
          steerTo(e.clientX, e.clientY, o);
        }}
        onPointerUp={endPointer}
        onPointerCancel={endPointer}
        onLostPointerCapture={endPointer}
      >
        <div
          ref={base}
          aria-hidden
          data-fixed={fixed || undefined}
          className={
            fixed
              ? "touch-stick-fixed pointer-events-none absolute grid place-items-center rounded-full border border-[#1d2321]/25 bg-white/55 shadow-[0_6px_20px_-8px_rgba(29,35,33,0.35)] transition-[background-color,transform] duration-150 data-[active=true]:scale-105 data-[active=true]:bg-white/75"
              : "pointer-events-none absolute left-0 top-0 grid place-items-center rounded-full border border-[#1d2321]/25 bg-white/35 opacity-0 transition-opacity duration-150"
          }
          style={
            fixed
              ? {
                  width: RADIUS * 2,
                  height: RADIUS * 2,
                  left: `calc(env(safe-area-inset-left) + ${EDGE - RADIUS}px)`,
                  bottom: `calc(env(safe-area-inset-bottom) + ${EDGE - RADIUS}px)`,
                }
              : { width: RADIUS * 2, height: RADIUS * 2 }
          }
        >
          <div ref={knob} className="h-12 w-12 rounded-full border border-[#1d2321]/30 bg-[#fbfaf6] shadow-sm" />
        </div>
      </div>

      {/* Mobile multi-touch Boost / Drift / Horn action buttons */}
      {fixed && (
        <div
          className="pointer-events-auto absolute z-20 flex flex-col items-end gap-2 touch-none select-none"
          style={{
            right: "calc(env(safe-area-inset-right) + 1rem)",
            bottom: "calc(env(safe-area-inset-bottom) + 1.4rem)",
          }}
        >
          <button
            type="button"
            aria-label="Honk horn"
            onPointerDown={(e) => {
              e.stopPropagation();
              input.horn = true;
            }}
            className="grid h-12 w-12 place-items-center rounded-full border border-[#1d2321]/20 bg-[#fbfaf6]/88 font-label text-[11px] font-bold text-[#1d2321] shadow-sm backdrop-blur-md active:scale-95 active:bg-[#e7ecdf]"
          >
            Horn
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Hold to drift"
              onPointerDown={(e) => {
                e.stopPropagation();
                e.currentTarget.setPointerCapture(e.pointerId);
                input.handbrake = true;
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                input.handbrake = false;
              }}
              onPointerCancel={() => {
                input.handbrake = false;
              }}
              onLostPointerCapture={() => {
                input.handbrake = false;
              }}
              className="grid h-14 w-14 place-items-center rounded-full border border-[#1d2321]/20 bg-[#fbfaf6]/90 font-label text-[12px] font-bold text-[#1d2321] shadow-sm backdrop-blur-md active:scale-95 active:bg-[#e7ecdf]"
            >
              Drift
            </button>
            <button
              type="button"
              aria-label="Hold to boost"
              onPointerDown={(e) => {
                e.stopPropagation();
                e.currentTarget.setPointerCapture(e.pointerId);
                input.boost = true;
              }}
              onPointerUp={(e) => {
                e.stopPropagation();
                input.boost = false;
              }}
              onPointerCancel={() => {
                input.boost = false;
              }}
              onLostPointerCapture={() => {
                input.boost = false;
              }}
              className="grid h-16 w-16 place-items-center rounded-full border border-[#e4572e]/40 bg-[#e4572e] font-label text-[12px] font-bold text-[#fbfaf6] shadow-md active:scale-95 active:bg-[#c94722]"
            >
              Boost
            </button>
          </div>
        </div>
      )}
    </>
  );
}
