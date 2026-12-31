import type { Metadata } from "next";
import DeviceEcosystem from "@/components/prototype/DeviceEcosystem";
import { GAME_CONTACT } from "@/data/gameContact";

const title = "Louis Zhang, mechanical engineering portfolio";
const description =
  "Louis Zhang, mechanical engineering student at Polytechnique Montréal. Hardware, software and internships at Tesla, Lockheed Martin and the City of Montréal. Open to 2027 internship opportunities.";

const shareImage = "/og-engineering-portfolio.jpg?v=2026";

export const metadata: Metadata = {
  // absolute: skip the root layout's title template
  title: { absolute: title },
  description,
  openGraph: {
    title,
    description,
    url: "/",
    images: [
      {
        url: shareImage,
        width: 1200,
        height: 627,
        alt: "Louis Zhang's mechanical engineering portfolio alongside a 3D watch displaying 2026",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [shareImage],
  },
};

// tells search engines and AI assistants who the site is about; a data block, so the CSP does not apply
const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: GAME_CONTACT.name,
  url: "https://www.louiszhang.app",
  jobTitle: "Mechanical engineering student",
  description,
  affiliation: { "@type": "CollegeOrUniversity", name: "Polytechnique Montréal" },
  sameAs: [GAME_CONTACT.linkedin, GAME_CONTACT.github],
};

export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd).replace(/</g, "\\u003c") }} />
      <DeviceEcosystem />
    </>
  );
}
