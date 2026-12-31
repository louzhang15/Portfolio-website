import type { MetadataRoute } from "next";
import { allPortfolioItems } from "@/lib/portfolio";

const SITE = "https://www.louiszhang.app";

/** Every public page, so search engines find the case studies without crawling the 3D homepage. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE}/`, changeFrequency: "monthly", priority: 1 },
    { url: `${SITE}/game`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE}/gallery`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${SITE}/classic`, changeFrequency: "monthly", priority: 0.4 },
    ...allPortfolioItems
      .filter((item) => item.status === "active")
      .map((item) => ({
        url: `${SITE}/portfolio/${item.slug}`,
        changeFrequency: "monthly" as const,
        priority: 0.8,
      })),
  ];
}
