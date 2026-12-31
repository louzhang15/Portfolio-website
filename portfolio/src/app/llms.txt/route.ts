import { activeProjects, internships, sideProjects, type PortfolioItem } from "@/lib/portfolio";
import { GAME_CONTACT } from "@/data/gameContact";

const SITE = "https://www.louiszhang.app";

export const dynamic = "force-static";

const line = (item: PortfolioItem) => `- [${item.title}](${SITE}/portfolio/${item.slug}): ${item.subtitle}`;

/** Plain-text summary for AI assistants, which already send visitors here. */
export function GET() {
  const body = [
    `# ${GAME_CONTACT.name}`,
    "",
    "> Mechanical engineering student at Polytechnique Montréal. Hardware, software and internships at Tesla, Lockheed Martin and the City of Montréal. " +
      `${GAME_CONTACT.availability}.`,
    "",
    "## Internships",
    ...internships.filter((item) => item.status === "active").map(line),
    "",
    "## Projects",
    ...activeProjects.map(line),
    "",
    "## Side projects",
    ...sideProjects.map(line),
    "",
    "## Contact",
    `- Email: ${GAME_CONTACT.email}`,
    `- [LinkedIn](${GAME_CONTACT.linkedin})`,
    `- [GitHub](${GAME_CONTACT.github})`,
    `- [Portfolio PDF](${SITE}/media/portfolio-pages/portfolio.pdf)`,
    "",
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
