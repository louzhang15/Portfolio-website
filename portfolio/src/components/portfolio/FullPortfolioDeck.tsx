"use client";

import { portfolioScan } from "@/components/PdfOverlay";
import { useRef } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { fullPortfolioDocument, fullPortfolioPages, fullPortfolioPageTitles, portfolioPdfPage } from "@/lib/portfolio";

export default function FullPortfolioDeck() {
  const scrollerRef = useRef<HTMLDivElement>(null);

  const scroll = (dir: 1 | -1) => {
    scrollerRef.current?.scrollBy({ left: dir * 320 });
  };

  return (
    <section id="portfolio-deck" className="border-y border-[var(--color-outline-variant)] bg-[var(--color-surface-container-low)] px-6 py-16">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 lg:pr-36 2xl:pr-0">
          <div className="max-w-2xl">
            <h2 className="font-headline text-3xl font-extrabold leading-tight text-[var(--color-on-surface)] sm:text-4xl">
              Louis Zhang - Portfolio
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--color-on-surface-variant)] sm:text-base">
              Browse all {fullPortfolioPages.length} pages of the portfolio document here, open or download the full PDF, or scroll down to read each project in detail.
            </p>
            <a
              href="#projects"
              className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-[var(--color-primary)] underline-offset-4 hover:underline"
            >
              Scroll down for projects ↓
            </a>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-label="Scroll left"
              onClick={() => scroll(-1)}
              className="grid h-11 w-11 cursor-pointer place-items-center rounded-full border border-[var(--color-outline-variant)] bg-white shadow-sm text-[var(--color-on-surface-variant)] transition hover:bg-[var(--color-surface-container)] hover:shadow"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Scroll right"
              onClick={() => scroll(1)}
              className="grid h-11 w-11 cursor-pointer place-items-center rounded-full border border-[var(--color-outline-variant)] bg-white shadow-sm text-[var(--color-on-surface-variant)] transition hover:bg-[var(--color-surface-container)] hover:shadow"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <a
              href={fullPortfolioDocument.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[var(--color-primary)] px-5 py-2.5 text-sm font-bold text-white transition hover:brightness-110"
            >
              Open PDF
              <ArrowUpRight className="h-4 w-4" />
            </a>
            <a
              href={fullPortfolioDocument.href}
              download={fullPortfolioDocument.downloadName}
              className="inline-flex min-h-11 items-center rounded-full border border-[var(--color-outline-variant)] bg-white px-4 py-2.5 text-sm font-semibold text-[var(--color-on-surface)] transition hover:bg-[var(--color-surface-container)]"
            >
              Download PDF
            </a>
          </div>
        </div>

        <div className="relative -mx-6">
          <div
            ref={scrollerRef}
            className="flex snap-x snap-mandatory gap-4 overflow-x-auto motion-safe:scroll-smooth px-6 pb-4 [scrollbar-width:thin]"
          >
            {fullPortfolioPages.map((src, index) => (
              <a
                key={src}
                href={portfolioPdfPage(index + 1)}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative w-[78vw] shrink-0 snap-start sm:w-[260px] cursor-pointer"
              >
                <div className="relative overflow-hidden rounded-xl border border-[var(--color-outline-variant)] bg-white shadow-sm motion-safe:transition-all motion-safe:duration-200 motion-safe:group-hover:-translate-y-1 group-hover:shadow-lg">
                  <img
                    {...portfolioScan(index + 1)}
                    sizes="(min-width: 640px) 260px, 78vw"
                    loading="lazy"
                    decoding="async"
                    alt={`Portfolio page ${index + 1}, ${fullPortfolioPageTitles[index]}`}
                    className="aspect-[8.5/11] w-full object-cover object-top"
                  />
                  <span className="absolute left-2 top-2 rounded-md bg-black/75 px-2 py-0.5 text-xs font-semibold text-white backdrop-blur-sm">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>
              </a>
            ))}
          </div>
          <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-[var(--color-surface-container-low)] to-transparent" />
        </div>
      </div>
    </section>
  );
}
