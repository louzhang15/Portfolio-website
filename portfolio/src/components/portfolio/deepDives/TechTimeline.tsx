"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Architecture, Calc, Iteration, Media, Stage, Table, TechDive } from "./types";

const WRAP = "mx-auto w-full max-w-[1480px] px-6 md:px-10 xl:px-16";

/** Badge per verdict: what was kept reads strongest, what was dropped reads quietest. */
const VERDICT: Record<Iteration["verdict"], { label: string; cls: string }> = {
  kept: { label: "Kept", cls: "bg-[#e6f4ea] text-[#1e6b34] border-[#bfe3c9]" },
  revised: { label: "Revised", cls: "bg-[#fff4e0] text-[#8a5300] border-[#f3d9a8]" },
  dropped: { label: "Dropped", cls: "bg-[var(--surface-light)] text-[var(--text-tertiary)] border-[var(--border-light)]" },
};

/** Original-language evidence (French drawings, report pages) is labelled so the English text around it reads as the explanation. */
const KIND: Partial<Record<NonNullable<Media["kind"]>, string>> = {
  sketch: "Sketch",
  drawing: "Drawing",
  document: "Original page",
  chart: "Chart",
};

/**
 * Sideways scroller that shows a right-edge fade and a "Scroll" hint while more content sits off to the right.
 * `fade` is the background the content sits on, so the fade blends into it.
 */
export function ScrollX({ children, label, fade = "from-white", className = "", hint = true }: {
  children: ReactNode;
  label: string;
  fade?: string;
  className?: string;
  hint?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [over, setOver] = useState(false);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => {
      setOver(el.scrollWidth > el.clientWidth + 1);
      setMore(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
    };
    check();
    el.addEventListener("scroll", check, { passive: true });
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", check);
      ro.disconnect();
    };
  }, []);
  return (
    <div className={`relative min-w-0 ${more && hint ? "mb-8" : ""}`}>
      {/* focusable only when it scrolls, so keyboard users can scroll it with the arrow keys */}
      <div ref={ref} role={over ? "region" : undefined} aria-label={over ? label : undefined} tabIndex={over ? 0 : undefined} className={`overflow-x-auto ${className}`}>
        {children}
      </div>
      {more && (
        <>
          <span aria-hidden className={`pointer-events-none absolute inset-y-px right-px w-14 bg-linear-to-l ${fade} to-transparent`} />
          {hint && (
            <span aria-hidden className="pointer-events-none absolute right-0 top-full mt-2 rounded-[6px] border border-[var(--border-light)] bg-white px-2 py-1 text-sm font-medium text-[var(--text)] shadow-sm">
              Scroll sideways
            </span>
          )}
        </>
      )}
    </div>
  );
}

function Figure({ m, compact = false }: { m: Media; compact?: boolean }) {
  // drawings, documents and charts are shown whole on white; photos and renders fill the frame
  const whole = m.kind === "drawing" || m.kind === "document" || m.kind === "chart" || m.kind === "sketch";
  // code and app screenshots keep their own shape so no line is cut off; open full size to read them on a phone
  const natural = m.kind === "screenshot";
  const aspect = natural ? "aspect-[auto_16/10] h-auto max-h-[80vh]" : m.shape === "tall" ? "aspect-[4/5]" : m.shape === "square" ? "aspect-square" : "aspect-[16/10]";
  return (
    <figure className="min-w-0">
      <a
        href={m.src}
        target="_blank"
        rel="noopener noreferrer"
        className="group relative block overflow-hidden rounded-[14px] border border-[var(--border-light)] bg-white shadow-[0_18px_40px_-30px_rgba(0,0,0,.35)] transition-shadow hover:shadow-[0_24px_48px_-26px_rgba(0,0,0,.4)]"
      >
        <img
          src={m.src}
          alt={m.caption}
          loading="lazy"
          decoding="async"
          className={`w-full ${aspect} ${whole ? "object-contain p-2" : natural ? "object-contain" : "object-cover"} transition-transform duration-500 group-hover:scale-[1.02]`}
        />
        {m.kind && KIND[m.kind] && (
          <span className="absolute left-2.5 top-2.5 rounded-[6px] bg-black/75 px-2 py-1 text-sm font-medium text-white">{KIND[m.kind]}</span>
        )}
        <span className="absolute bottom-2.5 right-2.5 rounded-[6px] border border-[var(--border-light)] bg-white/95 px-2 py-1 text-sm text-[var(--text)] transition-opacity md:opacity-0 md:group-hover:opacity-100 md:group-focus-visible:opacity-100">
          Open full size ↗
        </span>
        <span className="sr-only">(opens full size in a new tab)</span>
      </a>
      <figcaption className={`mt-2 text-[var(--text-tertiary)] ${compact ? "text-sm" : "text-sm"}`}>{m.caption}</figcaption>
    </figure>
  );
}

function CalcCard({ c }: { c: Calc }) {
  return (
    <div className="overflow-hidden rounded-[16px] border border-[var(--border-light)] bg-white">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--border-light)] bg-[var(--surface-light)] px-6 py-4">
        <span className="text-sm text-[var(--text-tertiary)]">{c.source}</span>
      </div>
      <div className={`grid gap-6 p-6 ${c.proof ? "md:grid-cols-[minmax(0,1fr)_220px]" : ""}`}>
        <div className="min-w-0">
          <h4 className="text-base font-semibold leading-snug text-[var(--text)]">{c.title}</h4>
          {c.given && c.given.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-2">
              {c.given.map((g) => (
                <li key={g} className="rounded-md border border-[var(--border-light)] px-2 py-1 font-mono text-sm text-[var(--text-secondary)]">
                  {g}
                </li>
              ))}
            </ul>
          )}
          <ol className="mt-4 space-y-2 overflow-x-auto font-mono text-sm leading-relaxed text-[var(--text)]">
            {c.steps.map((s, i) => (
              <li key={i} className="flex gap-4 whitespace-pre-wrap">
                <span className="w-5 shrink-0 text-right tabular-nums text-[var(--text-tertiary)]">{i + 1}</span>
                <span className="min-w-0">{s}</span>
              </li>
            ))}
          </ol>
          <p className="mt-4 rounded-[10px] border border-[rgba(var(--accent-rgb),0.35)] bg-[rgba(var(--accent-rgb),0.07)] max-w-[60ch] px-4 py-2 text-base font-medium text-[var(--text)]">{c.result}</p>
        </div>
        {c.proof && <Figure m={c.proof} compact />}
      </div>
    </div>
  );
}

function IterationCard({ it }: { it: Iteration }) {
  const v = VERDICT[it.verdict];
  return (
    <li className={`flex flex-col rounded-[16px] border border-[var(--border-light)] bg-white p-4`}>
      {it.media && <Figure m={it.media} compact />}
      <div className={`flex items-start justify-between gap-4 ${it.media ? "mt-4" : ""}`}>
        <span className="text-base font-semibold leading-snug text-[var(--text)]">{it.name}</span>
        <span className={`shrink-0 rounded-[6px] border px-2 py-1 text-sm font-semibold ${v.cls}`}>{v.label}</span>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">{it.summary}</p>
      <p className="mt-2 text-sm leading-relaxed text-[var(--text)]">
        <span className="font-medium">Why: </span>
        {it.reason}
      </p>
    </li>
  );
}

function DataTable({ t }: { t: Table }) {
  return (
    <figure className="min-w-0">
      <ScrollX label={t.caption} className="rounded-[14px] border border-[var(--border-light)] bg-white">
        <table className="w-full min-w-[520px] text-left text-sm">
          <thead className="bg-[var(--surface-light)] text-sm font-medium text-[var(--text-tertiary)]">
            <tr>
              {t.head.map((h) => (
                <th key={h} className="px-4 py-2 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="[&>tr+tr]:border-t [&>tr+tr]:border-[var(--border-light)]">
            {t.rows.map((r, i) => (
              <tr key={i}>
                {r.map((cell, k) => (
                  <td key={k} className={`px-4 py-2 align-top ${k === 0 ? "font-medium text-[var(--text)]" : "text-[var(--text-secondary)]"}`}>
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </ScrollX>
      <figcaption className="mt-2 text-sm text-[var(--text-tertiary)]">{t.caption}</figcaption>
    </figure>
  );
}

const count = (list: unknown[] | undefined, noun: string) => (list?.length ? `${list.length} ${noun}${list.length > 1 ? "s" : ""}` : "");
const LIST = new Intl.ListFormat("en-GB");

/** The step, its figures and its pictures show; the working behind them opens on request, so the page can be skimmed. */
function StageBlock({ s, i, last }: { s: Stage; i: number; last: boolean }) {
  const media = s.media ?? [];
  const work = [count(s.iterations, "design option"), count(s.tables, "table"), count(s.calcs, "worked calculation")].filter(Boolean);
  return (
    <li id={`stage-${i + 1}`} className="relative grid scroll-mt-24 gap-4 md:grid-cols-[180px_minmax(0,1fr)] md:gap-10">
      {/* the rail: a numbered dot per stage joined by one line, dates read down the left edge */}
      <div className="relative flex items-start gap-4 md:block md:pt-1 md:text-right">
        <span className="text-sm tabular-nums text-[var(--text-tertiary)] md:block">{s.date}</span>
        <span className="text-sm font-medium text-[var(--accent-on-light)] md:mt-1 md:block">{s.phase}</span>
        <span
          aria-hidden
          className="absolute -right-[29px] top-1 hidden h-[18px] w-[18px] place-items-center rounded-full border-2 border-[var(--accent)] bg-white text-sm font-semibold text-[var(--accent-on-light)] md:grid"
        >
          {i + 1}
        </span>
      </div>
      {!last && <span aria-hidden className="absolute bottom-[-56px] left-[200px] top-6 hidden w-px bg-[var(--border-light)] md:block" />}

      <div className="min-w-0 pb-2">
        <h3 className="text-2xl text-[var(--text)]">{s.title}</h3>
        <p className="mt-4 max-w-[60ch] text-base leading-relaxed text-[var(--text-secondary)]">{s.summary}</p>
        {s.points && s.points.length > 0 && (
          <ul className="mt-4 max-w-[60ch] space-y-2 text-base leading-relaxed text-[var(--text-secondary)]">
            {s.points.map((p) => (
              <li key={p} className="flex gap-4">
                <span aria-hidden className="mt-[0.6em] h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]" />
                {p}
              </li>
            ))}
          </ul>
        )}
        {s.stats && s.stats.length > 0 && (
          <dl
            // one column per stat (up to 4) so a 3-stat row has no empty grey cell
            className={`mt-6 grid max-w-[720px] gap-px overflow-hidden rounded-[12px] border border-[var(--border-light)] bg-[var(--border-light)] ${s.stats.length === 1 ? "grid-cols-1" : "grid-cols-2"} [&>div:last-child:nth-child(odd)]:col-span-2 sm:[&>div:last-child:nth-child(odd)]:col-span-1 ${["", "sm:grid-cols-1", "sm:grid-cols-2", "sm:grid-cols-3", "sm:grid-cols-4"][Math.min(4, s.stats.length)]}`}
          >
            {s.stats.map((x) => (
              <div key={x.label} className="flex flex-col-reverse bg-white px-4 py-4">
                <dt className="text-sm text-[var(--text-tertiary)]">{x.label}</dt>
                <dd className="wide text-2xl font-semibold tabular-nums text-[var(--text)]">{x.value}</dd>
              </div>
            ))}
          </dl>
        )}
        {media.length > 0 && (
          <div className={`mt-6 grid gap-6 ${media.length === 1 ? "max-w-[820px]" : media.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
            {media.map((m) => (
              <Figure key={m.src} m={m} />
            ))}
          </div>
        )}
        {work.length > 0 && (
          <details className="group/work mt-6 border-y border-[var(--border-light)]">
            <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-4 py-2 text-base font-medium text-[var(--text)] [&::-webkit-details-marker]:hidden">
              {LIST.format(work)}
              <ChevronDown aria-hidden className="h-5 w-5 shrink-0 text-[var(--accent-on-light)] transition-transform group-open/work:rotate-180" />
            </summary>
            <div className="pb-8">
        {s.iterations && s.iterations.length > 0 && (
          <div className="mt-4">
            <h4 className="text-base font-semibold text-[var(--text)]">Design iterations</h4>
            <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {s.iterations.map((it) => (
                <IterationCard key={it.name} it={it} />
              ))}
            </ul>
          </div>
        )}
        {s.tables?.map((t) => (
          <div key={t.caption} className="mt-8">
            <DataTable t={t} />
          </div>
        ))}
        {s.calcs && s.calcs.length > 0 && (
          <div className="mt-8 space-y-4">
            {s.calcs.map((c) => (
              <CalcCard key={c.title} c={c} />
            ))}
          </div>
        )}
            </div>
          </details>
        )}
      </div>
    </li>
  );
}

/** The system as layers of blocks, top to bottom, with an arrow between layers and the named links listed below. */
function ArchitectureDiagram({ a }: { a: Architecture }) {
  return (
    <section aria-labelledby="system-architecture" className="mt-16">
      <h3 id="system-architecture" className="text-2xl text-[var(--text)]">System architecture</h3>
      <p className="mt-4 max-w-[60ch] text-base leading-relaxed text-[var(--text-secondary)]">{a.flow}</p>
      <ol className="mt-6">
        {a.layers.map((l, i) => (
          <li key={l.name}>
            {i > 0 && (
              <span aria-hidden className="flex h-8 items-center pl-4 text-base leading-none text-[var(--accent-on-light)] md:ml-[164px]">
                ↓
              </span>
            )}
            <div className="grid gap-2 md:grid-cols-[148px_minmax(0,1fr)] md:gap-4">
              <span className="text-sm font-semibold text-[var(--accent-on-light)] md:pt-4 md:text-right">{l.name}</span>
              <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {l.blocks.map((b) => (
                  <li key={b.name} className="min-w-0 rounded-[14px] border border-[var(--border-light)] bg-white px-4 py-4">
                    <span className="block text-base font-semibold leading-snug text-[var(--text)]">{b.name}</span>
                    <span className="mt-1 block text-sm leading-snug text-[var(--text-secondary)]">{b.role}</span>
                    {b.tech && <span className="mt-2 block font-mono text-sm text-[var(--text-tertiary)]">{b.tech}</span>}
                  </li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ol>
      {a.links && a.links.length > 0 && (
        <div className="mt-6 max-w-[820px] rounded-[16px] border border-[var(--border-light)] bg-[var(--surface-light)] px-6 py-4">
          <h4 className="text-sm font-medium text-[var(--text-tertiary)]">Interfaces</h4>
          <ul className="mt-2 space-y-2 text-sm leading-relaxed text-[var(--text-secondary)]">
            {a.links.map((k) => (
              <li key={`${k.from}-${k.to}-${k.label}`}>
                <span className="font-medium text-[var(--text)]">{k.from}</span>
                <span aria-hidden className="px-2 text-[var(--accent-on-light)]">→</span>
                <span className="sr-only"> to </span>
                <span className="font-medium text-[var(--text)]">{k.to}</span>: {k.label}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

/** Every image in the dive: stage media, iteration media and calculation proofs. */
const allMedia = (d: TechDive): Media[] =>
  d.stages.flatMap((s) => [...(s.media ?? []), ...(s.iterations ?? []).flatMap((it) => (it.media ? [it.media] : [])), ...(s.calcs ?? []).flatMap((c) => (c.proof ? [c.proof] : []))]);

/**
 * The project's technical story as a numbered timeline, with an index of stages to jump between.
 * `collapsed` puts the stages in a closed disclosure under that label (Lunar tells the story once above it).
 */
export default function TechTimeline({ dive, anchor, collapsed }: { dive: TechDive; anchor?: string; collapsed?: string }) {
  const media = allMedia(dive);
  // the note about original (French) pages only makes sense where there are drawings or scanned pages
  const hasOriginals = media.some((m) => m.kind === "drawing" || m.kind === "document" || m.kind === "sketch");
  const calcs = dive.stages.reduce((n, s) => n + (s.calcs?.length ?? 0), 0);

  const body = (
    <>
      {/* stage index: a scannable overview before the detail */}
      <ScrollX label="Stages" fade="from-[var(--bg-light)]" hint={false} className="mt-10">
        <ol className="flex gap-2 pb-2">
          {dive.stages.map((s, i) => (
            <li key={s.title} className="shrink-0">
              <a href={`#stage-${i + 1}`} className="flex min-h-[44px] items-center border-b-2 border-transparent px-2 text-sm text-[var(--text-secondary)] underline-offset-4 transition-colors hover:border-[var(--accent)] hover:text-[var(--text)]">
                {s.phase}
              </a>
            </li>
          ))}
        </ol>
      </ScrollX>

      <ol className="mt-16 space-y-20 md:space-y-24">
        {dive.stages.map((s, i) => (
          <StageBlock key={s.title} s={s} i={i} last={i === dive.stages.length - 1} />
        ))}
      </ol>

      {dive.sources.length > 0 && (
        <div className="mt-20 border-t border-[var(--border-light)] pt-6">
          <h4 className="text-sm font-medium text-[var(--text-tertiary)]">Built from</h4>
          <ul className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm text-[var(--text-tertiary)]">
            {dive.sources.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </div>
      )}
    </>
  );

  return (
    <section className="light mt-24 py-20 md:mt-32 md:py-28">
      <div className={WRAP}>
        <h2 id={anchor} className="scroll-mt-20 text-balance text-title">{dive.heading}</h2>
        <p className="mt-4 max-w-[60ch] text-base leading-relaxed text-[var(--text-secondary)]">{dive.intro}</p>
        {hasOriginals && (
          <p className="mt-4 max-w-[60ch] text-sm text-[var(--text-tertiary)]">
            Click any image for full size.
          </p>
        )}

        {dive.architecture && <ArchitectureDiagram a={dive.architecture} />}

        {collapsed ? (
          <details className="group/rec mt-16 rounded-[16px] border border-[var(--border-light)] bg-white open:bg-transparent open:border-transparent">
            <summary className="flex min-h-[64px] cursor-pointer list-none items-center justify-between gap-4 rounded-[16px] px-6 py-4 hover:bg-[var(--bg-light)] [&::-webkit-details-marker]:hidden">
              <span>
                <span className="block text-base font-semibold text-[var(--text)]">{collapsed}</span>
                <span className="mt-1 block text-sm text-[var(--text-secondary)]">
                  {dive.stages.length} stages from {dive.stages[0].phase.toLowerCase()} to {dive.stages[dive.stages.length - 1].phase.toLowerCase()}, {calcs} worked calculations and {media.length} drawings, photos and pages.
                </span>
              </span>
              <ChevronDown aria-hidden className="h-5 w-5 shrink-0 text-[var(--accent-on-light)] transition-transform group-open/rec:rotate-180" />
            </summary>
            {body}
          </details>
        ) : (
          body
        )}
      </div>
    </section>
  );
}
