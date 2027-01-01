"use client";

import { useInView, useMotionValueEvent, useTransform } from "framer-motion";
import Link from "next/link";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { fullPortfolioDocument, fullPortfolioPages, fullPortfolioPageTitles as PAGE_TITLES, portfolioPageCaseStudy, portfolioPdfPage } from "@/lib/portfolio";
import BookDeck, { PH, PW, SPREADS } from "./BookDeck";
import MagneticPull from "./MagneticPull";
import { openPortfolioPdf, portfolioScan } from "@/components/PdfOverlay";
import { btnGhostLight, btnPrimaryLight, useSmoothProgress, useReducedMotionSafe, stopsAttr } from "./stage";

/** Pages flip inside this window of the chapter's own scroll track. */
const PAGES = [0.08, 0.96];
/** Share of each spread's scroll the book rests open on it, flat and readable, before the next sheet turns. */
const HOLD = 0.6;
/** Room around the book for its tilt and shadow, in model px. */
const PAD_X = 32;
const PAD_Y = 56;
/** Largest fit scale: on big screens the pages grow past the 600px model (the flat spread is drawn at real size). */
const MAX_SCALE = 1.2;

/** The step arrows rest on the closed cover and then on each open spread (where flipAt holds still). */
const STOPS = stopsAttr(Array.from({ length: SPREADS + 1 }, (_, s) => PAGES[0] + (s / SPREADS) * (PAGES[1] - PAGES[0])));

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Scroll progress -> sheets turned. Rests on each spread for HOLD of its share, centred on `PAGES` + s/SPREADS. */
function flipAt(p: number) {
  const u = clamp01((p - PAGES[0]) / (PAGES[1] - PAGES[0])) * SPREADS;
  const i = Math.floor(u);
  return Math.min(SPREADS, i + smooth(clamp01((u - i - HOLD / 2) / (1 - HOLD))));
}

/**
 * Fit scale for the book, measured from its box. The box may run past the grid column to the viewport's right edge
 * (less a margin): on laptops the column alone left the pages too small to read.
 */
function useBookFit() {
  const ref = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ scale: 0, width: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      const vw = document.documentElement.clientWidth;
      // phones stack the book full width, centred: only the two-column layout may borrow the right margin
      const width = vw < 768 ? Math.max(r.width, vw - 16) : Math.max(r.width, vw - Math.max(16, vw * 0.02) - r.left);
      let raw = Math.min(MAX_SCALE, width / (PW * 2 + PAD_X), r.height / (PH + PAD_Y));
      // just short of 1:1, take it (eating into the padding): the 600w scan then lands pixel for pixel on 1x screens
      if (raw > 0.96 && raw < 1) raw = 1;
      // a whole number of px per page keeps the flat spread on the pixel grid
      setFit({ scale: Math.floor(PW * raw) / PW, width });
    };
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);
  return [ref, fit] as const;
}

function PageList({ active, onPick }: { active: number[]; onPick: (i: number) => void }) {
  const list = useRef<HTMLOListElement>(null);
  const first = active[0] ?? 0;
  const last = active[1] ?? first;
  // the list scrolls inside itself on short windows: keep the open pages in view (only the list moves, never the page)
  useEffect(() => {
    const ol = list.current;
    const start = ol?.children[first];
    const end = ol?.children[last];
    if (!ol || !(start instanceof HTMLElement) || !(end instanceof HTMLElement)) return;
    const top = start.offsetTop;
    const bottom = end.offsetTop + end.offsetHeight;
    if (top < ol.scrollTop + 12 || bottom > ol.scrollTop + ol.clientHeight - 12)
      ol.scrollTo({ top: (top + bottom - ol.clientHeight) / 2, behavior: "smooth" });
  }, [first, last]);
  return (
    <ol ref={list} className="relative mt-2 max-h-[36svh] space-y-1 overflow-y-auto py-2 [mask-image:linear-gradient(to_bottom,transparent,#000_14px,#000_calc(100%-14px),transparent)]">
      {PAGE_TITLES.map((t, i) => {
        const on = active.includes(i);
        return (
          <li key={t}>
            <button
              onClick={() => onPick(i)}
              aria-current={on}
              className="flex min-h-11 w-full max-w-[26rem] items-baseline gap-4 rounded-lg px-4 py-2 text-left text-base leading-snug transition-colors hover:bg-[var(--surface-light)]"
              style={{
                color: on ? "var(--text-on-light)" : "var(--text-on-light-secondary)",
                background: on ? "var(--surface-light)" : undefined,
              }}
            >
              <span className="w-5 shrink-0 font-mono text-sm tabular-nums" style={{ color: on ? "var(--accent-on-light)" : undefined }}>
                {i + 1}
              </span>
              <span className={on ? "font-medium" : undefined}>{t}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function Intro() {
  return (
    <>
      <h2 className="reveal-heading text-title text-[var(--text-on-light)]">
<span className="block">Engineering portfolio</span>
</h2>
      <p className="mt-4 max-w-[30rem] text-base leading-[1.5] text-[var(--text-on-light-secondary)]">
        A 15-page PDF covering the Interactive Robot, the Lunar Transport System, Nursie and the Reforestation Robot. Each project also has its own case study.
      </p>
      <div className="mt-6 flex flex-wrap gap-4">
        <MagneticPull>
          <a className={btnPrimaryLight} href={fullPortfolioDocument.href} target="_blank" rel="noopener noreferrer">
            Open the PDF
          </a>
        </MagneticPull>
        <a className={btnGhostLight} href={fullPortfolioDocument.href} download={fullPortfolioDocument.downloadName}>
          Download PDF
        </a>
      </div>
    </>
  );
}

export default function DeckChapter({ id }: { id: string }) {
  const reduced = useReducedMotionSafe();
  return reduced ? <StaticDeck id={id} /> : <PinnedDeck id={id} />;
}

function StaticDeck({ id }: { id: string }) {
  return (
    <section id={id} data-theme="light" className="light border-t border-[var(--border-light)] px-6 md:px-10 xl:px-16 py-28">
      <div className="@container mx-auto max-w-[1352px]">
        <Intro />
        <a
          href="#chapter-projects"
          className="mt-4 inline-flex min-h-11 items-center text-sm font-medium text-[var(--text-on-light-secondary)] underline-offset-4 transition-colors hover:text-[var(--text-on-light)] hover:underline"
        >
          See the projects
        </a>
        <div className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {fullPortfolioPages.map((src, i) => (
            <a key={src} href={portfolioPdfPage(i + 1)} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-xl border border-[var(--border-light)] bg-[var(--surface-light)]">
              <img {...portfolioScan(i + 1)} sizes="(min-width: 1480px) 326px, (min-width: 640px) 25vw, 50vw" alt={`Portfolio page ${i + 1}: ${PAGE_TITLES[i]}`} loading="lazy" decoding="async" className="aspect-[8.5/11] w-full object-contain" />
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

/** The closed cover is followed by pairs of numbered pages. */
const pagesOn = (s: number) => (s < 1 ? [] : [2 * s - 2, 2 * s - 1].filter((i) => i < fullPortfolioPages.length));

function caption(visible: number[]) {
  if (!visible.length) return "Cover";
  const label = visible.length > 1 ? `Pages ${visible.map((i) => i + 1).join(" and ")}` : `Page ${visible[0] + 1}`;
  return `${label}: ${PAGE_TITLES[visible[0]]}`;
}

function PinnedDeck({ id }: { id: string }) {
  const ref = useRef<HTMLElement>(null);
  // the scans wait until the book is two screens away: lazy loading cannot see pages turned in 3D
  const load = useInView(ref, { once: true, margin: "200% 0px" });
  const p = useSmoothProgress(ref);
  const flip = useTransform(p, flipAt);
  const intro = useTransform(p, (v) => clamp01(v / PAGES[0]));
  const [bookRef, book] = useBookFit();
  const [spread, setSpread] = useState(0);
  // a spread counts as open once its turning sheet has nearly landed, so the caption tracks what is visible
  useMotionValueEvent(flip, "change", (f) => setSpread(Math.min(SPREADS, Math.floor(f + 0.15))));
  const visible = pagesOn(spread);
  // the project on the open spread, so a reader can leave the book for its case study without scrolling 15 screens
  const study = visible.map(portfolioPageCaseStudy).find(Boolean);

  // the spine sits at the centre of the book's box once it is open: left half = left page, right half = right page
  const readAt = (e: MouseEvent<HTMLDivElement>) => {
    // the book's own "Open the full PDF" link opens the overlay itself
    if ((e.target as Element).closest("a")) return;
    // on phones the 3D page layer sits over the end page's link: pass the tap to the link under the finger
    const link = document.elementsFromPoint(e.clientX, e.clientY).map((el) => el.closest("a")).find(Boolean);
    if (link) return void link.click();
    if (!visible.length) return openPortfolioPdf(1);
    const r = e.currentTarget.getBoundingClientRect();
    const right = e.clientX > r.left + r.width / 2;
    openPortfolioPdf((right && visible[1] !== undefined ? visible[1] : visible[0]) + 1);
  };

  const pick = (i: number) => {
    const el = ref.current;
    if (!el) return;
    const s = Math.floor(i / 2) + 1;
    const at = PAGES[0] + (s / SPREADS) * (PAGES[1] - PAGES[0]);
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + at * (el.offsetHeight - window.innerHeight), behavior: "smooth" });
  };

  return (
    <section ref={ref} id={id} data-theme="light" data-stops={STOPS} className="light relative border-t border-[var(--border-light)]" style={{ height: `${110 + SPREADS * 30}svh` }}>
      <div className="sticky top-0 flex h-[100svh] items-start overflow-hidden pb-6 pt-16 md:items-center md:pb-6 md:pt-16">
        <div className="relative mx-auto grid w-full max-w-[1480px] grid-cols-[minmax(0,1fr)] items-center gap-6 px-6 md:px-10 xl:px-16 md:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)] md:gap-10 lg:grid-cols-[minmax(26rem,0.5fr)_minmax(0,1.5fr)] lg:gap-12">
          <div className="@container order-2 min-w-0 md:order-1">
            <Intro />
            <div className="tall-only hidden lg:block">
              <PageList active={visible} onPick={pick} />
            </div>
            <p className="phone-roomy-only mt-4 text-sm text-[var(--text-on-light-secondary)] lg:hidden">
              {caption(visible)}
            </p>
            {/* a link to the page, so the global PDF overlay opens it there (and no-JS opens the file at that page) */}
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 lg:mt-2">
              <a
                href={portfolioPdfPage((visible[0] ?? 0) + 1)}
                className="link inline-flex min-h-11 items-center text-sm font-medium"
              >
                Read full size
              </a>
              {study ? (
                <Link href={study.href} className="link inline-flex min-h-11 items-center text-sm font-medium">
                  {study.label}
                </Link>
              ) : (
                <a
                  href="#chapter-projects"
                  className="inline-flex min-h-11 items-center text-sm font-medium text-[var(--text-on-light-secondary)] underline-offset-4 transition-colors hover:text-[var(--text-on-light)] hover:underline"
                >
                  See the projects
                </a>
              )}
            </div>
          </div>
          <div
            ref={bookRef}
            className="relative order-1 -mx-4 h-[min(276px,38svh)] min-w-0 sm:h-[min(440px,50svh)] md:order-2 md:mx-0 md:h-[min(1000px,calc(100svh-96px))]"
          >
            <div
              className="absolute inset-y-0 left-0 flex cursor-zoom-in items-center justify-center"
              style={{ width: book.width, visibility: book.scale ? "visible" : "hidden" }}
              onClick={readAt}
              title="Click a page to read it"
            >
              <BookDeck flip={flip} intro={intro} spread={spread} titles={PAGE_TITLES} scale={book.scale} load={load} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
