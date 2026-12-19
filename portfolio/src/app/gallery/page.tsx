import type { Metadata } from "next";
import InfiniteGalleryCanvas from "@/components/gallery/InfiniteGalleryCanvas";
import { getGalleryCards } from "@/components/gallery/galleryData";

const title = "Project Canvas";
const description =
  "Infinite draggable canvas showcasing Louis Zhang's hardware, robotics, software, and internship work at Tesla, Lockheed Martin, and the City of Montréal.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: {
    title: `${title} — Louis Zhang`,
    description,
    url: "/gallery",
    images: [
      {
        url: "/og-engineering-portfolio.jpg?v=2026",
        width: 1200,
        height: 627,
        alt: "Louis Zhang interactive project canvas preview",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${title} — Louis Zhang`,
    description,
    images: ["/og-engineering-portfolio.jpg?v=2026"],
  },
};

export default function GalleryPage() {
  const cards = getGalleryCards();
  return <InfiniteGalleryCanvas cards={cards} />;
}
