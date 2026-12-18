"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";
import { useReducedMotionSafe } from "./stage";

type Props = {
  children: ReactNode;
  className?: string;
  maxDeg?: number;
  sheen?: boolean;
};

/**
 * Interactive 3D perspective card with subtle cursor specular sheen and physics spring-back.
 * Writes CSS custom properties directly to the DOM node (zero React re-renders during hover).
 */
export default function TiltCard({ children, className = "", maxDeg = 3.5, sheen = true }: Props) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotionSafe();

  const onMove = (e: PointerEvent<HTMLSpanElement>) => {
    if (reduced || e.pointerType !== "mouse") return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const px = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    const py = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    const rx = ((0.5 - py) * 2 * maxDeg).toFixed(2);
    const ry = ((px - 0.5) * 2 * maxDeg).toFixed(2);
    el.dataset.tilting = "true";
    el.style.setProperty("--rx", `${rx}deg`);
    el.style.setProperty("--ry", `${ry}deg`);
    if (sheen) {
      el.style.setProperty("--sx", `${(px * 100).toFixed(1)}%`);
      el.style.setProperty("--sy", `${(py * 100).toFixed(1)}%`);
      el.style.setProperty("--so", "1");
    }
  };

  const reset = () => {
    const el = ref.current;
    if (!el) return;
    delete el.dataset.tilting;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
    if (sheen) el.style.setProperty("--so", "0");
  };

  return (
    <span
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={reset}
      onPointerCancel={reset}
      className={`tilt-card block ${className}`}
    >
      {children}
      {sheen && <span aria-hidden="true" className="tilt-sheen absolute inset-0 z-10" />}
    </span>
  );
}
