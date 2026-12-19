export type MapView = "na" | "mtl";
export type MapFilter = "All" | "Internships" | "Hackathons" | "Community";
export type MapMilestoneCategory = Exclude<MapFilter, "All">;

export type MapMilestone = {
  title: string;
  role: string;
  date: string;
  category: MapMilestoneCategory;
  detail: string;
  href?: string;
};

export type MapPin = {
  id: string;
  view: MapView;
  name: string;
  shortName: string;
  locationLabel: string;
  coordsLabel: string;
  distanceNote?: string;
  lat: number;
  lon: number;
  x: number;
  y: number;
  labelOffset: { dx: number; dy: number; anchor: "start" | "middle" | "end" };
  zoomToView?: MapView;
  milestones: MapMilestone[];
};

export const MAP_W = 800;
export const MAP_H = 460;

type Bounds = { minLon: number; maxLon: number; minLat: number; maxLat: number };

const toMercator = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));

const makeProjector = (bounds: Bounds) => {
  const minM = toMercator(bounds.minLat);
  const maxM = toMercator(bounds.maxLat);
  return (lon: number, lat: number): [number, number] => {
    const x = ((lon - bounds.minLon) / (bounds.maxLon - bounds.minLon)) * MAP_W;
    const y = ((maxM - toMercator(lat)) / (maxM - minM)) * MAP_H;
    return [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
  };
};

const polyPath = (pts: ReadonlyArray<[number, number]>, project: (lon: number, lat: number) => [number, number], close = true) =>
  pts
    .map(([lon, lat], i) => {
      const [x, y] = project(lon, lat);
      return `${i === 0 ? "M" : "L"}${x} ${y}`;
    })
    .join(" ") + (close ? " Z" : "");

// North America projection (Sparks NV to Atlantic Canada, Northern Mexico to Hudson Bay)
export const NA_BOUNDS: Bounds = { minLon: -128, maxLon: -58, minLat: 24, maxLat: 56 };
const projectNA = makeProjector(NA_BOUNDS);

const NA_CONTINENT: [number, number][] = [
  [-127.8, 54.0], [-125.0, 50.5], [-124.7, 48.3], [-124.1, 46.2], [-124.4, 42.5],
  [-122.9, 38.5], [-122.4, 37.5], [-120.6, 34.5], [-117.1, 32.5], [-114.5, 29.0],
  [-110.5, 23.0], [-107.0, 23.0], [-104.5, 20.0], [-97.5, 22.0], [-97.2, 26.0],
  [-94.5, 29.5], [-89.5, 29.1], [-85.5, 29.9], [-83.0, 29.2], [-81.5, 25.2],
  [-80.1, 25.8], [-80.5, 28.5], [-81.3, 30.8], [-79.8, 32.8], [-75.8, 35.4],
  [-75.5, 38.8], [-74.0, 40.6], [-71.8, 41.3], [-70.0, 41.8], [-70.8, 42.9],
  [-67.0, 44.8], [-64.0, 44.5], [-60.0, 46.0], [-61.8, 47.0], [-64.5, 48.8],
  [-68.0, 49.0], [-64.0, 50.3], [-57.0, 51.5], [-57.0, 56.5], [-77.0, 56.5],
  [-79.5, 51.5], [-82.5, 52.8], [-85.0, 55.2], [-94.0, 56.5], [-127.8, 56.5],
];

const NA_GREAT_LAKES: [number, number][][] = [
  // Superior
  [[-92.1, 46.8], [-90.0, 47.8], [-87.5, 48.8], [-84.8, 47.5], [-84.6, 46.5], [-87.5, 46.5], [-90.8, 46.7]],
  // Michigan + Huron
  [[-87.8, 42.0], [-87.0, 45.0], [-85.5, 45.8], [-83.5, 46.2], [-80.5, 45.2], [-81.7, 43.2], [-82.5, 43.0], [-83.8, 44.0], [-85.0, 45.2], [-86.3, 44.0], [-86.8, 42.1]],
  // Erie
  [[-83.3, 41.7], [-81.2, 42.6], [-78.9, 42.9], [-79.2, 42.2], [-81.8, 41.5]],
  // Ontario
  [[-79.8, 43.2], [-77.6, 44.0], [-76.0, 44.2], [-76.5, 43.4], [-79.2, 43.2]],
];

const US_CA_BORDER: [number, number][] = [
  [-123.3, 49.0], [-95.2, 49.0], [-92.5, 48.3], [-89.5, 48.0], [-84.5, 46.5],
  [-82.4, 43.0], [-79.0, 42.9], [-76.2, 44.2], [-74.8, 45.0], [-71.5, 45.0],
  [-70.3, 45.5], [-67.8, 47.2], [-67.0, 44.8],
];

export const NA_LAND_PATH = polyPath(NA_CONTINENT, projectNA);
export const NA_LAKES_PATHS = NA_GREAT_LAKES.map((l) => polyPath(l, projectNA));
export const NA_BORDER_PATH = polyPath(US_CA_BORDER, projectNA, false);

// Montréal Island detail projection
export const MTL_BOUNDS: Bounds = { minLon: -73.76, maxLon: -73.50, minLat: 45.445, maxLat: 45.56 };
const projectMTL = makeProjector(MTL_BOUNDS);

const MTL_ISLAND: [number, number][] = [
  [-73.765, 45.468], [-73.738, 45.448], [-73.685, 45.440], [-73.635, 45.432],
  [-73.595, 45.435], [-73.562, 45.465], [-73.548, 45.495], [-73.542, 45.518],
  [-73.525, 45.545], [-73.502, 45.570], [-73.550, 45.570], [-73.610, 45.562],
  [-73.665, 45.548], [-73.715, 45.528], [-73.758, 45.512], [-73.768, 45.490],
];

const LAVAL_NORTH: [number, number][] = [
  [-73.768, 45.528], [-73.715, 45.542], [-73.665, 45.560], [-73.630, 45.572],
  [-73.768, 45.572],
];

const SOUTH_SHORE: [number, number][] = [
  [-73.535, 45.438], [-73.512, 45.475], [-73.498, 45.520], [-73.492, 45.570],
  [-73.505, 45.570], [-73.518, 45.535], [-73.528, 45.495], [-73.555, 45.452],
  [-73.575, 45.438],
];

const MOUNT_ROYAL: [number, number][] = [
  [-73.605, 45.502], [-73.598, 45.512], [-73.584, 45.509], [-73.580, 45.500],
  [-73.592, 45.494],
];

export const MTL_ISLAND_PATH = polyPath(MTL_ISLAND, projectMTL);
export const MTL_LAVAL_PATH = polyPath(LAVAL_NORTH, projectMTL);
export const MTL_SOUTH_SHORE_PATH = polyPath(SOUTH_SHORE, projectMTL);
export const MTL_PARK_PATH = polyPath(MOUNT_ROYAL, projectMTL);

const buildPin = (
  projector: (lon: number, lat: number) => [number, number],
  pin: Omit<MapPin, "x" | "y">
): MapPin => {
  const [x, y] = projector(pin.lon, pin.lat);
  return { ...pin, x, y };
};

export const NA_PINS: readonly MapPin[] = [
  buildPin(projectNA, {
    id: "sparks-nv",
    view: "na",
    name: "Tesla — Gigafactory Nevada",
    shortName: "Sparks, NV",
    locationLabel: "Sparks, Nevada, USA",
    coordsLabel: "39.5349° N, 119.7527° W",
    distanceNote: "3,890 km west of Montréal",
    lat: 39.5349,
    lon: -119.7527,
    labelOffset: { dx: 13, dy: 4, anchor: "start" },
    milestones: [
      {
        title: "Tesla",
        role: "Manufacturing Engineering Intern · LFP Cell Engineering",
        date: "June – Aug. 2026",
        category: "Internships",
        detail: "Cell production processes, PLC/HMI controls, equipment design, and root-cause analysis for utility-scale Megapack LFP battery lines.",
        href: "/portfolio/tesla",
      },
    ],
  }),
  buildPin(projectNA, {
    id: "harvard-ma",
    view: "na",
    name: "Harvard University",
    shortName: "Cambridge, MA",
    locationLabel: "Cambridge, Massachusetts, USA",
    coordsLabel: "42.3770° N, 71.1167° W",
    distanceNote: "410 km south of Montréal",
    lat: 42.377,
    lon: -71.1167,
    labelOffset: { dx: 0, dy: 22, anchor: "middle" },
    milestones: [
      {
        title: "HackHarvard 2026 — Trace",
        role: "1st Place · Best Data-Driven Agent (Chalk Prize)",
        date: "Oct. 2026",
        category: "Hackathons",
        detail: "Wildfire and flood simulation agent delivering 8.7 h median warning, 92% flood-free evacuation routes, and 85% burn-area match.",
        href: "/portfolio/trace",
      },
    ],
  }),
  buildPin(projectNA, {
    id: "montreal-qc",
    view: "na",
    name: "Montréal, Québec",
    shortName: "Montréal, QC",
    locationLabel: "Island of Montréal, Canada",
    coordsLabel: "45.5017° N, 73.5673° W",
    distanceNote: "Home base · 9 venues on the island",
    lat: 45.5017,
    lon: -73.5673,
    labelOffset: { dx: 0, dy: -16, anchor: "middle" },
    zoomToView: "mtl",
    milestones: [
      {
        title: "Lockheed Martin Canada",
        role: "Mechanical Engineering Intern · Ship Integration",
        date: "Jan. – Apr. 2026",
        category: "Internships",
        detail: "Saint-Laurent campus engineering internship focused on naval ship systems integration.",
        href: "/portfolio/lockheed-martin",
      },
      {
        title: "City of Montréal",
        role: "Engineering Intern · Water Department",
        date: "May – Aug. 2025",
        category: "Internships",
        detail: "Water quality monitoring and geospatial pipelines for municipal infrastructure.",
        href: "/portfolio/city-of-montreal",
      },
      {
        title: "Accenture Montréal",
        role: "Apprentice · Accent on the Community",
        date: "Jan. – Apr. 2026",
        category: "Community",
        detail: "Pro-bono consulting and CRM Outreach Tool for agriculture startups.",
        href: "/portfolio/crm-outreach-tool",
      },
      {
        title: "Hackathons, Speaking & Judging",
        role: "ConUHacks X · RoboHacks · McHacks · UdeMHacks · BrébeufHx · MPC Hacks · Hack Découverte",
        date: "2024 – 2026",
        category: "Hackathons",
        detail: "Zoom into the Montréal Island map to inspect every campus, win, talk, and judged hackathon.",
      },
    ],
  }),
];

export const MTL_PINS: readonly MapPin[] = [
  buildPin(projectMTL, {
    id: "mtl-lockheed",
    view: "mtl",
    name: "Lockheed Martin Canada",
    shortName: "Lockheed Martin",
    locationLabel: "Saint-Laurent, Montréal",
    coordsLabel: "45.4988° N, 73.7155° W",
    lat: 45.4988,
    lon: -73.7155,
    labelOffset: { dx: 0, dy: -14, anchor: "middle" },
    milestones: [
      {
        title: "Lockheed Martin",
        role: "Mechanical Engineering Intern · Ship Integration",
        date: "Jan. – Apr. 2026",
        category: "Internships",
        detail: "Worked on naval vessel systems integration and mechanical engineering deliverables in Saint-Laurent.",
        href: "/portfolio/lockheed-martin",
      },
    ],
  }),
  buildPin(projectMTL, {
    id: "mtl-brebeuf",
    view: "mtl",
    name: "Collège Jean-de-Brébeuf",
    shortName: "BrébeufHx",
    locationLabel: "Côte-des-Neiges, Montréal",
    coordsLabel: "45.5020° N, 73.6350° W",
    lat: 45.502,
    lon: -73.635,
    labelOffset: { dx: -12, dy: 4, anchor: "end" },
    milestones: [
      {
        title: "BrébeufHx — Interview Assistant",
        role: "Hackathon Project · Voice & NLP",
        date: "Jan. 2024",
        category: "Hackathons",
        detail: "Built a voice-driven mock interview assistant with real-time NLP feedback in a team of 3.",
        href: "/portfolio/interview-assistant",
      },
    ],
  }),
  buildPin(projectMTL, {
    id: "mtl-udem",
    view: "mtl",
    name: "Université de Montréal",
    shortName: "UdeM",
    locationLabel: "Côte-des-Neiges, Montréal",
    coordsLabel: "45.5120° N, 73.6185° W",
    lat: 45.512,
    lon: -73.6185,
    labelOffset: { dx: 0, dy: -14, anchor: "middle" },
    milestones: [
      {
        title: "UdeMHacks — LazyCare",
        role: "Hackathon Project · FastAPI & TinyLlama",
        date: "Mar. 2025",
        category: "Hackathons",
        detail: "Lightweight conversational health assistant backed by FastAPI and TinyLlama 1.1B.",
        href: "/portfolio/lazycare",
      },
    ],
  }),
  buildPin(projectMTL, {
    id: "mtl-poly",
    view: "mtl",
    name: "Polytechnique Montréal",
    shortName: "Polytechnique",
    locationLabel: "Mount Royal Campus, Montréal",
    coordsLabel: "45.5040° N, 73.6060° W",
    lat: 45.504,
    lon: -73.606,
    labelOffset: { dx: 0, dy: 20, anchor: "middle" },
    milestones: [
      {
        title: "Lunar Transport System (CSA LEAP)",
        role: "Structure Team Lead · 7-person team",
        date: "Jan. – Apr. 2025",
        category: "Hackathons",
        detail: "3 m telescoping aluminum tube between lunar greenhouse and habitat (42% launch volume savings).",
        href: "/portfolio/lunar-transport-system",
      },
      {
        title: "Interactive Robot",
        role: "Mechanical Design, Integration & Testing",
        date: "Aug. – Dec. 2026",
        category: "Hackathons",
        detail: "1,498.5 g interactive robotic dragon built for Le Phare pediatric palliative care home.",
        href: "/portfolio/dragon-robot",
      },
      {
        title: "UpStart 2026 — ResQ-Link",
        role: "Passive NFC Triage Bracelet",
        date: "Feb. 2026",
        category: "Hackathons",
        detail: "Battery-free NFC bracelet with overmolded IP68 target seal and proposed offline mesh sync.",
        href: "/portfolio/resq-link",
      },
      {
        title: "VP Events · GDG on Campus",
        role: "Student Leadership & Scholarships",
        date: "Jan. – Apr. 2026",
        category: "Community",
        detail: "Organized technical events; awarded Bourse Perspective Québec ($20k) and Gaudreault Scholarship ($2.5k).",
      },
    ],
  }),
  buildPin(projectMTL, {
    id: "mtl-mpc",
    view: "mtl",
    name: "MPC Hacks",
    shortName: "MPC Hacks",
    locationLabel: "Westmount / Central Montréal",
    coordsLabel: "45.4830° N, 73.6100° W",
    lat: 45.483,
    lon: -73.61,
    labelOffset: { dx: 0, dy: 20, anchor: "middle" },
    milestones: [
      {
        title: "MPC Hacks — Judge",
        role: "Hackathon Judge",
        date: "May 2026",
        category: "Community",
        detail: "Evaluated student teams' engineering builds, live demos, and technical trade-offs.",
      },
    ],
  }),
  buildPin(projectMTL, {
    id: "mtl-concordia",
    view: "mtl",
    name: "Concordia University",
    shortName: "Concordia",
    locationLabel: "Downtown SGW Campus, Montréal",
    coordsLabel: "45.4940° N, 73.5815° W",
    lat: 45.494,
    lon: -73.5815,
    labelOffset: { dx: 0, dy: 20, anchor: "middle" },
    milestones: [
      {
        title: "ConUHacks X — Nursie",
        role: "Winner · Best Use of ElevenLabs",
        date: "Jan. 2026",
        category: "Hackathons",
        detail: "Camera-free mmWave radar fall-detection system with voice alerting.",
        href: "/portfolio/nursie",
      },
      {
        title: "RoboHacks 2025 — Reforestation Robot",
        role: "Unexpected Expedition Award · 5th Overall",
        date: "Feb. 2025",
        category: "Hackathons",
        detail: "24-hour autonomous line-following robot with seed dispenser.",
        href: "/portfolio/reforestation-robot",
      },
      {
        title: "SCS Concordia — Guest Speaker",
        role: "Speaker · 100 students",
        date: "Oct. 2026",
        category: "Community",
        detail: "Shared practical engineering strategies for landing tech internships.",
      },
      {
        title: "Hack Découverte — Judge",
        role: "Hackathon Judge (HackConcordia)",
        date: "Nov. 2026",
        category: "Community",
        detail: "Judged CEGEP and high school student hackathon teams.",
      },
    ],
  }),
  buildPin(projectMTL, {
    id: "mtl-mcgill",
    view: "mtl",
    name: "McGill University",
    shortName: "McGill",
    locationLabel: "Downtown Campus, Montréal",
    coordsLabel: "45.5110° N, 73.5750° W",
    lat: 45.511,
    lon: -73.575,
    labelOffset: { dx: 0, dy: -14, anchor: "middle" },
    milestones: [
      {
        title: "McHacks 13 — MechPrep",
        role: "Hackathon Project · Interactive CAD & AI",
        date: "Jan. 2026",
        category: "Hackathons",
        detail: "Mechanical engineering interview prep platform featuring interactive CAD models and AI evaluation.",
        href: "/portfolio/mechprep",
      },
    ],
  }),
  buildPin(projectMTL, {
    id: "mtl-accenture",
    view: "mtl",
    name: "Accenture Montréal",
    shortName: "Accenture",
    locationLabel: "Ville-Marie, Downtown Montréal",
    coordsLabel: "45.4975° N, 73.5610° W",
    lat: 45.4975,
    lon: -73.561,
    labelOffset: { dx: 13, dy: 4, anchor: "start" },
    milestones: [
      {
        title: "Accent on the Community",
        role: "Apprentice · CRM Outreach Tool",
        date: "Jan. – Apr. 2026",
        category: "Community",
        detail: "Pro-bono consulting under NDA: mapped market segments, scored nine revenue ideas, and shipped a CRM outreach tool for agriculture startups.",
        href: "/portfolio/crm-outreach-tool",
      },
    ],
  }),
  buildPin(projectMTL, {
    id: "mtl-city",
    view: "mtl",
    name: "City of Montréal",
    shortName: "City of Montréal",
    locationLabel: "Old Montréal / Ville-Marie",
    coordsLabel: "45.5140° N, 73.5490° W",
    lat: 45.514,
    lon: -73.549,
    labelOffset: { dx: 10, dy: -11, anchor: "start" },
    milestones: [
      {
        title: "City of Montréal",
        role: "Engineering Intern · Water Department",
        date: "May – Aug. 2025",
        category: "Internships",
        detail: "Water quality monitoring and geospatial data pipelines for municipal infrastructure management.",
        href: "/portfolio/city-of-montreal",
      },
    ],
  }),
];

export type FlightArc = {
  id: string;
  d: string;
  label: string;
  lx: number;
  ly: number;
};

const makeArc = (
  id: string,
  from: MapPin,
  to: MapPin,
  lift: number,
  label: string,
  labelDx = 0,
  labelDy = -8
): FlightArc => {
  const mx = (from.x + to.x) / 2;
  const my = (from.y + to.y) / 2 - lift;
  const lx = mx + labelDx;
  const ly = (from.y + 2 * my + to.y) / 4 + labelDy;
  return {
    id,
    d: `M${from.x} ${from.y} Q${mx} ${my} ${to.x} ${to.y}`,
    label,
    lx,
    ly,
  };
};

const mtlHub = NA_PINS.find((p) => p.id === "montreal-qc")!;
const sparksHub = NA_PINS.find((p) => p.id === "sparks-nv")!;
const harvardHub = NA_PINS.find((p) => p.id === "harvard-ma")!;

export const NA_ARCS: readonly FlightArc[] = [
  makeArc("arc-tesla", mtlHub, sparksHub, 88, "3,890 km"),
  makeArc("arc-harvard", mtlHub, harvardHub, 18, "410 km", 38, 6),
];

export const TOUR_STOPS: readonly { view: MapView; pinId: string }[] = [
  { view: "na", pinId: "sparks-nv" },
  { view: "na", pinId: "harvard-ma" },
  { view: "mtl", pinId: "mtl-lockheed" },
  { view: "mtl", pinId: "mtl-city" },
  { view: "mtl", pinId: "mtl-accenture" },
  { view: "mtl", pinId: "mtl-concordia" },
  { view: "mtl", pinId: "mtl-poly" },
];

export const QUICK_JUMPS: readonly { label: string; view: MapView; pinId: string }[] = [
  { label: "Sparks, NV", view: "na", pinId: "sparks-nv" },
  { label: "Harvard", view: "na", pinId: "harvard-ma" },
  { label: "Lockheed Martin", view: "mtl", pinId: "mtl-lockheed" },
  { label: "City of Montréal", view: "mtl", pinId: "mtl-city" },
  { label: "Accenture", view: "mtl", pinId: "mtl-accenture" },
  { label: "Concordia", view: "mtl", pinId: "mtl-concordia" },
  { label: "Polytechnique", view: "mtl", pinId: "mtl-poly" },
  { label: "McGill", view: "mtl", pinId: "mtl-mcgill" },
];

export const pinMatchesFilter = (pin: MapPin, filter: MapFilter): boolean => {
  if (filter === "All") return true;
  if (pin.id === "montreal-qc") return true;
  return pin.milestones.some((m) => m.category === filter);
};
