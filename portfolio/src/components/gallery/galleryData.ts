import { internships } from "@/lib/portfolio";
import { DRAWINGS, FOCUS, allProjects } from "@/components/prototype/projectData";

export const CARD_W = 360;
export const CARD_H = 264;
export const CELL_W = 430;
export const CELL_H = 330;
export const STAGGER_Y = 82;
export const COLS = 4;
export const ROWS = 4;

export const TILE_W = COLS * CELL_W; // 1720
export const TILE_H = ROWS * CELL_H; // 1320

// Centers the 4 flagship items: Lunar Transport System, Trace, Interactive Robot, Tesla
export const INITIAL_CAM_X = TILE_W / 2; // 860
export const INITIAL_CAM_Y = TILE_H / 2 + STAGGER_Y / 2; // 701

export type GalleryCategory = "All" | "Hardware" | "Software" | "Internships";
export const GALLERY_CATEGORIES: readonly GalleryCategory[] = [
  "All",
  "Hardware",
  "Software",
  "Internships",
];

export type GalleryCardData = {
  id: string;
  slug: string;
  href: string;
  title: string;
  subtitle: string;
  category: Exclude<GalleryCategory, "All">;
  badge?: string;
  metric?: string;
  image: string | null;
  fit: "cover" | "contain" | "drawing" | "brand";
  objectPosition?: string;
  brandClass?: string;
  unoptimized?: boolean;
  visual?: "lane" | "latex";
  col: number;
  row: number;
  x: number;
  y: number;
};

type SlotSpec = {
  id: string;
  col: number;
  row: number;
};

const LAYOUT_SLOTS: readonly SlotSpec[] = [
  // Row 0
  { id: "P-2", col: 0, row: 0 },
  { id: "I-2", col: 1, row: 0 },
  { id: "P-5", col: 2, row: 0 },
  { id: "P-11", col: 3, row: 0 },
  // Row 1 (center top)
  { id: "P-3", col: 0, row: 1 },
  { id: "P-1", col: 1, row: 1 },
  { id: "P-14", col: 2, row: 1 },
  { id: "P-9", col: 3, row: 1 },
  // Row 2 (center bottom)
  { id: "P-4", col: 0, row: 2 },
  { id: "P-15", col: 1, row: 2 },
  { id: "I-1", col: 2, row: 2 },
  { id: "I-4", col: 3, row: 2 },
  // Row 3
  { id: "S-2", col: 0, row: 3 },
  { id: "P-12", col: 1, row: 3 },
  { id: "S-1", col: 2, row: 3 },
  { id: "P-13", col: 3, row: 3 },
];

const BADGE_BY_ID: Record<string, string> = {
  "P-14": "1st Place · HackHarvard",
  "P-5": "Winner · ConUHacks X",
  "P-3": "Award · RoboHacks",
};

const BRAND_CLASS_BY_ID: Record<string, string> = {
  "I-1": "gallery-brand-tesla",
  "I-2": "gallery-brand-lockheed",
  "I-4": "gallery-brand-montreal",
  "S-1": "gallery-brand-lane",
};

const COVER_IDS = new Set(["P-1", "P-3", "P-14", "P-15", "P-9"]);

export function getGalleryCards(): GalleryCardData[] {
  const byId = new Map<string, GalleryCardData>();

  for (const p of allProjects) {
    const isHardware = p.group === "Hardware & robotics";
    const category: Exclude<GalleryCategory, "All"> = isHardware ? "Hardware" : "Software";
    const isDrawing = DRAWINGS.has(p.id);
    const isLane = p.id === "S-1";
    const fit: GalleryCardData["fit"] = isLane
      ? "brand"
      : isDrawing
        ? "drawing"
        : COVER_IDS.has(p.id)
          ? "cover"
          : "contain";

    byId.set(p.id, {
      id: p.id,
      slug: p.slug,
      href: `/portfolio/${p.slug}`,
      title: p.title,
      subtitle: p.subtitle.split("·").map((s) => s.trim()).join(" · "),
      category,
      badge: BADGE_BY_ID[p.id],
      metric: p.metrics[0] ?? p.date,
      image: isLane ? "/logo/lane.svg" : p.image,
      fit,
      objectPosition: p.id === "P-14" ? "center top" : FOCUS[p.id] ?? "center",
      brandClass: BRAND_CLASS_BY_ID[p.id],
      unoptimized: isLane,
      visual: p.visual,
      col: 0,
      row: 0,
      x: 0,
      y: 0,
    });
  }

  for (const job of internships) {
    if (job.status !== "active") continue;
    byId.set(job.id, {
      id: job.id,
      slug: job.slug,
      href: `/portfolio/${job.slug}`,
      title: job.title,
      subtitle: job.subtitle.split("·").map((s) => s.trim()).join(" · "),
      category: "Internships",
      metric: job.date || undefined,
      image: job.image,
      fit: "brand",
      brandClass: BRAND_CLASS_BY_ID[job.id],
      unoptimized: job.id === "I-4" || Boolean(job.image?.endsWith(".gif")),
      col: 0,
      row: 0,
      x: 0,
      y: 0,
    });
  }

  const out: GalleryCardData[] = [];
  for (const slot of LAYOUT_SLOTS) {
    const base = byId.get(slot.id);
    if (!base) continue;
    const x = slot.col * CELL_W + (CELL_W - CARD_W) / 2;
    const y = slot.row * CELL_H + (slot.col % 2 === 1 ? STAGGER_Y : 0) + (CELL_H - CARD_H) / 2;
    out.push({
      ...base,
      col: slot.col,
      row: slot.row,
      x,
      y,
    });
  }

  return out;
}
