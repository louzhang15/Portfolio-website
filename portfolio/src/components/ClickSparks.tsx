"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

type Spark = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  len: number;
  width: number;
  color: string;
};

type Ring = {
  x: number;
  y: number;
  age: number;
  life: number;
  startR: number;
  endR: number;
  color: string;
};

const INTERACTIVE_SELECTOR = 'a, button, [role="button"], input, summary, label';

export default function ClickSparks() {
  const pathname = usePathname();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (pathname === "/game") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) return;

    const styles = getComputedStyle(document.documentElement);
    const accent = styles.getPropertyValue("--spark-accent").trim() || "currentColor";
    const hi = styles.getPropertyValue("--spark-hi").trim() || accent;
    const ink = styles.getPropertyValue("--spark-ink").trim() || accent;

    let dpr = Math.min(2, window.devicePixelRatio || 1);
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const sparks: Spark[] = [];
    const rings: Ring[] = [];
    let raf = 0;
    let lastTime = 0;

    const tick = (now: number) => {
      const dt = lastTime ? Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000)) : 0.016;
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      for (let i = rings.length - 1; i >= 0; i--) {
        const ring = rings[i];
        ring.age += dt;
        const p = ring.age / ring.life;
        if (p >= 1) {
          rings.splice(i, 1);
          continue;
        }
        const ease = 1 - Math.pow(1 - p, 3);
        const r = ring.startR + (ring.endR - ring.startR) * ease;
        ctx.save();
        ctx.globalAlpha = (1 - p) * 0.55;
        ctx.strokeStyle = ring.color;
        ctx.lineWidth = 1.4 * (1 - p * 0.5);
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      const drag = Math.exp(-dt * 8.5);
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.age += dt;
        const p = s.age / s.life;
        if (p >= 1) {
          sparks.splice(i, 1);
          continue;
        }
        s.vx *= drag;
        s.vy = s.vy * drag + 38 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;

        const speed = Math.hypot(s.vx, s.vy);
        if (speed > 1) {
          const ux = s.vx / speed;
          const uy = s.vy / speed;
          const tail = s.len * (1 - p * 0.65);
          ctx.save();
          ctx.globalAlpha = (1 - p) * (1 - p * 0.35);
          ctx.strokeStyle = s.color;
          ctx.lineWidth = s.width * (1 - p * 0.45);
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(s.x - ux * tail, s.y - uy * tail);
          ctx.lineTo(s.x, s.y);
          ctx.stroke();
          ctx.restore();
        }
      }

      if (sparks.length > 0 || rings.length > 0) {
        raf = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, width, height);
        raf = 0;
        lastTime = 0;
      }
    };

    const spawn = (x: number, y: number, isInteractive: boolean) => {
      const count = isInteractive ? 9 : 6;
      const baseAngle = Math.random() * Math.PI * 2;
      for (let i = 0; i < count; i++) {
        const angle = baseAngle + (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
        const speed = isInteractive ? 110 + Math.random() * 75 : 75 + Math.random() * 48;
        const color =
          i % 3 === 0 ? accent : i % 3 === 1 ? hi : isInteractive ? ink : accent;
        sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          age: 0,
          life: isInteractive ? 0.28 + Math.random() * 0.08 : 0.22 + Math.random() * 0.06,
          len: isInteractive ? 9 + Math.random() * 5 : 6 + Math.random() * 3,
          width: isInteractive ? 1.8 : 1.3,
          color,
        });
      }

      if (isInteractive) {
        rings.push({
          x,
          y,
          age: 0,
          life: 0.24,
          startR: 4,
          endR: 22,
          color: accent,
        });
      }

      if (!raf) {
        lastTime = 0;
        raf = requestAnimationFrame(tick);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return;
      if (mq.matches) return;
      const target = e.target as Element | null;
      const isInteractive = Boolean(target?.closest(INTERACTIVE_SELECTOR));
      spawn(e.clientX, e.clientY, isInteractive);
    };

    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("resize", resize);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      ctx.clearRect(0, 0, width, height);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("resize", resize);
    };
  }, [pathname]);

  if (pathname === "/game") return null;

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-50" />;
}
