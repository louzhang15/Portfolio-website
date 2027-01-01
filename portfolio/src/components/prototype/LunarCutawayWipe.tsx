"use client";

import { ChevronsLeftRight } from "lucide-react";
import Image from "next/image";
import { useId, useState } from "react";

export default function LunarCutawayWipe() {
  const [split, setSplit] = useState(52);
  const sliderId = useId();

  return (
    <figure className="overflow-hidden rounded-xl border border-[var(--border-light)] bg-[var(--surface-light)]">
      <div className="cutaway-stage relative aspect-[4/3] w-full select-none overflow-hidden bg-[var(--surface-light)]">
        {/* Bottom layer: internal section cut exposing rails and wagon */}
        <Image
          src="/media/csa/lunar-wipe-section.webp"
          alt="CATIA V5 internal section cut of the Lunar Transport System telescoping tube, rails, and produce wagon"
          width={1200}
          height={900}
          sizes="(min-width: 1024px) 52vw, (min-width: 768px) 46vw, 100vw"
          className="pointer-events-none h-full w-full object-contain"
          draggable={false}
        />

        {/* Top layer: closed telescoping shell, clipped along the divider */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
        >
          <Image
            src="/media/csa/lunar-wipe-exterior.webp"
            alt=""
            width={1200}
            height={900}
            sizes="(min-width: 1024px) 52vw, (min-width: 768px) 46vw, 100vw"
            className="h-full w-full object-contain"
            draggable={false}
          />
        </div>

        {/* Corner drawing labels; fade out before the divider crosses them */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-3 rounded-[var(--radius-sm)] bg-[var(--mat-graphite)] px-2 py-1 text-sm font-medium text-[var(--mat-alu-hi)] transition-opacity duration-150"
          style={{ opacity: split < 24 ? 0 : 0.92 }}
        >
          Exterior shell
        </span>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-3 rounded-[var(--radius-sm)] bg-[var(--mat-graphite)] px-2 py-1 text-sm font-medium text-[var(--mat-alu-hi)] transition-opacity duration-150"
          style={{ opacity: split > 76 ? 0 : 0.92 }}
        >
          Internal cutaway
        </span>

        {/* Kapton-orange section plane & machined grab handle */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 z-[5] w-0.5 -translate-x-1/2 bg-[var(--accent)]"
          style={{ left: `${split}%` }}
        >
          <div className="absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-[var(--accent)] bg-[var(--mat-graphite)] text-[var(--mat-alu-hi)] shadow-md">
            <ChevronsLeftRight className="h-4 w-4" aria-hidden="true" />
          </div>
        </div>

        <label htmlFor={sliderId} className="sr-only">
          Compare Lunar Transport System exterior shell and internal cutaway
        </label>
        <input
          id={sliderId}
          type="range"
          min={0}
          max={100}
          step={1}
          value={split}
          aria-valuetext={`${split}% exterior shell, ${100 - split}% internal cutaway`}
          onChange={(e) => setSplit(Number(e.currentTarget.value))}
          className="cutaway-range absolute inset-0 z-10 h-full w-full"
        />
      </div>
      <figcaption className="border-t border-[var(--border-light)] p-4 text-sm text-[var(--text-secondary)]">
        Drag the divider to cut open the CATIA V5 telescoping tube and see the rails and produce wagon inside.
      </figcaption>
    </figure>
  );
}
