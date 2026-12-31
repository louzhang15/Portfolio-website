import Image from "next/image";
import Link from "next/link";
import "../gallery/gallery.css";
import { getGalleryCards } from "../gallery/galleryData";

// Curated 2×3 staggered window onto the canvas. Each tile opens its case study: most visitors never scrolled the 20 screens down to the project grid.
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
      <Link
        key={id}
        href={card.href}
        className="block overflow-hidden rounded-[10px] border border-[var(--border-light)] bg-[var(--surface)] shadow-[0_14px_28px_-18px_rgba(0,0,0,0.34)] transition-[border-color,box-shadow,transform] duration-200 hover:border-[var(--border-light-hover)] hover:shadow-[0_18px_32px_-16px_rgba(0,0,0,0.46)] active:scale-[0.97] focus-visible:-outline-offset-2"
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
      </Link>
    );
  };

  return (
    <section
      aria-labelledby="canvas-preview-heading"
      data-theme="light"
      className="white border-t border-[var(--border)] px-6 py-10 sm:py-12 md:px-10 xl:px-16"
    >
      <div className="mx-auto max-w-[1352px]">
        <div className="grid overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border-light)] bg-[var(--surface)] shadow-[0_20px_44px_-32px_rgba(0,0,0,0.28)] md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          {/* Left column: headline, what the tiles do, and the way into the full canvas */}
          <div className="flex flex-col justify-between p-6 sm:p-8">
            <div>
              <h2
                id="canvas-preview-heading"
                className="text-[clamp(1.5rem,2.5vw,2.2rem)] leading-[1.1] text-[var(--text)]"
              >
                <span className="block">Explore all {allCards.length} projects on one canvas.</span>
              </h2>
              <p className="mt-2.5 max-w-[38ch] text-sm leading-relaxed text-[var(--text-secondary)] sm:text-[15px]">
                Open one of these six case studies, or drag and zoom across every hardware, robotics and software build on the canvas.
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/gallery"
                className="inline-flex min-h-11 items-center rounded-[10px] bg-[var(--text)] px-4 text-[13px] font-semibold text-[var(--bg)] transition-[background-color,transform] duration-200 hover:bg-[var(--mat-graphite-hi)] active:scale-[0.96]"
              >
                Open project canvas
              </Link>
              <span className="text-sm tabular-nums text-[var(--text-secondary)]">
                {hwCount} hardware and {swCount} software projects
              </span>
            </div>
          </div>

          {/* Right column: six case studies on the blueprint grid of the canvas */}
          <div className="gallery-blueprint-bg relative min-h-[244px] overflow-hidden border-t border-[var(--border-light)] sm:min-h-[280px] md:border-l md:border-t-0">
            <div className="flex h-full w-full flex-col justify-center gap-3 px-3.5 py-3.5 sm:p-4">
              <div className="grid grid-cols-3 gap-3">{PREVIEW_ROW_1.map(renderTile)}</div>
              <div className="grid grid-cols-3 gap-3 translate-x-3 sm:translate-x-4">{PREVIEW_ROW_2.map(renderTile)}</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
