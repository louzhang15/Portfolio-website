import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/prototype/" },
    sitemap: "https://www.louiszhang.app/sitemap.xml",
  };
}
