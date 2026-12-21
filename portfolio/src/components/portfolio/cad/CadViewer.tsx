"use client";

import dynamic from "next/dynamic";
import { RotateCcw } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { CAD_SETS } from "./cadModels";

const CadScene = dynamic(() => import("./CadScene"), { ssr: false, loading: () => <Status text="Loading the 3D model" /> });

const WRAP = "mx-auto w-full max-w-[1352px] px-5 md:px-10 xl:px-16";
const CTRL =
  "inline-flex min-h-[44px] items-center justify-center gap-2 border px-4 text-[14px] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-on-light)]";

function Status({ text }: { text: string }) {
  return (
    <div className="absolute inset-0 grid place-items-center text-[14px] text-[var(--text-secondary)]" role="status">
      {text}
    </div>
  );
}

const hasWebGL = () => {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") ?? c.getContext("webgl"));
  } catch {
    return false;
  }
};

/** Orbit, zoom and explode a project's own CAD. The 3D chunk and the model load only when the frame nears the screen. */
export default function CadViewer({ id, title }: { id: string; title: string }) {
  const set = CAD_SETS[id];
  const frame = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [webgl, setWebgl] = useState(true);
  const [modelKey, setModelKey] = useState(set?.models[0].key ?? "");
  const [explode, setExplode] = useState(0);
  const [active, setActive] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const sliderId = useId();

  useEffect(() => {
    if (!set || !frame.current) return;
    setWebgl(hasWebGL());
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "400px 0px" });
    io.observe(frame.current);
    return () => io.disconnect();
  }, [set]);

  if (!set) return null;
  const model = set.models.find((m) => m.key === modelKey) ?? set.models[0];
  const label = (k: string | null) => model.groups.find((g) => g.key === k)?.label ?? null;
  const shown = label(hover) ?? label(active);

  const pickModel = (k: string) => {
    setModelKey(k);
    setActive(null);
    setHover(null);
    setExplode(0);
    setResetKey((n) => n + 1);
  };

  return (
    <section aria-labelledby="cad-heading" className={`${WRAP} mt-20 md:mt-28`}>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-[60ch]">
          <h2 id="cad-heading" className="text-balance text-[clamp(2rem,4vw,3.25rem)]">
            {set.title}
          </h2>
          <p className="mt-4 text-pretty text-[17px] leading-[1.6] text-[var(--text-secondary)]">{set.intro}</p>
        </div>
        {set.models.length > 1 && (
          <div role="group" aria-label="Model" className="flex">
            {set.models.map((m, i) => (
              <button
                key={m.key}
                type="button"
                aria-pressed={m.key === model.key}
                onClick={() => pickModel(m.key)}
                className={`${CTRL} min-w-[96px] ${i === 0 ? "rounded-l-[var(--radius-md)]" : "-ml-px rounded-r-[var(--radius-md)]"} ${
                  m.key === model.key
                    ? "relative z-10 border-[var(--text)] bg-[var(--text)] text-[var(--bg)]"
                    : "border-[var(--border-hover)] bg-[var(--bg)] text-[var(--text)] hover:bg-[var(--bg-light)]"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div
          ref={frame}
          className="relative aspect-square overflow-hidden rounded-[var(--radius-2xl)] border border-[var(--border-light)] bg-[var(--bg-light)] sm:aspect-[16/10]"
        >
          {!webgl ? (
            <img src={set.fallback} alt={`${title}, final render of the CAD model`} className="h-full w-full bg-white object-contain p-4" />
          ) : near ? (
            <div className="absolute inset-0" role="img" aria-label={`Interactive 3D model of the ${title} ${model.label.toLowerCase()}. Drag to orbit, scroll or pinch to zoom.`}>
              <CadScene model={model} explode={explode} active={active} resetKey={resetKey} onHover={setHover} onPick={setActive} />
            </div>
          ) : (
            <Status text="The 3D model loads as you scroll" />
          )}
          <p aria-live="polite" className="pointer-events-none absolute left-4 top-4 min-h-[1.5em] text-[13px] font-medium text-[var(--text)]">
            {shown ?? ""}
          </p>
          <button
            type="button"
            onClick={() => setResetKey((n) => n + 1)}
            className={`${CTRL} absolute bottom-3 right-3 rounded-[var(--radius-md)] border-[var(--border-hover)] bg-[var(--bg)] text-[var(--text)] hover:bg-[var(--bg-light)]`}
          >
            <RotateCcw aria-hidden className="h-4 w-4" />
            Reset view
          </button>
        </div>

        <div>
          <label htmlFor={sliderId} className="flex items-baseline justify-between text-[15px] font-medium text-[var(--text)]">
            Exploded view
            <span className="text-[13px] font-normal tabular-nums text-[var(--text-tertiary)]">{Math.round(explode * 100)}%</span>
          </label>
          <input
            id={sliderId}
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={explode}
            onChange={(e) => setExplode(Number(e.target.value))}
            className="mt-3 h-11 w-full cursor-pointer accent-[var(--accent-on-light)]"
          />

          <h3 className="mt-6 text-[15px] font-medium [font-stretch:100%] text-[var(--text-tertiary)]">Parts</h3>
          <ul className="mt-2 border-t border-[var(--border)]">
            {model.groups.map((g) => {
              const on = active === g.key;
              return (
                <li key={g.key} className="border-b border-[var(--border)]">
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => setActive(on ? null : g.key)}
                    onMouseEnter={() => setHover(g.key)}
                    onMouseLeave={() => setHover(null)}
                    className="flex min-h-[44px] w-full items-center gap-3 text-left text-[15px] text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-on-light)]"
                  >
                    <span aria-hidden className={`h-2.5 w-2.5 shrink-0 border ${on ? "border-[var(--accent)] bg-[var(--accent)]" : "border-[var(--text-tertiary)]"}`} />
                    <span className="flex-1">{g.label}</span>
                    {on && <span className="text-[13px] text-[var(--accent-on-light)]">Highlighted</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
