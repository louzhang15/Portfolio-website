"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";
import { useReducedMotionSafe } from "./stage";

type Props = {
  children: ReactNode;
  className?: string;
  strength?: number;
};

/**
 * Subtle cursor-following offset for signature CTAs that springs back with CSS `linear()` easing on leave.
 * Active only for mouse pointers when reduced motion is off.
 */
export default function MagneticPull({ children, className = "", strength = 5 }: Props) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotionSafe();

  const onMove = (e: PointerEvent<HTMLSpanElement>) => {
    if (reduced || e.pointerType !== "mouse") return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const dx = Math.min(1, Math.max(-1, (e.clientX - (r.left + r.width / 2)) / (r.width / 2)));
    const dy = Math.min(1, Math.max(-1, (e.clientY - (r.top + r.height / 2)) / (r.height / 2)));
    el.dataset.pulling = "true";
    el.style.setProperty("--mx", `${(dx * strength).toFixed(2)}px`);
    el.style.setProperty("--my", `${(dy * strength).toFixed(2)}px`);
  };

  const reset = () => {
    const el = ref.current;
    if (!el) return;
    delete el.dataset.pulling;
    el.style.setProperty("--mx", "0px");
    el.style.setProperty("--my", "0px");
  };

  return (
    <span
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={reset}
      onPointerCancel={reset}
      className={`magnetic-pull ${className}`}
    >
      {children}
    </span>
  );
}
