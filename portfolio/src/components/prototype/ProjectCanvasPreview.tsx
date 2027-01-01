import Image from "next/image";
import Link from "next/link";
import "../gallery/gallery.css";
import { getGalleryCards } from "../gallery/galleryData";
import { btnPrimaryLight } from "./stage";

// Six projects as one edge-to-edge wall. Each photo opens its case study: most visitors never scrolled the 20 screens down to the project grid.
const WALL = ["P-1", "P-15", "P-14", "P-3", "P-4", "P-2"] as const;

export default function ProjectCanvasPreview() {
  const allCards = getGalleryCards();
  const cards = WALL.flatMap((id) => allCards.find((c) => c.id === id && c.image) ?? []);

  return (
    <section aria-labelledby="canvas-preview-heading" data-theme="light" className="white border-t border-[var(--border)] pt-16 md:pt-24">
      <div className="mx-auto flex max-w-[1480px] flex-wrap items-end justify-between gap-6 px-6 pb-8 md:px-10 md:pb-12 xl:px-16">
        <h2 id="canvas-preview-heading" className="max-w-[16ch] text-title text-[var(--text)]">
          Explore all {allCards.length} projects.
        </h2>
        <Link href="/gallery" className={btnPrimaryLight}>
          Open project canvas
        </Link>
      </div>
      <ul role="list" className="relative z-[36] grid grid-cols-2 md:grid-cols-3">
        {cards.map((card) => {
          const isDrawing = card.fit === "drawing";
          return (
            <li key={card.id}>
              <Link href={card.href} className="group relative block aspect-[4/3] overflow-hidden md:aspect-[16/10] focus-visible:-outline-offset-4">
                <span className={`absolute inset-0 ${isDrawing ? "gallery-drawing-grid" : "bg-[var(--mat-ink)]"}`}>
                  <Image
                    src={card.image!}
                    alt=""
                    fill
                    sizes="(min-width: 768px) 34vw, 50vw"
                    className={`transition-transform duration-500 ease-out motion-safe:group-hover:scale-[1.03] ${isDrawing ? "object-contain p-4 pb-16" : "object-cover"}`}
                    style={card.fit === "cover" ? { objectPosition: card.objectPosition } : undefined}
                  />
                </span>
                <span className="glass absolute inset-x-2 bottom-2 flex flex-wrap items-baseline justify-between gap-x-4 px-4 py-2 text-sm font-semibold text-[var(--text)] md:inset-x-4 md:bottom-4">
                  {card.title}
                  {card.badge && <span className="font-medium max-md:hidden">{card.id === "P-14" ? "1st place" : "Award"}</span>}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
