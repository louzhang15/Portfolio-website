"use client";

import { useEffect, useRef, useState } from "react";
import { Overlay } from "@/components/MediaOverlay";
import { fullPortfolioDocument, fullPortfolioPageTitles } from "@/lib/portfolio";

const PDF = fullPortfolioDocument.href;
const PDF_PATHS = new Set([PDF, decodeURI(PDF), "/media/portfolio-pages/portfolio.pdf"]);
const OPEN_EVENT = "portfolio-pdf:open";
const img = (w: number, n: number) => `/media/portfolio-pages/w${w}/page-${String(n).padStart(2, "0")}.jpg`;

export function portfolioScan(page: number) {
  return {
    src: img(1200, page),
    srcSet: `${img(600, page)} 600w, ${img(1200, page)} 1200w, ${img(1800, page)} 1800w`,
  };
}

/** Opens the portfolio overlay at a 1-based page; for triggers that are not links to the PDF. */
export function openPortfolioPdf(page = 1) {
  window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: page }));
}

/** Page number from a "#page=3" fragment; 1 when absent or out of range. */
function pageFrom(hash: string) {
  const n = Number(/page=(\d+)/.exec(hash)?.[1]);
  return n >= 1 && n <= fullPortfolioPageTitles.length ? n : 1;
}

/**
 * Shows the pages as pictures: the browser's own PDF viewer stays empty until all 9.7 MB have arrived, and phones draw
 * only the first page in a frame. The file itself is one link away.
 *
 * Mounted once in the root layout. A plain left click on a link to the portfolio PDF opens it here;
 * the link keeps its href, so middle-click, ctrl-click and no-JS open the file itself. Download links pass through.
 */
export default function PdfOverlay() {
  const [page, setPage] = useState<number | null>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.hasAttribute("download") || a.closest(".media-overlay")) return;
      const url = new URL(a.href);
      if (url.origin !== location.origin || !PDF_PATHS.has(url.pathname)) return;
      e.preventDefault();
      setPage(pageFrom(url.hash));
    };
    const onOpen = (e: Event) => setPage(pageFrom(`page=${(e as CustomEvent<number>).detail}`));
    document.addEventListener("click", onClick);
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => {
      document.removeEventListener("click", onClick);
      window.removeEventListener(OPEN_EVENT, onOpen);
    };
  }, []);

  // page images: start at the requested page (lazy images above it have fixed sizes, so the offset holds).
  // Only the list scrolls: scrollIntoView also moved the page behind the dialog on iOS, which left the reader
  // further down the homepage every time the viewer closed.
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const ol = list.current;
    const li = page !== null ? document.getElementById(`pdf-page-${page}`) : null;
    if (!ol || !li) return;
    if (page !== 1) ol.scrollTop = li.offsetTop - 12;
    // arrow and page keys scroll the pages at once
    ol.focus({ preventScroll: true });
  }, [page]);

  return (
    <Overlay
      open={page !== null}
      onClose={() => setPage(null)}
      title={fullPortfolioDocument.label}
      size="full"
      actions={
        <a
          href={PDF}
          download={fullPortfolioDocument.downloadName}
          className="inline-flex h-11 items-center rounded-[10px] bg-[var(--text,#1d1d1f)] px-4 text-sm font-medium text-[var(--surface,#fff)]"
        >
          Download PDF
        </a>
      }
    >
      {page !== null &&
        (
          <ol ref={list} tabIndex={0} aria-label="Portfolio pages" className="relative h-full overflow-y-auto overscroll-contain bg-[#2a2a2e] px-2 py-3 [-webkit-overflow-scrolling:touch]">
            <li className="mx-auto mb-4 max-w-[900px] text-base text-white">
              These pages are pictures, so they open at once.{" "}
              <a href={PDF} target="_blank" rel="noopener noreferrer" className="inline-block py-2 underline underline-offset-4">
                Open the PDF file (9.7 MB)
              </a>{" "}
              to search or select text.
            </li>
            {fullPortfolioPageTitles.map((t, i) => (
              <li key={t} id={`pdf-page-${i + 1}`} className="mx-auto mb-4 max-w-[900px]">
                <p className="mb-1.5 font-mono text-xs text-white/70">
                  {i + 1} / {fullPortfolioPageTitles.length}
                </p>
                {/* eslint-disable-next-line @next/next/no-img-element -- static scans with their own srcset */}
                <img
                  {...portfolioScan(i + 1)}
                  sizes="(min-width: 900px) 900px, 100vw"
                  width={1200}
                  height={1553}
                  alt={`Portfolio page ${i + 1}: ${t}`}
                  loading={i + 1 === page ? "eager" : "lazy"}
                  decoding="async"
                  className="block h-auto w-full rounded-md bg-[#d9d9de]"
                />
              </li>
            ))}
          </ol>
        )}
    </Overlay>
  );
}
