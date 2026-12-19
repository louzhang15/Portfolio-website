import { projectRegion, type MapRegion } from "./journeyMapGeo";

export type { MapRegion };
export type MapFilter = "All" | "Internships" | "Hackathons" | "Community";
export type MapMilestoneCategory = Exclude<MapFilter, "All">;

export type LogoSpec =
  | { kind: "image"; src: string; alt: string; bg?: string; bleed?: boolean }
  | { kind: "harvard-crest"; alt: string; bg?: string };

export type MapMilestone = {
  id: string;
  title: string;
  role: string;
  date: string;
  shortDate: string;
  sortKey: string;
  year: number;
  category: MapMilestoneCategory;
  detail: string;
  href?: string;
  logo: LogoSpec;
  previewImage?: string;
  highlight?: string;
};

export type MapPin = {
  id: string;
  region: MapRegion;
  name: string;
  shortName: string;
  dateRange: string;
  locationLabel: string;
  coordsLabel: string;
  distanceNote?: string;
  lat: number;
  lon: number;
  /** Projected SVG coordinate (0..1000, 0..560). Slightly nudged only where dense pins would collide at 1× zoom. */
  x: number;
  y: number;
  labelSide: "top" | "bottom" | "left" | "right";
  zoomToRegion?: MapRegion;
  logo: LogoSpec;
  /** Secondary logos shown in the stacked Montréal cluster badge on the North America overview. */
  clusterLogos?: LogoSpec[];
  milestones: MapMilestone[];
};

const makePin = (
  region: MapRegion,
  pin: Omit<MapPin, "region" | "x" | "y"> & { nudgeX?: number; nudgeY?: number }
): MapPin => {
  const [px, py] = projectRegion(region, pin.lon, pin.lat);
  const { nudgeX = 0, nudgeY = 0, ...rest } = pin;
  return {
    ...rest,
    region,
    x: Math.round((px + nudgeX) * 10) / 10,
    y: Math.round((py + nudgeY) * 10) / 10,
  };
};

// Shared verified same-origin logo specs (public/logo/*)
export const LOGOS = {
  tesla: { kind: "image", src: "/logo/tesla.jpg", alt: "Tesla", bg: "#e31937", bleed: true },
  lockheed: { kind: "image", src: "/logo/lockheed-star.png", alt: "Lockheed Martin", bg: "#112142", bleed: true },
  cityMtl: { kind: "image", src: "/logo/city-of-montreal.gif", alt: "City of Montréal", bg: "#e60000", bleed: true },
  accenture: { kind: "image", src: "/logo/accenture-mark.png", alt: "Accenture", bg: "#ffffff" },
  poly: { kind: "image", src: "/logo/polytechnique-mark.png", alt: "Polytechnique Montréal", bg: "#ffffff" },
  upstart: { kind: "image", src: "/logo/upstart.png", alt: "UpStart", bg: "#19223f", bleed: true },
  gdg: { kind: "image", src: "/logo/gdg.png", alt: "Google Developer Group", bg: "#ffffff" },
  quebec: { kind: "image", src: "/logo/quebec-mark.png", alt: "Government of Québec", bg: "#ffffff" },
  hackConcordia: { kind: "image", src: "/logo/hackconcordia.png", alt: "HackConcordia", bg: "#111111" },
  scs: { kind: "image", src: "/logo/scs-concordia.png", alt: "SCS Concordia", bg: "#ffffff" },
  mchacks: { kind: "image", src: "/logo/mchacks.png", alt: "McHacks", bg: "#ffffff" },
  udemhacks: { kind: "image", src: "/logo/udemhacks.png", alt: "UdeMHacks", bg: "#000000", bleed: true },
  brebeuf: { kind: "image", src: "/logo/brebeufhx.png", alt: "BrébeufHx", bg: "#ffffff" },
  mpc: { kind: "image", src: "/logo/mpc-hacks.png", alt: "MPC Hacks", bg: "#ffffff" },
  harvard: { kind: "harvard-crest", alt: "Harvard University", bg: "#a51c30" },
} as const satisfies Record<string, LogoSpec>;

export const REGION_META: Record<
  MapRegion,
  { label: string; shortLabel: string; subtitle: string; scaleNote: string; focusX: number; focusY: number }
> = {
  na: {
    label: "North America",
    shortLabel: "North America",
    subtitle: "3 hubs · 2024 – 2026",
    scaleNote: "Continental overview",
    focusX: 500,
    focusY: 280,
  },
  mtl: {
    label: "Montréal, Québec",
    shortLabel: "Montréal",
    subtitle: "Island of Montréal · 9 venues",
    scaleNote: "~20 km across",
    focusX: 575,
    focusY: 280,
  },
  sparks: {
    label: "Sparks, Nevada",
    shortLabel: "Sparks, NV",
    subtitle: "Reno–Sparks & Tahoe-Reno Industrial Center",
    scaleNote: "~70 km across",
    focusX: 540,
    focusY: 265,
  },
  harvard: {
    label: "Cambridge, Massachusetts",
    shortLabel: "Cambridge, MA",
    subtitle: "Harvard Square & Charles River Basin",
    scaleNote: "~14 km across",
    focusX: 465,
    focusY: 265,
  },
};

// ---------------------------------------------------------------- North America Overview Pins
export const NA_PINS: readonly MapPin[] = [
  makePin("na", {
    id: "na-sparks",
    name: "Tesla — Gigafactory Nevada",
    shortName: "Sparks, NV",
    dateRange: "Jun. – Aug. 2026",
    locationLabel: "Sparks, Nevada, USA",
    coordsLabel: "39.5380° N, 119.4390° W",
    distanceNote: "3,890 km west of Montréal",
    lat: 39.5349,
    lon: -119.7527,
    labelSide: "bottom",
    zoomToRegion: "sparks",
    logo: LOGOS.tesla,
    milestones: [
      {
        id: "tesla-giga",
        title: "Tesla",
        role: "Manufacturing Engineering Intern · LFP Cell Engineering",
        date: "June – Aug. 2026",
        shortDate: "Jun '26",
        sortKey: "2026-06",
        year: 2026,
        category: "Internships",
        detail: "Cell production processes, PLC/HMI controls, equipment design, and root-cause analysis for utility-scale Megapack LFP battery lines.",
        href: "/portfolio/tesla",
        logo: LOGOS.tesla,
        highlight: "Gigafactory Nevada",
      },
    ],
  }),
  makePin("na", {
    id: "na-harvard",
    name: "Harvard University",
    shortName: "Cambridge, MA",
    dateRange: "Oct. 2026",
    locationLabel: "Cambridge, Massachusetts, USA",
    coordsLabel: "42.3770° N, 71.1167° W",
    distanceNote: "410 km south of Montréal",
    lat: 42.377,
    lon: -71.1167,
    labelSide: "bottom",
    zoomToRegion: "harvard",
    logo: LOGOS.harvard,
    milestones: [
      {
        id: "hackharvard-trace",
        title: "HackHarvard 2026 — Trace",
        role: "1st Place · Best Data-Driven Agent (Chalk Prize)",
        date: "Oct. 2026",
        shortDate: "Oct '26",
        sortKey: "2026-10-1",
        year: 2026,
        category: "Hackathons",
        detail: "Wildfire and flood simulation agent delivering 8.7 h median warning, 92% flood-free evacuation routes, and 85% burn-area match.",
        href: "/portfolio/trace",
        logo: LOGOS.harvard,
        previewImage: "/media/drive/trace.webp",
        highlight: "1st Place · Chalk Prize",
      },
    ],
  }),
  makePin("na", {
    id: "na-montreal",
    name: "Montréal, Québec",
    shortName: "Montréal, QC",
    dateRange: "2024 – 2026",
    locationLabel: "Island of Montréal, Canada",
    coordsLabel: "45.5017° N, 73.5673° W",
    distanceNote: "Home base · 9 venues on the island",
    lat: 45.5017,
    lon: -73.5673,
    labelSide: "top",
    zoomToRegion: "mtl",
    logo: LOGOS.lockheed,
    clusterLogos: [LOGOS.lockheed, LOGOS.cityMtl, LOGOS.accenture, LOGOS.poly],
    milestones: [
      {
        id: "na-mtl-lockheed",
        title: "Lockheed Martin Canada",
        role: "Mechanical Engineering Intern · Ship Integration",
        date: "Jan. – Apr. 2026",
        shortDate: "Jan '26",
        sortKey: "2026-01-1",
        year: 2026,
        category: "Internships",
        detail: "Saint-Laurent campus engineering internship focused on naval ship systems integration.",
        href: "/portfolio/lockheed-martin",
        logo: LOGOS.lockheed,
      },
      {
        id: "na-mtl-city",
        title: "City of Montréal",
        role: "Engineering Intern · Water Department",
        date: "May – Aug. 2025",
        shortDate: "May '25",
        sortKey: "2025-05",
        year: 2025,
        category: "Internships",
        detail: "Water quality monitoring and geospatial pipelines for municipal infrastructure.",
        href: "/portfolio/city-of-montreal",
        logo: LOGOS.cityMtl,
      },
      {
        id: "na-mtl-accenture",
        title: "Accenture Montréal",
        role: "Apprentice · Accent on the Community",
        date: "Jan. – Apr. 2026",
        shortDate: "Jan '26",
        sortKey: "2026-01-2",
        year: 2026,
        category: "Community",
        detail: "Pro-bono consulting and CRM Outreach Tool for agriculture startups.",
        href: "/portfolio/crm-outreach-tool",
        logo: LOGOS.accenture,
      },
      {
        id: "na-mtl-campus",
        title: "Campuses, Wins & Judging",
        role: "Polytechnique · Concordia · McGill · UdeM · Brébeuf · MPC Hacks",
        date: "2024 – 2026",
        shortDate: "2024–26",
        sortKey: "2026-11",
        year: 2026,
        category: "Hackathons",
        detail: "Jump into the Island of Montréal map to inspect all 9 venues, dates, and logos.",
        logo: LOGOS.poly,
      },
    ],
  }),
];

// ---------------------------------------------------------------- Island of Montréal Local Pins
export const MTL_PINS: readonly MapPin[] = [
  makePin("mtl", {
    id: "mtl-lockheed",
    name: "Lockheed Martin Canada",
    shortName: "Lockheed Martin",
    dateRange: "Jan. – Apr. 2026",
    locationLabel: "Saint-Laurent, Montréal",
    coordsLabel: "45.4988° N, 73.7155° W",
    lat: 45.4988,
    lon: -73.7155,
    nudgeX: 0,
    nudgeY: -10,
    labelSide: "top",
    logo: LOGOS.lockheed,
    milestones: [
      {
        id: "lockheed-intern",
        title: "Lockheed Martin Canada",
        role: "Mechanical Engineering Intern · Ship Integration",
        date: "Jan. – Apr. 2026",
        shortDate: "Jan '26",
        sortKey: "2026-01-1",
        year: 2026,
        category: "Internships",
        detail: "Worked on naval vessel systems integration and mechanical engineering deliverables in Saint-Laurent.",
        href: "/portfolio/lockheed-martin",
        logo: LOGOS.lockheed,
        highlight: "Saint-Laurent",
      },
    ],
  }),
  makePin("mtl", {
    id: "mtl-brebeuf",
    name: "Collège Jean-de-Brébeuf",
    shortName: "BrébeufHx",
    dateRange: "Jan. 2024",
    locationLabel: "Côte-des-Neiges, Montréal",
    coordsLabel: "45.5020° N, 73.6350° W",
    lat: 45.502,
    lon: -73.635,
    nudgeX: -48,
    nudgeY: 22,
    labelSide: "bottom",
    logo: LOGOS.brebeuf,
    milestones: [
      {
        id: "brebeufhx-interview",
        title: "BrébeufHx — Interview Assistant",
        role: "Hackathon Project · Voice & NLP",
        date: "Jan. 2024",
        shortDate: "Jan '24",
        sortKey: "2024-01",
        year: 2024,
        category: "Hackathons",
        detail: "Voice-driven mock interview assistant with Whisper transcription and real-time NLP scoring.",
        href: "/portfolio/interview-assistant",
        logo: LOGOS.brebeuf,
      },
    ],
  }),
  makePin("mtl", {
    id: "mtl-udem",
    name: "Université de Montréal",
    shortName: "UdeMHacks",
    dateRange: "Mar. 2025",
    locationLabel: "Côte-des-Neiges, Montréal",
    coordsLabel: "45.5120° N, 73.6185° W",
    lat: 45.512,
    lon: -73.6185,
    nudgeX: -22,
    nudgeY: -44,
    labelSide: "top",
    logo: LOGOS.udemhacks,
    milestones: [
      {
        id: "udemhacks-lazycare",
        title: "UdeMHacks — LazyCare",
        role: "Hackathon Project · FastAPI & TinyLlama",
        date: "Mar. 2025",
        shortDate: "Mar '25",
        sortKey: "2025-03",
        year: 2025,
        category: "Hackathons",
        detail: "Lightweight conversational health assistant backed by FastAPI and TinyLlama 1.1B.",
        href: "/portfolio/lazycare",
        logo: LOGOS.udemhacks,
      },
    ],
  }),
  makePin("mtl", {
    id: "mtl-poly",
    name: "Polytechnique Montréal",
    shortName: "Polytechnique",
    dateRange: "2024 – 2026",
    locationLabel: "Mount Royal Campus, Montréal",
    coordsLabel: "45.5040° N, 73.6060° W",
    lat: 45.504,
    lon: -73.606,
    nudgeX: -8,
    nudgeY: -6,
    labelSide: "left",
    logo: LOGOS.poly,
    milestones: [
      {
        id: "poly-lunar",
        title: "Lunar Transport System (CSA LEAP)",
        role: "Structure Team Lead · 7-person team",
        date: "Jan. – Apr. 2025",
        shortDate: "Jan '25",
        sortKey: "2025-01",
        year: 2025,
        category: "Hackathons",
        detail: "3 m telescoping aluminum tube between lunar greenhouse and habitat (42% launch volume savings).",
        href: "/portfolio/lunar-transport-system",
        logo: LOGOS.poly,
        highlight: "CSA LEAP",
      },
      {
        id: "poly-pump",
        title: "Axial Piston Pump",
        role: "Hydraulic System Design · CATIA V5",
        date: "Oct. – Nov. 2024",
        shortDate: "Oct '24",
        sortKey: "2024-10",
        year: 2024,
        category: "Hackathons",
        detail: "21-part exploded assembly with 9 piston slipper pads and spherical nut modelled in CATIA.",
        href: "/portfolio/axial-piston-pump",
        logo: LOGOS.poly,
      },
      {
        id: "poly-resq",
        title: "UpStart 2026 — ResQ-Link",
        role: "Passive NFC Triage Bracelet",
        date: "Feb. 2026",
        shortDate: "Feb '26",
        sortKey: "2026-02",
        year: 2026,
        category: "Hackathons",
        detail: "Battery-free NFC bracelet with overmolded IP68 target seal and proposed offline mesh sync.",
        href: "/portfolio/resq-link",
        logo: LOGOS.upstart,
      },
      {
        id: "poly-gdg",
        title: "VP Events · GDG on Campus",
        role: "Student Leadership & Scholarships",
        date: "Jan. – Apr. 2026",
        shortDate: "Jan '26",
        sortKey: "2026-01-4",
        year: 2026,
        category: "Community",
        detail: "Planned chapter technical events; awarded Bourse Perspective Québec ($20k) and Gaudreault Scholarship ($2.5k).",
        logo: LOGOS.gdg,
      },
      {
        id: "poly-dragon",
        title: "Interactive Robot",
        role: "Mechanical Design, Integration & Testing",
        date: "Fall 2026",
        shortDate: "Fall '26",
        sortKey: "2026-09",
        year: 2026,
        category: "Hackathons",
        detail: "1,498.5 g interactive robotic dragon built for Le Phare pediatric palliative care home.",
        href: "/portfolio/dragon-robot",
        logo: LOGOS.poly,
        highlight: "Le Phare",
      },
    ],
  }),
  makePin("mtl", {
    id: "mtl-mpc",
    name: "MPC Hacks",
    shortName: "MPC Hacks",
    dateRange: "May 2026",
    locationLabel: "Central Montréal",
    coordsLabel: "45.4830° N, 73.6100° W",
    lat: 45.483,
    lon: -73.61,
    nudgeX: -14,
    nudgeY: 42,
    labelSide: "bottom",
    logo: LOGOS.mpc,
    milestones: [
      {
        id: "mpc-judge",
        title: "MPC Hacks — Judge",
        role: "Hackathon Judge",
        date: "May 2026",
        shortDate: "May '26",
        sortKey: "2026-05",
        year: 2026,
        category: "Community",
        detail: "Evaluated student teams' engineering builds, live demos, and technical trade-offs.",
        logo: LOGOS.mpc,
      },
    ],
  }),
  makePin("mtl", {
    id: "mtl-concordia",
    name: "Concordia University",
    shortName: "Concordia",
    dateRange: "2025 – 2026",
    locationLabel: "Downtown SGW Campus, Montréal",
    coordsLabel: "45.4940° N, 73.5815° W",
    lat: 45.494,
    lon: -73.5815,
    nudgeX: -10,
    nudgeY: 8,
    labelSide: "bottom",
    logo: LOGOS.hackConcordia,
    milestones: [
      {
        id: "conuhacks-nursie",
        title: "ConUHacks X — Nursie",
        role: "Winner · Best Use of ElevenLabs",
        date: "Jan. 2026",
        shortDate: "Jan '26",
        sortKey: "2026-01-3",
        year: 2026,
        category: "Hackathons",
        detail: "Camera-free mmWave radar fall-detection system with voice alerting.",
        href: "/portfolio/nursie",
        logo: LOGOS.hackConcordia,
        highlight: "Winner",
      },
      {
        id: "robohacks-seed",
        title: "RoboHacks 2025 — Reforestation Robot",
        role: "Unexpected Expedition Award · 5th Overall",
        date: "Feb. 2025",
        shortDate: "Feb '25",
        sortKey: "2025-02",
        year: 2025,
        category: "Hackathons",
        detail: "24-hour autonomous line-following robot with seed dispenser.",
        href: "/portfolio/reforestation-robot",
        logo: LOGOS.hackConcordia,
        highlight: "5th Overall",
      },
      {
        id: "scs-speaker",
        title: "SCS Concordia — Guest Speaker",
        role: "Speaker · 100 students",
        date: "Oct. 2026",
        shortDate: "Oct '26",
        sortKey: "2026-10-2",
        year: 2026,
        category: "Community",
        detail: "Shared practical engineering strategies for landing tech internships.",
        logo: LOGOS.scs,
      },
      {
        id: "hackdecouverte-judge",
        title: "Hack Découverte — Judge",
        role: "Hackathon Judge (HackConcordia)",
        date: "Nov. 2026",
        shortDate: "Nov '26",
        sortKey: "2026-11",
        year: 2026,
        category: "Community",
        detail: "Judged CEGEP and high school student hackathon teams.",
        logo: LOGOS.hackConcordia,
      },
    ],
  }),
  makePin("mtl", {
    id: "mtl-mcgill",
    name: "McGill University",
    shortName: "McGill",
    dateRange: "Jan. 2026",
    locationLabel: "Downtown Campus, Montréal",
    coordsLabel: "45.5110° N, 73.5750° W",
    lat: 45.511,
    lon: -73.575,
    nudgeX: -8,
    nudgeY: -44,
    labelSide: "top",
    logo: LOGOS.mchacks,
    milestones: [
      {
        id: "mchacks-mechprep",
        title: "McHacks 13 — MechPrep",
        role: "Hackathon Project · Interactive CAD & AI",
        date: "Jan. 2026",
        shortDate: "Jan '26",
        sortKey: "2026-01-5",
        year: 2026,
        category: "Hackathons",
        detail: "Mechanical engineering interview prep platform featuring interactive CAD models and AI evaluation.",
        href: "/portfolio/mechprep",
        logo: LOGOS.mchacks,
      },
    ],
  }),
  makePin("mtl", {
    id: "mtl-accenture",
    name: "Accenture Montréal",
    shortName: "Accenture",
    dateRange: "Jan. – Apr. 2026",
    locationLabel: "Ville-Marie, Downtown Montréal",
    coordsLabel: "45.4975° N, 73.5610° W",
    lat: 45.4975,
    lon: -73.561,
    nudgeX: 30,
    nudgeY: 20,
    labelSide: "right",
    logo: LOGOS.accenture,
    milestones: [
      {
        id: "accenture-crm",
        title: "Accent on the Community",
        role: "Apprentice · CRM Outreach Tool",
        date: "Jan. – Apr. 2026",
        shortDate: "Jan '26",
        sortKey: "2026-01-2",
        year: 2026,
        category: "Community",
        detail: "Pro-bono consulting under NDA: mapped market segments, scored nine revenue ideas, and shipped a CRM outreach tool for agriculture startups.",
        href: "/portfolio/crm-outreach-tool",
        logo: LOGOS.accenture,
      },
    ],
  }),
  makePin("mtl", {
    id: "mtl-city",
    name: "City of Montréal",
    shortName: "City of Montréal",
    dateRange: "May – Aug. 2025",
    locationLabel: "Old Montréal / Ville-Marie",
    coordsLabel: "45.5140° N, 73.5490° W",
    lat: 45.514,
    lon: -73.549,
    nudgeX: 38,
    nudgeY: -22,
    labelSide: "right",
    logo: LOGOS.cityMtl,
    milestones: [
      {
        id: "city-water",
        title: "City of Montréal",
        role: "Engineering Intern · Water Department",
        date: "May – Aug. 2025",
        shortDate: "May '25",
        sortKey: "2025-05",
        year: 2025,
        category: "Internships",
        detail: "Water quality monitoring and geospatial data pipelines for municipal infrastructure management.",
        href: "/portfolio/city-of-montreal",
        logo: LOGOS.cityMtl,
      },
    ],
  }),
];

// ---------------------------------------------------------------- Sparks / Reno, NV Local Pins
export const SPARKS_PINS: readonly MapPin[] = [
  makePin("sparks", {
    id: "sparks-giga",
    name: "Tesla — Gigafactory Nevada",
    shortName: "Gigafactory NV",
    dateRange: "June – Aug. 2026",
    locationLabel: "Sparks · Tahoe-Reno Industrial Center, NV",
    coordsLabel: "39.5380° N, 119.4390° W",
    distanceNote: "3,890 km west of Montréal · Along I-80",
    lat: 39.538,
    lon: -119.439,
    labelSide: "top",
    logo: LOGOS.tesla,
    milestones: [
      {
        id: "sparks-tesla-intern",
        title: "Tesla",
        role: "Manufacturing Engineering Intern · LFP Cell Engineering",
        date: "June – Aug. 2026",
        shortDate: "Jun '26",
        sortKey: "2026-06",
        year: 2026,
        category: "Internships",
        detail: "Cell production processes, PLC/HMI controls, equipment design, and root-cause analysis for utility-scale Megapack LFP battery lines.",
        href: "/portfolio/tesla",
        logo: LOGOS.tesla,
        highlight: "LFP Cell Engineering",
      },
    ],
  }),
  makePin("sparks", {
    id: "sparks-downtown",
    name: "Sparks / Reno",
    shortName: "Sparks, NV",
    dateRange: "Summer 2026",
    locationLabel: "Washoe County, Nevada",
    coordsLabel: "39.5349° N, 119.7527° W",
    lat: 39.5349,
    lon: -119.7527,
    labelSide: "left",
    logo: LOGOS.tesla,
    milestones: [
      {
        id: "sparks-base",
        title: "Summer 2026 Living Base",
        role: "Reno–Sparks Basin · ~35 min west of Gigafactory",
        date: "June – Aug. 2026",
        shortDate: "Summer '26",
        sortKey: "2026-06-2",
        year: 2026,
        category: "Internships",
        detail: "Commuted east along I-80 from Sparks to the Tahoe-Reno Industrial Center beside the Truckee River.",
        logo: LOGOS.tesla,
      },
    ],
  }),
];

// ---------------------------------------------------------------- Cambridge / Boston, MA Local Pins
export const HARVARD_PINS: readonly MapPin[] = [
  makePin("harvard", {
    id: "harvard-yard",
    name: "Harvard University",
    shortName: "Harvard Yard",
    dateRange: "Oct. 2026",
    locationLabel: "Cambridge, Massachusetts, USA",
    coordsLabel: "42.3770° N, 71.1167° W",
    distanceNote: "410 km south of Montréal",
    lat: 42.377,
    lon: -71.1167,
    labelSide: "top",
    logo: LOGOS.harvard,
    milestones: [
      {
        id: "harvard-trace",
        title: "HackHarvard 2026 — Trace",
        role: "1st Place · Best Data-Driven Agent (Chalk Prize)",
        date: "Oct. 2026",
        shortDate: "Oct '26",
        sortKey: "2026-10-1",
        year: 2026,
        category: "Hackathons",
        detail: "Wildfire and flood simulation agent delivering 8.7 h median warning, 92% flood-free evacuation routes, and 85% burn-area match.",
        href: "/portfolio/trace",
        logo: LOGOS.harvard,
        previewImage: "/media/drive/trace.webp",
        highlight: "1st Place · Chalk Prize",
      },
    ],
  }),
];

export const PINS_BY_REGION: Record<MapRegion, readonly MapPin[]> = {
  na: NA_PINS,
  mtl: MTL_PINS,
  sparks: SPARKS_PINS,
  harvard: HARVARD_PINS,
};

// ---------------------------------------------------------------- Flight Arcs (North America)
export type FlightArc = {
  id: string;
  d: string;
  label: string;
  dateLabel: string;
  lx: number;
  ly: number;
};

const makeArc = (
  id: string,
  from: MapPin,
  to: MapPin,
  lift: number,
  label: string,
  dateLabel: string,
  labelDx = 0,
  labelDy = -12
): FlightArc => {
  const mx = (from.x + to.x) / 2;
  const my = (from.y + to.y) / 2 - lift;
  const lx = mx + labelDx;
  const ly = (from.y + 2 * my + to.y) / 4 + labelDy;
  return {
    id,
    d: `M${from.x} ${from.y} Q${mx} ${my} ${to.x} ${to.y}`,
    label,
    dateLabel,
    lx,
    ly,
  };
};

const mtlHub = NA_PINS.find((p) => p.id === "na-montreal")!;
const sparksHub = NA_PINS.find((p) => p.id === "na-sparks")!;
const harvardHub = NA_PINS.find((p) => p.id === "na-harvard")!;

export const NA_ARCS: readonly FlightArc[] = [
  makeArc("arc-tesla", mtlHub, sparksHub, 92, "3,890 km", "Jun '26", -8, -10),
  makeArc("arc-harvard", mtlHub, harvardHub, 22, "410 km", "Oct '26", 86, 10),
];

// ---------------------------------------------------------------- Chronological Timeline (2024 -> 2026)
export type TimelineStop = {
  id: string;
  region: MapRegion;
  pinId: string;
  milestoneId: string;
  year: number;
  shortDate: string;
  label: string;
  city: string;
  category: MapMilestoneCategory;
  logo: LogoSpec;
  sortKey: string;
};

export const TIMELINE_STOPS: readonly TimelineStop[] = [
  { id: "tl-brebeuf", region: "mtl", pinId: "mtl-brebeuf", milestoneId: "brebeufhx-interview", year: 2024, shortDate: "Jan '24", label: "BrébeufHx", city: "Montréal", category: "Hackathons", logo: LOGOS.brebeuf, sortKey: "2024-01" },
  { id: "tl-pump", region: "mtl", pinId: "mtl-poly", milestoneId: "poly-pump", year: 2024, shortDate: "Oct '24", label: "Axial Pump", city: "Montréal", category: "Hackathons", logo: LOGOS.poly, sortKey: "2024-10" },
  { id: "tl-lunar", region: "mtl", pinId: "mtl-poly", milestoneId: "poly-lunar", year: 2025, shortDate: "Jan '25", label: "CSA LEAP", city: "Montréal", category: "Hackathons", logo: LOGOS.poly, sortKey: "2025-01" },
  { id: "tl-robo", region: "mtl", pinId: "mtl-concordia", milestoneId: "robohacks-seed", year: 2025, shortDate: "Feb '25", label: "RoboHacks", city: "Montréal", category: "Hackathons", logo: LOGOS.hackConcordia, sortKey: "2025-02" },
  { id: "tl-udem", region: "mtl", pinId: "mtl-udem", milestoneId: "udemhacks-lazycare", year: 2025, shortDate: "Mar '25", label: "UdeMHacks", city: "Montréal", category: "Hackathons", logo: LOGOS.udemhacks, sortKey: "2025-03" },
  { id: "tl-city", region: "mtl", pinId: "mtl-city", milestoneId: "city-water", year: 2025, shortDate: "May '25", label: "City of Montréal", city: "Montréal", category: "Internships", logo: LOGOS.cityMtl, sortKey: "2025-05" },
  { id: "tl-lockheed", region: "mtl", pinId: "mtl-lockheed", milestoneId: "lockheed-intern", year: 2026, shortDate: "Jan '26", label: "Lockheed Martin", city: "Saint-Laurent", category: "Internships", logo: LOGOS.lockheed, sortKey: "2026-01-1" },
  { id: "tl-accenture", region: "mtl", pinId: "mtl-accenture", milestoneId: "accenture-crm", year: 2026, shortDate: "Jan '26", label: "Accenture", city: "Downtown", category: "Community", logo: LOGOS.accenture, sortKey: "2026-01-2" },
  { id: "tl-conuhacks", region: "mtl", pinId: "mtl-concordia", milestoneId: "conuhacks-nursie", year: 2026, shortDate: "Jan '26", label: "ConUHacks X", city: "Concordia", category: "Hackathons", logo: LOGOS.hackConcordia, sortKey: "2026-01-3" },
  { id: "tl-mchacks", region: "mtl", pinId: "mtl-mcgill", milestoneId: "mchacks-mechprep", year: 2026, shortDate: "Jan '26", label: "McHacks 13", city: "McGill", category: "Hackathons", logo: LOGOS.mchacks, sortKey: "2026-01-4" },
  { id: "tl-upstart", region: "mtl", pinId: "mtl-poly", milestoneId: "poly-resq", year: 2026, shortDate: "Feb '26", label: "UpStart", city: "Polytechnique", category: "Hackathons", logo: LOGOS.upstart, sortKey: "2026-02" },
  { id: "tl-mpc", region: "mtl", pinId: "mtl-mpc", milestoneId: "mpc-judge", year: 2026, shortDate: "May '26", label: "MPC Hacks", city: "Judge", category: "Community", logo: LOGOS.mpc, sortKey: "2026-05" },
  { id: "tl-tesla", region: "sparks", pinId: "sparks-giga", milestoneId: "sparks-tesla-intern", year: 2026, shortDate: "Jun '26", label: "Tesla", city: "Sparks, NV", category: "Internships", logo: LOGOS.tesla, sortKey: "2026-06" },
  { id: "tl-harvard", region: "harvard", pinId: "harvard-yard", milestoneId: "harvard-trace", year: 2026, shortDate: "Oct '26", label: "HackHarvard", city: "Cambridge, MA", category: "Hackathons", logo: LOGOS.harvard, sortKey: "2026-10-1" },
  { id: "tl-scs", region: "mtl", pinId: "mtl-concordia", milestoneId: "scs-speaker", year: 2026, shortDate: "Oct '26", label: "SCS Concordia", city: "Speaker", category: "Community", logo: LOGOS.scs, sortKey: "2026-10-2" },
  { id: "tl-hd", region: "mtl", pinId: "mtl-concordia", milestoneId: "hackdecouverte-judge", year: 2026, shortDate: "Nov '26", label: "Hack Découverte", city: "Judge", category: "Community", logo: LOGOS.hackConcordia, sortKey: "2026-11" },
];

export const pinMatchesFilter = (pin: MapPin, filter: MapFilter): boolean => {
  if (filter === "All") return true;
  if (pin.id === "na-montreal") return true;
  return pin.milestones.some((m) => m.category === filter);
};
