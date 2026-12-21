import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import "../gallery/gallery.css";
import { getGalleryCards } from "../gallery/galleryData";

// Curated 2×3 staggered window bleeding gently past the edges to evoke an infinite draggable plane.
const PREVIEW_ROW_1 = ["P-1", "P-15", "P-14"] as const;
const PREVIEW_ROW_2 = ["P-3", "P-4", "P-2"] as const;

export default function ProjectCanvasPreview() {
  const allCards = getGalleryCards();
  const byId = new Map(allCards.map((c) => [c.id, c]));

  const hwCount = allCards.filter((c) => c.category === "Hardware").length;
  const swCount = allCards.filter((c) => c.category === "Software").length;

  const renderTile = (id: string) => {
    const card = byId.get(id);
    if (!card || !card.image) return null;
    const isDrawing = card.fit === "drawing";
    return (
      <div
        key={id}
        className="overflow-hidden rounded-[10px] border border-[var(--border-light)] bg-[var(--surface)] shadow-[0_14px_28px_-18px_rgba(0,0,0,0.34)]"
      >
        <div
          className={`relative aspect-[16/10] w-full overflow-hidden ${
            isDrawing ? "gallery-drawing-grid" : "bg-[var(--mat-ink)]"
          }`}
        >
          <Image
            src={card.image}
            alt=""
            fill
            sizes="(min-width: 768px) 260px, 160px"
            className={isDrawing ? "object-contain p-1.5" : "object-cover"}
            style={card.fit === "cover" ? { objectPosition: card.objectPosition } : undefined}
          />
          {card.badge && (
            <span className="absolute right-1.5 top-1.5 rounded-[4px] bg-[var(--accent)] px-1.5 py-0.5 text-[9px] font-semibold leading-none text-[var(--accent-ink)]">
              {card.id === "P-14" ? "1st place" : "Award"}
            </span>
          )}
        </div>
        <div className="truncate px-2 py-1.5 text-[10px] font-semibold leading-tight text-[var(--text)] sm:text-[11px]">
          {card.title}
        </div>
      </div>
    );
  };

  return (
    <section
      aria-labelledby="canvas-preview-heading"
      data-theme="light"
      className="white border-t border-[var(--border)] px-6 py-10 sm:py-12 md:px-10 xl:px-16"
    >
      <div className="mx-auto max-w-[1352px]">
        <Link
          href="/gallery"
          className="group grid overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border-light)] bg-[var(--surface)] shadow-[0_20px_44px_-32px_rgba(0,0,0,0.28)] transition-[border-color,box-shadow] duration-300 hover:border-[var(--border-light-hover)] hover:shadow-[0_28px_56px_-30px_rgba(0,0,0,0.34)] md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
        >
          {/* Left column: clear headline, concise description, and primary launch affordance */}
          <div className="flex flex-col justify-between p-6 sm:p-8">
            <div>
              <h2
                id="canvas-preview-heading"
                className="text-[clamp(1.5rem,2.5vw,2.2rem)] leading-[1.1] text-[var(--text)]"
              >
                <span className="block">Explore all {allCards.length} projects on one canvas.</span>
              </h2>
              <p className="mt-2.5 max-w-[38ch] text-sm leading-relaxed text-[var(--text-secondary)] sm:text-[15px]">
                Drag and zoom across every hardware, robotics and software build. Click a card to open its case study.
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <span className="inline-flex min-h-11 items-center gap-2 rounded-[10px] bg-[var(--text)] px-4 text-[13px] font-semibold text-[var(--bg)] transition-colors group-hover:bg-[var(--mat-graphite-hi)]">
                Open project canvas
                <ArrowUpRight
                  aria-hidden="true"
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </span>
              <span className="text-sm tabular-nums text-[var(--text-secondary)]">
                {hwCount} hardware and {swCount} software projects
              </span>
            </div>
          </div>

          {/* Right column: blueprint porthole into the staggered project canvas */}
          <div
            aria-hidden="true"
            className="gallery-blueprint-bg relative min-h-[244px] overflow-hidden border-t border-[var(--border-light)] sm:min-h-[280px] md:border-l md:border-t-0"
          >
            <div className="gallery-preview-mosaic pointer-events-none flex h-full w-full select-none flex-col justify-center gap-3 px-3.5 py-3.5 sm:p-4">
              <div className="grid grid-cols-3 gap-3">{PREVIEW_ROW_1.map(renderTile)}</div>
              <div className="grid grid-cols-3 gap-3 translate-x-3 sm:translate-x-4">{PREVIEW_ROW_2.map(renderTile)}</div>
            </div>
          </div>
        </Link>
      </div>
    </section>
  );
}
