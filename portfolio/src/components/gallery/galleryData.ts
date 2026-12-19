import { DRAWINGS, FOCUS, allProjects } from "@/components/prototype/projectData";

export const CARD_W = 360;
export const CARD_H = 264;
export const TILE_W = 2050;
export const TILE_H = 1050;

// Centers Interactive Robot flanked by Lunar Transport System & Trace on desktop and mobile.
export const INITIAL_CAM_X = 1025;
export const INITIAL_CAM_Y = 535;

export type GalleryCategory = "All" | "Hardware" | "Software";
export const GALLERY_CATEGORIES: readonly GalleryCategory[] = [
  "All",
  "Hardware",
  "Software",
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
  x: number;
  y: number;
};

type SlotSpec = {
  id: string;
  x: number;
  y: number;
};

// Hole-free 4 + 5 + 4 toroidal brick-wall mosaic inside [0..2050] x [0..1050]
const LAYOUT_SLOTS: readonly SlotSpec[] = [
  // Row 0 (4 cards, pitch 512.5px)
  { id: "P-2", x: 76, y: 35 },
  { id: "P-4", x: 589, y: 55 },
  { id: "P-11", x: 1101, y: 35 },
  { id: "P-9", x: 1614, y: 55 },
  // Row 1 (5 flagship cards, pitch 410px)
  { id: "P-3", x: 25, y: 403 },
  { id: "P-1", x: 435, y: 383 },
  { id: "P-15", x: 845, y: 403 },
  { id: "P-14", x: 1255, y: 383 },
  { id: "P-5", x: 1665, y: 403 },
  // Row 2 (4 cards, pitch 512.5px, brick-shifted +60px)
  { id: "S-2", x: 136, y: 753 },
  { id: "P-12", x: 649, y: 733 },
  { id: "S-1", x: 1161, y: 753 },
  { id: "P-13", x: 1674, y: 733 },
];

const BADGE_BY_ID: Record<string, string> = {
  "P-14": "1st Place · HackHarvard",
  "P-5": "Winner · ConUHacks X",
  "P-3": "Award · RoboHacks",
};

const BRAND_CLASS_BY_ID: Record<string, string> = {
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
      x: 0,
      y: 0,
    });
  }

  const out: GalleryCardData[] = [];
  for (const slot of LAYOUT_SLOTS) {
    const base = byId.get(slot.id);
    if (!base) continue;
    out.push({
      ...base,
      x: slot.x,
      y: slot.y,
    });
  }

  return out;
}
