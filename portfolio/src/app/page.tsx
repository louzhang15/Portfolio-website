import type { Metadata } from "next";
import DeviceEcosystem from "@/components/prototype/DeviceEcosystem";

const title = "Louis Zhang · Mechanical engineering portfolio";
const description =
  "Louis Zhang, Mechanical Engineering Student at Polytechnique Montréal. Hardware, software and internships at Tesla, Lockheed Martin and the City of Montréal. Open to 2027 internship opportunities.";

const shareImage = "/og-engineering-portfolio.jpg";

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
        alt: "Louis Zhang's mechanical engineering portfolio alongside a 3D watch render",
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

export default function Home() {
  return <DeviceEcosystem />;
}
