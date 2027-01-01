"use client";

import dynamic from "next/dynamic";
import { RotateCcw } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { CAD_SETS } from "./cadModels";
import { loadModel } from "./loadModel";

const sceneCode = () => import("./CadScene");
const CadScene = dynamic(sceneCode, { ssr: false });

const WRAP = "mx-auto w-full max-w-[1480px] px-6 md:px-10 xl:px-16";
const CTRL =
  "inline-flex min-h-[44px] items-center justify-center gap-2 border px-4 text-sm transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-on-light)]";

/** Covers the frame until the model is drawn. */
function Cover({ still, children }: { still?: string; children: React.ReactNode }) {
  return (
    <div className="absolute inset-0 grid place-items-center bg-[var(--bg-light)]">
      {still && <img src={still} alt="" className="absolute inset-0 h-full w-full object-contain p-4 opacity-25 mix-blend-multiply" />}
      <div className="relative w-[min(320px,80%)] rounded-[var(--radius-md)] bg-[var(--bg)] p-4 text-base text-[var(--text)] shadow-[0_8px_24px_-12px_rgba(0,0,0,0.35)]">{children}</div>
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
  const [share, setShare] = useState(0);
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [drawn, setDrawn] = useState<string | null>(null);
  const sliderId = useId();

  useEffect(() => {
    if (!set || !frame.current) return;
    setWebgl(hasWebGL());
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "1000px 0px" });
    io.observe(frame.current);
    return () => io.disconnect();
  }, [set]);

  const model = set?.models.find((m) => m.key === modelKey) ?? set?.models[0];
  useEffect(() => {
    if (!near || !webgl || !model) return;
    let stale = false;
    // the viewer's code and the model together: neither is any use without the other
    Promise.all([loadModel(model.src, model.bytes, (s) => !stale && setShare(s)), sceneCode()]).then(
      ([u]) => !stale && setUrl(u),
      () => !stale && setFailed(true),
    );
    return () => {
      stale = true;
    };
  }, [near, webgl, model, attempt]);
  const onReady = useCallback(() => setDrawn(modelKey), [modelKey]);

  if (!set || !model) return null;
  const restart = () => {
    setShare(0);
    setUrl(null);
    setFailed(false);
    setDrawn(null);
  };
  const label = (k: string | null) => model.groups.find((g) => g.key === k)?.label ?? null;
  const shown = label(hover) ?? label(active);

  const pickModel = (k: string) => {
    if (k === model.key) return;
    restart();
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
          <h2 id="cad-heading" className="text-balance text-title">
            {set.title}
          </h2>
          <p className="mt-4 text-pretty text-base leading-[1.6] text-[var(--text-secondary)]">{set.intro}</p>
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
            <div className="flex h-full flex-col gap-4 bg-white p-4">
              <img src={set.fallback} alt={`${title}, final render of the CAD model`} className="min-h-0 w-full flex-1 object-contain" />
              <p className="text-base text-[var(--text-secondary)]">
                3D graphics are off in this browser, so this is a picture. Turn on hardware acceleration in the browser settings to rotate the model.
              </p>
            </div>
          ) : url && !failed ? (
            <div className="absolute inset-0" role="img" aria-label={`Interactive 3D model of the ${title} ${model.label.toLowerCase()}. Drag to orbit, scroll or pinch to zoom.`}>
              <CadScene key={model.key} model={model} url={url} onReady={onReady} explode={explode} active={active} resetKey={resetKey} onHover={setHover} onPick={setActive} />
            </div>
          ) : null}
          {webgl && failed && (
            <Cover still={model === set.models[0] ? set.fallback : undefined}>
              <p role="alert">The 3D model did not download. Check your connection, then try again.</p>
              <button
                type="button"
                onClick={() => {
                  restart();
                  setAttempt((n) => n + 1);
                }}
                className={`${CTRL} mt-4 rounded-[var(--radius-md)] border-[var(--text)] bg-[var(--text)] text-[var(--bg)]`}
              >
                Try again
              </button>
            </Cover>
          )}
          {webgl && !failed && drawn !== model.key && (
            <Cover still={model === set.models[0] ? set.fallback : undefined}>
              <p id={`${sliderId}-load`} className="flex justify-between gap-4">
                {share < 1 ? "Loading the 3D model" : "Drawing the 3D model"}
                <span className="tabular-nums">{Math.round(share * 100)}%</span>
              </p>
              <div
                role="progressbar"
                aria-labelledby={`${sliderId}-load`}
                aria-valuenow={Math.round(share * 100)}
                className="mt-3 h-1 overflow-hidden rounded-[2px] bg-[var(--border)]"
              >
                <div className="h-full origin-left bg-[var(--accent)] transition-transform duration-150" style={{ transform: `scaleX(${share})` }} />
              </div>
            </Cover>
          )}
          <p aria-live="polite" className="pointer-events-none absolute left-4 top-4 min-h-[1.5em] text-sm font-medium text-[var(--text)]">
            {shown ?? ""}
          </p>
          <button
            type="button"
            hidden={drawn !== model.key}
            onClick={() => setResetKey((n) => n + 1)}
            className={`${CTRL} absolute bottom-3 right-3 rounded-[var(--radius-md)] border-[var(--border-hover)] bg-[var(--bg)] text-[var(--text)] hover:bg-[var(--bg-light)]`}
          >
            <RotateCcw aria-hidden className="h-4 w-4" />
            Reset view
          </button>
        </div>

        <div>
          <label htmlFor={sliderId} className="flex items-baseline justify-between text-base font-medium text-[var(--text)]">
            Exploded view
            <span className="text-sm font-normal tabular-nums text-[var(--text-tertiary)]">{Math.round(explode * 100)}%</span>
          </label>
          <input
            id={sliderId}
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={explode}
            onChange={(e) => setExplode(Number(e.target.value))}
            className="mt-4 h-11 w-full cursor-pointer accent-[var(--accent-on-light)]"
          />

          <h3 className="mt-6 text-base font-medium [font-stretch:100%] text-[var(--text-tertiary)]">Parts</h3>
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
                    className="flex min-h-[44px] w-full items-center gap-4 text-left text-base text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-on-light)]"
                  >
                    <span aria-hidden className={`h-2.5 w-2.5 shrink-0 border ${on ? "border-[var(--accent)] bg-[var(--accent)]" : "border-[var(--text-tertiary)]"}`} />
                    <span className="flex-1">{g.label}</span>
                    {on && <span className="text-sm text-[var(--accent-on-light)]">Highlighted</span>}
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
