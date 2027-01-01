import { projects, sideProjects, type PortfolioItem } from "@/lib/portfolio";
import { DRAGON_HERO } from "@/components/portfolio/deepDives/dragon-robot-build";

/**
 * Prototype-only project grouping. Lives here (not portfolio.json) so the live site's data stays untouched.
 */
export const GROUPS = ["Hardware & robotics", "Software & AI", "Side projects"] as const;
export type Group = (typeof GROUPS)[number];

export type ProjectItem = PortfolioItem & {
  group: Group;
  /** drawn visual for projects without a screenshot */
  visual?: "lane" | "latex";
};

export const LUNAR_PROJECT_SLUG = "lunar-transport-system";
export const LUNAR_PROJECT_HREF = `/portfolio/${LUNAR_PROJECT_SLUG}`;

// Hardware leads: most target roles are hardware, robotics and manufacturing.
const groupById: Record<string, Group> = {
  "P-1": "Hardware & robotics",
  "P-15": "Hardware & robotics",
  "P-5": "Hardware & robotics",
  "P-3": "Hardware & robotics",
  "P-4": "Hardware & robotics",
  "P-2": "Hardware & robotics",
  "P-14": "Software & AI",
  "P-11": "Software & AI",
  "P-9": "Software & AI",
  "P-12": "Software & AI",
  "P-13": "Software & AI",
};

/** Real project photos where they exist, instead of a page of the PDF deck (prototype only). */
const thumbnailById: Record<string, string> = {
  "P-1": "/media/csa/prototype-overview.jpg",
  "P-3": "/media/robohacks/robot-held.jpg",
  "P-15": DRAGON_HERO,
  "P-5": "/media/nursie/mmwave-radar.webp",
  "P-4": "/media/resq-link/cutaway.jpg", // CAD cutaway from the drawings PDF, not the generated mock-up
};

/**
 * "1,498.5 g weighed" is value "1,498.5 g" and caption "weighed": a unit or ordinal word stays with its number.
 * A phrase like "No cameras" stays whole, with no caption.
 */
export const splitMetric = (m: string) => {
  const u = /^(\S*\d\S*(?: (?:mm|cm|m|km|s|ms|h|hour|hours|kg|g|N|kN|MPa|Hz|kHz|V|W|place)\b)?),? (.+)$/.exec(m);
  return u ? { value: u[1], caption: u[2] } : { value: m, caption: "" };
};

/** A real photo of the project, when one exists (case study pages lead with it). */
export const photoFor = (id: string): string | undefined => thumbnailById[id];

/**
 * Focal point (CSS object-position) for photos and renders cropped to the 16/10 frame; anything not listed is centred.
 * Reforestation Robot: a portrait shot whose top half is legs, so the frame sits on the breadboard and dispenser.
 * The CRM dashboard is pinned top-left so its sidebar and stats stay in frame.
 */
export const FOCUS: Record<string, string> = {
  "P-1": "50% 30%",
  "P-3": "50% 62%",
  "P-5": "50% 60%",
  "P-9": "0% 0%",
  "P-11": "50% 50%",
};

/** Technical drawings: shown whole on white, never cropped like a photo. */
export const DRAWINGS = new Set(["P-2", "P-4"]);

/** Preserve the full frame of screenshots and workflow diagrams; photos run edge to edge. */
export const CONTAINED_PREVIEWS = new Set(["P-9", "P-11", "P-12", "P-13", "P-14"]);

/** Within each group: strongest engineering first, wins ahead of the rest, then newest first. */
const order = ["P-15", "P-1", "P-5", "P-3", "P-4", "P-2", "P-14", "P-11", "P-9", "P-12", "P-13"];

const visualById: Record<string, ProjectItem["visual"]> = { "S-1": "lane", "S-2": "latex" };
const sideItems: ProjectItem[] = sideProjects.map((p) => ({ ...p, group: "Side projects", visual: visualById[p.id] }));

export const allProjects: ProjectItem[] = [
  ...order
    .map((id) => projects.find((p) => p.id === id))
    .filter((p): p is PortfolioItem => Boolean(p))
    .map((p) => ({ ...p, group: groupById[p.id], image: thumbnailById[p.id] ?? p.image })),
  ...sideItems,
];

/** Hackathon results, from the project data already on the site. */
export const WINS: { event: string; prize: string; sponsor?: string; project: string; slug: string; image?: string; date: string }[] = [
  { event: "HackHarvard 2026", prize: "1st place, Best Data-Driven Agent", sponsor: "Chalk Prize", project: "Trace", slug: "trace", date: "Oct. 2026" },
  { event: "ConUHacks X", prize: "Best Use of ElevenLabs", project: "Nursie", slug: "nursie", image: "/media/nursie/mmwave-radar.webp", date: "Jan. 2026" },
  { event: "RoboHacks 2025", prize: "Unexpected Expedition Award", sponsor: "5th overall", project: "Reforestation Robot", slug: "reforestation-robot", date: "Feb. 2025" },
];

/** Other hackathon builds (the CRM tool is listed under Accenture instead). Logos from each event's own site, or from Louis. */
/** `logoBg`: the tile colour behind the logo (dark for light logos, light for dark ones); `bleed`: the logo fills the tile */
export const ALSO_COMPETED: { event: string; project: string; slug: string; date: string; thumbnail?: string; logo?: string; logoBg?: string; bleed?: boolean }[] = [
  { event: "McHacks 13", project: "MechPrep", slug: "mechprep", date: "Jan. 2026", logo: "/logo/mchacks.png" },
  { event: "UpStart 2026", project: "ResQ-Link", slug: "resq-link", date: "Feb. 2026", logo: "/logo/upstart.png", logoBg: "#19223f", bleed: true },
  { event: "UdeMHacks", project: "LazyCare", slug: "lazycare", date: "Mar. 2025", thumbnail: "/logo/lazycare.png", logo: "/logo/udemhacks.png", logoBg: "#000000", bleed: true },
  { event: "BrébeufHx", project: "Interview Assistant", slug: "interview-assistant", date: "Jan. 2024", logo: "/logo/brebeufhx.png" },
];

/**
 * Beyond the wins: from Louis's LinkedIn education entry and his own notes; /game shows the same facts.
 * `logo` is a mark from each organisation's own site; `href` links an entry to its case study.
 */
export type Recognition = {
  /** the role, or the award's name */
  title: string;
  org: string;
  /** date, or the amount for a scholarship */
  meta?: string;
  /** one short sentence on the role */
  detail?: string;
  logo: string;
  logoBg?: string;
  href?: string;
};

/** most recent first */
export const COMMUNITY: Recognition[] = [
  {
    title: "Hackathon judge",
    org: "Hack Découverte by HackConcordia",
    meta: "Nov. 2026",
    detail: "A hackathon for CEGEP and high school students.",
    logo: "/logo/hackconcordia.png",
    logoBg: "#000000",
  },
  {
    title: "Guest speaker",
    org: "SCS Concordia",
    meta: "Oct. 2026",
    detail: "Spoke to 100 students about landing tech internships.",
    logo: "/logo/scs-concordia.png",
  },
  {
    title: "Hackathon judge",
    org: "MPC Hacks",
    meta: "May 2026",
    detail: "Evaluated student teams' projects and demos.",
    logo: "/logo/mpc-hacks.png",
  },
  {
    title: "Apprentice, Accent on the Community",
    org: "Accenture",
    meta: "Jan.–Apr. 2026",
    detail: "Pro-bono consulting under NDA. Our student team identified key market segments, scored nine revenue ideas and built a CRM outreach tool for a community of agriculture startups.",
    logo: "/logo/accenture.png",
    href: "/portfolio/crm-outreach-tool",
  },
  {
    title: "VP Events",
    org: "Google Developer Group on Campus, Polytechnique Montréal",
    meta: "Jan.–Apr. 2026",
    detail: "I planned and ran the chapter's events for students.",
    logo: "/logo/gdg.png",
  },
];

export const SCHOLARSHIPS: Recognition[] = [
  {
    title: "Bourse Perspective Québec",
    org: "Government of Québec",
    meta: "$20,000",
    detail: "For students in engineering and other priority fields.",
    logo: "/logo/quebec.png",
  },
  {
    title: "Lina & Jean-Guy Gaudreault Perseverance Scholarship",
    org: "Polytechnique Montréal",
    meta: "$2,500",
    logo: "/logo/polytechnique.png",
  },
];

/**
 * Design decisions and what each one bought, from each project's own write-up (portfolio.json, the CSA PDF pages,
 * the repos). The first one shows on the homepage; the case study lists them all.
 */
export type Tradeoff = { choice: string; why: string };
export const TRADEOFFS: Record<string, Tradeoff[]> = {
  "P-1": [
    { choice: "A telescoping tube instead of a rover or a zipline.", why: "All five teams scored the concepts, and the tube won: 251 of 350 points (rover 206, zipline 197). Its fixed, enclosed path keeps lunar dust off the produce." },
    { choice: "Two sliding sections: 3 m deployed, 1.6 m stowed.", why: "Launch volume drops from 0.65 to 0.38 m³, at the cost of a sliding joint that needs special machining." },
    { choice: "Aluminium 6061 instead of the titanium shown at the critical design review.", why: "Cheaper and easier to weld, and it takes 210 MJ/kg to make against 690 MJ/kg for titanium." },
    { choice: "A 1 cm aluminium wall with 1 cm of multilayer insulation.", why: "It met the thermal team's request but brought the total to 185 kg; the report proposes a 0.5 cm wall for about 95 kg." },
    { choice: "A wood and PLA bench prototype.", why: "The $216.64 mock-up checked wheel clearance and held the bench loads with no visible deformation." },
  ],
  "P-15": [
    { choice: "The omnidirectional concept over the two other finalists.", why: "It scored 75 of 100 against 60 and 53, and no criterion at 0%. The egg bonus only counts after a perfect run, so consistency counted most." },
    { choice: "4 driven wheels instead of 2 wheels and 2 ball casters.", why: "In the rotation lab, driving all 4 wheels turned the robot 1.8 times faster at full load." },
    { choice: "A laser-cut plywood box instead of the MDF plate.", why: "The base plate went from 468 g to 168 g, freeing 300 g (20% of the limit) for the mechanisms and batteries." },
    { choice: "One bubble module with a single motor.", why: "It replaced a fan, a pump and a servo: one actuator instead of three." },
    { choice: "Two LiPo cells behind three XL6009 converters.", why: "They give steady 9 V, 5.5 V and 5 V rails as the cells drain, at the cost of a lower battery factor in the score (E = 1.5 instead of 2)." },
  ],
  "P-2": [
    { choice: "9 piston assemblies held by one retaining plate and centred by a spherical nut.", why: "The pistons and slipper pads stay aligned with a single retaining part." },
    { choice: "A full exploded-view drawing with a numbered parts list.", why: "Each of the 21 parts can be found and ordered from one sheet." },
  ],
  "P-3": [
    { choice: "Cardboard chassis, plastic bottles and a paper seed dispenser.", why: "Recycled materials kept the build cheap and fast enough to finish in 24 hours." },
    { choice: "On/off steering from two IR sensors.", why: "Four sensor cases map straight to four motor commands, simple enough to write and debug in 24 hours." },
    { choice: "Breadboard wiring.", why: "Circuits could change during the competition without soldering." },
  ],
  "P-4": [
    { choice: "Passive NFC with an inductive copper coil, no battery.", why: "The bracelet never needs charging; a reader must be close to read it." },
    { choice: "Proposed offline mesh sync.", why: "The goal was to pass triage records to the hospital when cellular service fails." },
    { choice: "Medical-grade silicone band with an overmolded seal, designed for IP68.", why: "The seal targets resistance to water and dust." },
    { choice: "3D-printed pilot units with hand-assembled PCBs, injection molding later.", why: "The pitch estimated about $125 per pilot unit and set a $0.30 manufacturing cost target after molding." },
  ],
  "P-5": [
    { choice: "mmWave radar and a floor vibration sensor, no cameras.", why: "The prototype tracked movement and impacts without filming residents. The alert demo used ElevenLabs for voice checks and Twilio for calls to staff." },
    { choice: "Either sensor can raise the confidence of a submitted fall event.", why: "The demo could score events from either signal. Connecting radar detections directly to staff alerts was unfinished." },
    { choice: "Raw values from the ESP32s, logic in the backend.", why: "The boards stay simple and thresholds change without reflashing firmware." },
    { choice: "Confidence scoring on every event.", why: "The backend uses a confidence score to decide how to handle submitted fall events." },
  ],
  "P-14": [
    { choice: "Warnings address by address instead of whole evacuation zones.", why: "Each home gets its own hours-until-arrival estimate from distance, wind and local sensitivity." },
    { choice: "Data refreshed every 15 minutes.", why: "NASA fire detections, NWS warnings and NOAA advisories stay current without constant polling." },
    { choice: "The router says when no safe route exists.", why: "People are told the truth instead of being sent down a blocked road." },
  ],
  "P-9": [
    { choice: "Free tiers only.", why: "The tool runs for about $0 a month, which suits a community of startups." },
    { choice: "Google Sheets sync for the pipeline.", why: "Every contact's stage stays in a sheet in real time." },
  ],
  "P-11": [
    { choice: "A J58 engine model from Fusion 360 and Blender inside the web app.", why: "Students turn the parts in 3D instead of reading about them." },
  ],
  "P-12": [
    { choice: "TinyLlama 1.1B instead of a large general LLM.", why: "A 1.1B model runs on a laptop; a fine-tune on 100 health Q&A rows was trialled to sharpen its answers." },
    { choice: "Model in its own Python FastAPI service behind Node.js middleware.", why: "The Python model and the web app run as separate services." },
  ],
  "P-13": [
    { choice: "Spoken questions and spoken answers.", why: "Students practise answering out loud, as in an interview, instead of typing." },
  ],
  "S-1": [
    { choice: "Gmail sync through OAuth.", why: "Application and rejection emails update each status without manual entry." },
  ],
  "S-2": [
    { choice: "Nothing is stored.", why: "Resumes are processed and returned, so no personal file stays on the server." },
  ],
};

/**
 * One or two sentences per project card: what it does and the hardest part, with a number from the sources.
 * Shown in place of the auto summary on the homepage.
 */
export const HOOKS: Record<string, string> = {
  "P-1": "For the Canadian Space Agency's LEAP program: a wagon on rails carries fresh produce through a 3 m telescoping tube, from a lunar greenhouse to a habitat. Concept scores: tube 251, rover 206, zipline 197.",
  "P-15": "An interactive robotic dragon for the children at Le Phare, a pediatric palliative care home in Montréal. A plywood box on 4 driven wheels that blows bubbles, turns to face a child and flaps its wings, at 1,498.5 g of a 1,500 g limit.",
  "P-5": "Spots a fall in a care-home room with no camera, using mmWave radar and a floor vibration sensor. In a scripted test, the detector flagged a simulated fall 0.3 s after it began.",
  "P-3": "A robot built in 24 hours from cardboard and bottles that follows a black line and plants seeds. A colour reading stops the motors and turns a folded-paper dispenser.",
  "P-4": "A battery-free triage bracelet concept with a $1.50 target price. The SmartTriage mockup shows how staff could map and update triage tags.",
  "P-2": "An axial piston pump modelled part by part in CATIA: 9 pistons with slipper pads, one retaining plate and a spherical nut, in a 21-part exploded drawing.",
  "P-14": "Warns each home before a wildfire or storm surge reaches it, instead of whole zones. Replays of the Eaton and Palisades fires warned every destroyed home a median of 8.7 hours ahead.",
  "P-9": "Runs outreach for a community of agriculture startups: Gemini drafts each email, bookings land in a Google Sheet, and it runs on free tiers for about $0 a month.",
  "P-11": "Interview prep for mechanical engineers built around a J58 engine model you can turn in 3D, with an AI that asks and scores technical questions.",
  "P-12": "A health assistant split into three services, with a 1.1B TinyLlama model answering behind a Next.js chat that keeps your history.",
  "P-13": "Asks technical interview questions out loud, transcribes the spoken answer with Whisper, and has GPT-3.5 score it and pick the next question.",
  "S-1": "A Chrome extension that tracks internship applications through 8 statuses and syncs application and rejection emails from Gmail.",
  "S-2": "Upload a resume as a PDF or Word file and get back a compiled LaTeX PDF and its .tex source, with nothing stored.",
};
