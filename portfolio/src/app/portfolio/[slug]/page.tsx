import { notFound } from "next/navigation";
import {
  allPortfolioItems,
  getPortfolioItemBySlug,
  getRelatedPortfolioItems,
} from "@/lib/portfolio";
import ProjectCaseStudy from "@/components/portfolio/ProjectCaseStudy";

type PageProps = {
  params: Promise<{ slug: string }>;
};

/** Only the known projects exist: an unknown slug is a real 404, not a 200 that renders the not-found page. */
export const dynamicParams = false;

export function generateStaticParams() {
  return allPortfolioItems.map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({ params }: PageProps) {
  const { slug } = await params;
  const item = getPortfolioItemBySlug(slug);

  if (!item) return { title: "Portfolio Item" };

  const ogImage = item.image ?? "/og-home.png";
  const text = item.details.replace(/\s+/g, " ").trim();
  // link previews show about 155 characters: cut at a word, never mid-word
  const description = text.length <= 155 ? text : `${text.slice(0, 154).replace(/\s+\S*$/, "").replace(/[,;:.]$/, "")}…`;
  return {
    title: item.title, // the root layout's template appends " | Louis Zhang"
    description: description,
    openGraph: {
      title: item.title,
      description: description,
      images: [{ url: ogImage, alt: item.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: item.title,
      description: description,
      images: [ogImage],
    },
  };
}

export default async function PortfolioDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const item = getPortfolioItemBySlug(slug);

  if (!item) notFound();

  const related = getRelatedPortfolioItems(item);

  return <ProjectCaseStudy item={item} related={related} />;
}
