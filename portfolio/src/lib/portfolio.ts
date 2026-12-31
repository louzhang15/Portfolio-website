import { GAME_CONTACT } from "@/data/gameContact";
import data from "@/data/portfolio.json";
import { DRAGON_HERO } from "@/components/portfolio/deepDives/dragon-robot-build";

const SECTOR_DISPLAY: Record<string, string> = {
  "Internship Shores": "Internships",
  "Aero Atoll": "Mechanical",
  "Robotics & IoT": "Robotics & Electronics",
  "Code Cove": "Software",
};

export type PortfolioItem = {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  sector: string;
  displaySector: string;
  status: "active" | "locked";
  emoji: string;
  skills: string[];
  details: string;
  github: string | null;
  demo: string | null;
  image: string | null;
  gallery: string[];
  documents: { label: string; href: string; download?: boolean }[];
  links: { label: string; href: string; kind?: "demo" | "github" | "document" | "media" }[];
  metrics: string[];
  accent: string;
  date: string;
  sortOrder: number;
};

type RawPortfolioItem = Omit<PortfolioItem, "slug" | "gallery" | "documents" | "metrics" | "accent" | "date" | "sortOrder">;

export const fullPortfolioPageTitles = [
  "Profile and skills",
  "Interactive Robot",
  "Interactive Robot, design decisions",
  "Interactive Robot, CAD and fabrication",
  "Interactive Robot, calculations and tests",
  "Interactive Robot, wiring and firmware",
  "Interactive Robot, electrical architecture",
  "Lunar Transport System",
  "Lunar Transport System, structural checks and tube wall",
  "Lunar Transport System, integration and prototype",
  "Lunar Transport System, design decisions",
  "Lunar Transport System, rail analysis and bench tests",
  "Nursie, AI nurse assistant",
  "Nursie, alert pipeline and outcomes",
  "Autonomous reforestation robot",
] as const;

/** PDF sections that have a case study on the site: [title prefix, link label, slug]. */
const pageCaseStudies = [
  ["Interactive Robot", "Interactive Robot", "dragon-robot"],
  ["Lunar Transport System", "Lunar", "lunar-transport-system"],
  ["Nursie", "Nursie", "nursie"],
  ["Autonomous reforestation robot", "Reforestation Robot", "reforestation-robot"],
] as const;

/** The case study behind a PDF page (0-based index). The profile page has none. */
export function portfolioPageCaseStudy(index: number) {
  const title: string = fullPortfolioPageTitles[index] ?? "";
  const hit = pageCaseStudies.find(([prefix]) => title.startsWith(prefix));
  return hit ? { label: `${hit[1]} case study`, href: `/portfolio/${hit[2]}` } : null;
}

export const fullPortfolioPages = fullPortfolioPageTitles.map(
  (_, index) => `/media/portfolio-pages/full/page-${String(index + 1).padStart(2, "0")}.jpg`,
);

export const fullPortfolioDocument = {
  label: "Louis Zhang - Portfolio",
  href: "/media/portfolio-pages/Louis%20Zhang%20-%20Portfolio.pdf",
  downloadName: "Louis Zhang - Portfolio.pdf",
};

export const portfolioPdfPage = (pageNumber: number) => `${fullPortfolioDocument.href}#page=${pageNumber}&view=Fit`;

// Resolve by title so the links follow their sections when the deck is reordered.
function portfolioSection(title: (typeof fullPortfolioPageTitles)[number]) {
  const page = fullPortfolioPageTitles.indexOf(title) + 1;
  return { label: `Louis Zhang - Portfolio (PDF, page ${page})`, href: portfolioPdfPage(page) };
}

const slugById: Record<string, string> = {
  "I-4": "city-of-montreal",
  "I-2": "lockheed-martin",
  "I-1": "tesla",
  "P-1": "lunar-transport-system",
  "P-2": "axial-piston-pump",
  "P-3": "reforestation-robot",
  "P-4": "resq-link",
  "P-5": "nursie",
  "P-9": "crm-outreach-tool",
  "P-11": "mechprep",
  "P-12": "lazycare",
  "P-13": "interview-assistant",
  "P-14": "trace",
  "P-15": "dragon-robot",
};

const hiddenSkillItemIds = new Set();

const mediaById: Record<
  string,
  Partial<
    Pick<
      PortfolioItem,
      "image" | "gallery" | "documents" | "links" | "metrics" | "accent" | "emoji" | "date" | "sortOrder"
    >
  >
> = {
  "I-4": { accent: "#178f9a", emoji: "Water", date: "May–Aug. 2025", sortOrder: 3 },
  "I-2": { accent: "#1f4f99", emoji: "Aero", date: "Jan.–Apr. 2026", sortOrder: 2 },
  "I-1": { accent: "#d3222a", emoji: "Cell", date: "June–Aug. 2026", sortOrder: 1 },
  "P-1": {
    image: "/media/csa/prototype-overview.jpg",
    documents: [portfolioSection("Lunar Transport System")],
    links: [
      {
        label: "Watch the transport demo",
        href: "https://drive.google.com/file/d/1LqyUNpBNplhUWHvme9c3FFQbZeqPtogA/view",
        kind: "demo",
      },
      {
        label: "Watch the rail conductivity test",
        href: "https://drive.google.com/file/d/1MfcSRCp3KfwCHt7k4i1-HAdao1aqbfDb/view",
        kind: "demo",
      },
    ],
    metrics: ["Led a team of 7 engineering students", "Concept scores: tube 251, rover 206, zipline 197", "42% smaller when packed for launch", "Prototype wheel gap 1.90\u00a0mm, inside the 2\u00a0mm target"],
    accent: "#1b6fff",
    emoji: "Moon",
  },
  "P-2": {
    image: "/media/axial-piston-pump/exploded-drawing.jpg",
    gallery: ["/media/axial-piston-pump/exploded-drawing.jpg"],
    metrics: ["9 piston assemblies", "Full exploded drawing"],
    accent: "#a15c18",
    emoji: "CAD",
  },
  "P-3": {
    image: "/media/robohacks/robot-held.jpg",
    gallery: ["/media/robohacks/robot-held.jpg", "/media/robohacks/robot-top.jpg"],
    documents: [portfolioSection("Autonomous reforestation robot")],
    metrics: ["24-hour build", "5th overall", "Autonomous line following"],
    accent: "#4f9d32",
    emoji: "Robot",
  },
  "P-4": {
    image: "/media/resq-link/cutaway.jpg",
    gallery: ["/media/resq-link/cutaway.jpg"],
    documents: [
      { label: "Pitch deck", href: "/media/resq-link/pitch-deck.pdf" },
      { label: "Drawings", href: "/media/resq-link/drawings-dashboard.pdf" },
      { label: "Business model", href: "/media/resq-link/business-model-canvas.pdf" },
    ],
    metrics: ["Passive NFC", "IP68 design target", "$1.50 hardware target", "Proposed offline mesh sync"],
    accent: "#c73655",
    emoji: "Rescue",
  },
  "P-5": {
    image: "/media/nursie/deep/dashboard-alert.webp",
    gallery: ["/media/nursie/mmwave-radar.webp", "/media/nursie/door-node.webp", "/media/nursie/vibration-node.webp"],
    documents: [portfolioSection("Nursie, AI nurse assistant")],
    metrics: ["No cameras", "8.4 cm radar range resolution", "0.3 s detector trigger, scripted test", "Best Use of ElevenLabs"],
    accent: "#7b4fd6",
    emoji: "Care",
  },
  "P-15": {
    image: DRAGON_HERO,
    // the finished-robot photos already show in the timeline's last stage, so no separate gallery
    gallery: [],
    links: [{ label: "Watch the test video", href: "https://youtube.com/shorts/owFSyaaGRc8", kind: "media" }],
    documents: [
      portfolioSection("Interactive Robot"),
      { label: "Spec booklet (PDF, in French)", href: "/media/dragon/dragon-robot-spec-booklet.pdf", download: true },
    ],
    date: "Aug.–Dec. 2026",
    metrics: ["1,498.5 g weighed, limit 1,500 g", "$311.23 of the $400 budget", "375 points measured off the track", "4 functions shown in the filmed test"],
    accent: "#b4532a",
    emoji: "Dragon",
  },
  "P-9": {
    image: "/media/crm/dashboard.webp",
    gallery: ["/media/crm/dashboard.webp"],
    metrics: ["3 audience segments", "Gemini email generation", "Google Sheets sync", "~$0/month"],
    accent: "#0f766e",
    emoji: "CRM",
  },
  "P-11": {
    image: "/media/mechprep/landing.webp",
    gallery: ["/media/mechprep/landing.webp"],
    metrics: ["Interactive CAD models", "AI question evaluation", "Mechanical interview prep"],
    accent: "#5865f2",
    emoji: "Prep",
  },
  "P-12": {
    image: "/media/diagrams/lazycare.webp",
    gallery: ["/media/diagrams/lazycare.webp"],
    metrics: ["FastAPI service", "TinyLlama 1.1B", "Conversation history"],
    accent: "#2f855a",
    emoji: "AI",
  },
  "P-13": {
    image: "/media/diagrams/interview-assistant.webp",
    gallery: ["/media/diagrams/interview-assistant.webp"],
    metrics: ["Voice interface", "NLP evaluation", "Team of 3"],
    accent: "#b45309",
    emoji: "Voice",
  },
  "P-14": {
    image: "/media/trace/eaton-fire.webp",
    gallery: [
      "/media/trace/eaton-fire.webp",
      "/media/trace/palisades-fire.webp",
      "/media/trace/matthew-surge.webp",
      "/media/trace/sandy-surge.webp",
      "/media/trace/landing.jpg",
    ],
    links: [
      { label: "Devpost", href: "https://devpost.com/software/trace-ory60i", kind: "demo" },
      { label: "Eaton Fire simulation", href: "https://youtu.be/hJ-Hdr_mjXo", kind: "media" },
    ],
    metrics: ["1st place, Chalk Prize", "8.7 h median warning", "92% flood-free routes", "85% burn-area match"],
    accent: "#e8590c",
    emoji: "Fire",
  },
};

const repairs: [string | RegExp, string][] = [
  [/Â·/g, "·"],
  [/â€“/g, "–"],
  [/â€”/g, "—"],
  [/â€™/g, "'"],
  [/Ã©/g, "é"],
  [/Ã˜/g, "Ø"],
  [/Ã—/g, "x"],
  [/ðŸ†/g, "Winner"],
  [/ðŸŒ•/g, "Moon"],
  [/ðŸŒ±/g, "Robot"],
  [/âš™ï¸/g, "CAD"],
  [/ðŸ”§/g, "Tools"],
  [/ðŸ¥/g, "Rescue"],
  [/ðŸ’Š/g, "Health"],
  [/ðŸŽ¤/g, "Voice"],
  [/ðŸ¤–/g, "AI"],
  [/ðŸ’§/g, "Water"],
  [/âœˆï¸/g, "Aero"],
  [/âš¡/g, "Cell"],
  [/Montreal0s/g, "Montreal's"],
];

const clean = (value: string) =>
  repairs.reduce((text, [from, to]) => text.replace(from, to), value);

const hydrate = (item: RawPortfolioItem): PortfolioItem => {
  const media = mediaById[item.id] ?? {};

  const cleanSector = clean(item.sector);
  const demoLabel = item.demo?.startsWith("https://devpost.com/")
    ? "Devpost"
    : item.demo?.startsWith("https://www.youtube.com/")
      ? "Watch demo"
      : "View demo";
  return {
    ...item,
    slug: slugById[item.id] ?? item.id.toLowerCase(),
    title: clean(item.title),
    subtitle: clean(item.subtitle),
    sector: cleanSector,
    displaySector: SECTOR_DISPLAY[cleanSector] ?? cleanSector,
    emoji: media.emoji ?? clean(item.emoji),
    skills: hiddenSkillItemIds.has(item.id) ? [] : item.skills.map(clean),
    details: clean(item.details),
    image: media.image ?? item.image,
    gallery: media.gallery ?? (media.image ? [media.image] : item.image ? [item.image] : []),
    documents: media.documents ?? [],
    links: [
      ...(media.links ?? []),
      ...(item.demo ? [{ label: demoLabel, href: item.demo, kind: "demo" as const }] : []),
      ...(item.github ? [{ label: item.github === GAME_CONTACT.github ? "GitHub profile" : "GitHub", href: item.github, kind: "github" as const }] : []),
    ],
    metrics: media.metrics ?? [],
    accent: media.accent ?? "#00656f",
    date: media.date ?? "",
    sortOrder: media.sortOrder ?? 99,
  };
};

export const internships: PortfolioItem[] = (data.internships as RawPortfolioItem[])
  .map(hydrate)
  .sort((a, b) => a.sortOrder - b.sortOrder);

const rawProjects = [
  ...(data.aerospace as RawPortfolioItem[]),
  ...(data.robotics as RawPortfolioItem[]),
  ...(data.software as RawPortfolioItem[]),
].filter((p) => p.status === "active");

export const activeProjects: PortfolioItem[] = rawProjects.map(hydrate);
export const projects = activeProjects;
export const featuredProjects: PortfolioItem[] = activeProjects.slice(0, 5);

const side = (item: Pick<PortfolioItem, "id" | "slug" | "title" | "subtitle" | "details" | "skills" | "metrics" | "github">): PortfolioItem => ({
  status: "active",
  emoji: "",
  demo: null,
  image: null,
  gallery: [],
  documents: [],
  links: item.github ? [{ label: "GitHub", href: item.github, kind: "github" }] : [],
  accent: "var(--accent)",
  sortOrder: 99,
  sector: "Side projects",
  displaySector: "Software",
  date: "May 2026",
  ...item,
});

/** Side projects: not in portfolio.json, so /game and the older pages leave them out. Facts from each repo. */
export const sideProjects: PortfolioItem[] = [
  side({
    id: "S-1",
    slug: "lane",
    title: "Lane",
    subtitle: "Chrome extension",
    details:
      "A Chrome extension for keeping internship applications organised across recruitment cycles. It syncs application and rejection emails from Gmail, moves each application through eight statuses from Saved to Offer, shows the whole pipeline as a Sankey chart, and exports any cycle to CSV.",
    skills: ["React", "TypeScript", "Vite", "Recharts", "Chrome MV3", "Gmail OAuth"],
    metrics: ["8 application statuses", "Gmail auto-sync", "CSV import and export"],
    github: "https://github.com/louzhang15/Job-Application-Status-Chrome-Extension",
  }),
  side({
    id: "S-2",
    slug: "latexify-resume",
    title: "LaTeXify Resume",
    subtitle: "Web app",
    details:
      "Upload a resume as a PDF or Word file and get it back in Jake's LaTeX template. A FastAPI backend extracts the text, structures it with Gemini, then renders and compiles the LaTeX into a PDF plus the .tex source. Nothing is stored.",
    skills: ["Python", "FastAPI", "Gemini API", "LaTeX", "Jinja", "Next.js", "Docker"],
    metrics: ["2 input formats (PDF, DOCX)", "2 outputs (PDF and .tex)", "0 files stored"],
    github: "https://github.com/louzhang15/Latex---resume-converter",
  }),
];

export const allPortfolioItems: PortfolioItem[] = [...activeProjects, ...sideProjects, ...internships].filter(
  (item) => item.status === "active"
);

export const getPortfolioItemBySlug = (slug: string) =>
  allPortfolioItems.find((item) => item.slug === slug);

export const getRelatedPortfolioItems = (item: PortfolioItem) =>
  allPortfolioItems
    .filter((candidate) => candidate.slug !== item.slug && candidate.sector === item.sector)
    .slice(0, 3);
