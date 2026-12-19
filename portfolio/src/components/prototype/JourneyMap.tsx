"use client";

import {
  ArrowLeft,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Compass,
  MapPin as MapPinIcon,
  Minus,
  Pause,
  Play,
  Plus,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent, type WheelEvent } from "react";
import {
  LOGOS,
  NA_ARCS,
  PINS_BY_REGION,
  REGION_META,
  TIMELINE_STOPS,
  pinMatchesFilter,
  type LogoSpec,
  type MapFilter,
  type MapPin,
  type MapRegion,
  type TimelineStop,
} from "./journeyMapData";
import {
  HARVARD_CHARLES_RIVER_PATH,
  HARVARD_COMMON_PATH,
  HARVARD_FRESH_POND_PATH,
  HARVARD_HARBOR_PATH,
  HARVARD_HIGHWAYS_PATH,
  HARVARD_LAND_PATH,
  HARVARD_MASS_AVE_PATH,
  HARVARD_MYSTIC_RIVER_PATH,
  HARVARD_YARD_PATH,
  MTL_BRIDGES_PATH,
  MTL_CANAL_PATH,
  MTL_HIGHWAYS_PATH,
  MTL_ISLANDS_PATH,
  MTL_ISLAND_PATH,
  MTL_LAVAL_PATH,
  MTL_PARK_PATH,
  MTL_SOUTH_SHORE_PATH,
  NA_CA_PATH,
  NA_COUNTRY_BORDER_PATH,
  NA_GREAT_LAKES_PATH,
  NA_OTHER_PATH,
  NA_STATE_BORDERS_PATH,
  NA_US_PATH,
  SPARKS_BORDER_PATH,
  SPARKS_HIGHWAYS_PATH,
  SPARKS_LAKE_TAHOE_PATH,
  SPARKS_PYRAMID_LAKE_PATH,
  SPARKS_RIVER_PATH,
  SPARKS_TRIC_ROAD_PATH,
  SPARKS_TRIC_ZONE_PATH,
  SPARKS_URBAN_PATH,
  VIEW_H,
  VIEW_W,
} from "./journeyMapGeo";

const FILTERS: readonly { id: MapFilter; label: string }[] = [
  { id: "All", label: "All" },
  { id: "Internships", label: "Internships" },
  { id: "Hackathons", label: "Hackathons" },
  { id: "Community", label: "Community" },
];

const YEARS = [2024, 2025, 2026] as const;
const MIN_ZOOM = 1;
const MAX_ZOOM = 2.6;

/** Renders a verified same-origin org logo or crisp inline Harvard crimson shield emblem. */
function OrgLogo({ spec, className = "h-8 w-8", rounded = "rounded-[8px]" }: { spec: LogoSpec; className?: string; rounded?: string }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden border border-black/10 ${rounded} ${className}`}
      style={{ backgroundColor: spec.bg ?? "#ffffff" }}
    >
      {spec.kind === "harvard-crest" ? (
        <svg viewBox="0 0 32 36" className="h-[72%] w-[72%]" aria-hidden="true">
          <path
            d="M3 3h26v16c0 8.2-5.6 12.6-13 15C8.6 31.6 3 27.2 3 19V3z"
            fill="#a51c30"
            stroke="#f7f2e8"
            strokeWidth="1.8"
          />
          <path d="M9.5 11.5h3.2v5.4h6.6v-5.4h3.2v14h-3.2v-5.8h-6.6v5.8H9.5v-14z" fill="#ffffff" />
        </svg>
      ) : (
        /* eslint-disable-next-line @next/next/no-img-element -- tiny local org logos (incl. GIF) rendered crisply inside map medallions */
        <img
          src={spec.src}
          alt={spec.alt}
          draggable={false}
          className={spec.bleed ? "h-full w-full object-cover" : "h-[82%] w-[82%] object-contain"}
        />
      )}
    </span>
  );
}

/** Studio vector map layer for each of the 4 zoomable regions. */
function RegionCartography({ region }: { region: MapRegion }) {
  if (region === "na") {
    return (
      <>
        <rect width={VIEW_W} height={VIEW_H} fill="var(--map-water)" />
        {/* Soft latitude/longitude drafting graticule */}
        <g stroke="var(--map-grid)" strokeWidth="0.75">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
            <line key={`vx-${i}`} x1={(VIEW_W / 10) * i} y1={0} x2={(VIEW_W / 10) * i} y2={VIEW_H} />
          ))}
          {[1, 2, 3, 4, 5].map((i) => (
            <line key={`hy-${i}`} x1={0} y1={(VIEW_H / 6) * i} x2={VIEW_W} y2={(VIEW_H / 6) * i} />
          ))}
        </g>
        <path d={NA_OTHER_PATH} fill="var(--map-land-muted)" stroke="var(--map-coast)" strokeWidth="0.9" strokeLinejoin="round" />
        <path d={NA_CA_PATH} fill="var(--map-land)" stroke="var(--map-coast)" strokeWidth="1.05" strokeLinejoin="round" />
        <path d={NA_US_PATH} fill="var(--map-land)" stroke="var(--map-coast)" strokeWidth="1.05" strokeLinejoin="round" />
        <path d={NA_STATE_BORDERS_PATH} fill="none" stroke="var(--map-border)" strokeWidth="0.65" />
        <path d={NA_COUNTRY_BORDER_PATH} fill="none" stroke="var(--map-border-strong)" strokeWidth="1.15" strokeDasharray="4 3" />
        <path d={NA_GREAT_LAKES_PATH} fill="var(--map-water)" stroke="var(--map-coast)" strokeWidth="0.85" />

        {/* Subtle regional labels */}
        <g fontFamily="var(--font-mono)" fontSize="10" letterSpacing="0.2em" fill="var(--map-label-muted)" opacity="0.7">
          <text x="415" y="135" textAnchor="middle">CANADA</text>
          <text x="435" y="345" textAnchor="middle">UNITED STATES</text>
          <text x="895" y="425" textAnchor="middle">ATLANTIC</text>
          <text x="90" y="435" textAnchor="middle">PACIFIC</text>
        </g>

        {/* Flight arcs from Montréal to Sparks, NV and Harvard */}
        {NA_ARCS.map((arc) => (
          <g key={arc.id}>
            <path d={arc.d} fill="none" stroke="rgba(212,132,47,0.18)" strokeWidth="5.5" strokeLinecap="round" />
            <path
              d={arc.d}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="2"
              strokeDasharray="6 5"
              strokeLinecap="round"
              className="map-flight-arc"
            />
            <g transform={`translate(${arc.lx} ${arc.ly})`}>
              <rect
                x="-46"
                y="-11"
                width="92"
                height="22"
                rx="11"
                fill="#ffffff"
                stroke="var(--map-border-strong)"
                strokeWidth="0.9"
              />
              <text
                x="0"
                y="3.5"
                textAnchor="middle"
                fontSize="10"
                fontWeight="600"
                fontFamily="var(--font-mono)"
                fill="var(--text-on-light)"
              >
                {arc.label} · {arc.dateLabel}
              </text>
            </g>
          </g>
        ))}
      </>
    );
  }

  if (region === "mtl") {
    return (
      <>
        <rect width={VIEW_W} height={VIEW_H} fill="var(--map-water)" />
        <g stroke="var(--map-grid)" strokeWidth="0.65" opacity="0.65">
          {[1, 2, 3, 4, 5, 6, 7].map((i) => (
            <line key={`mx-${i}`} x1={(VIEW_W / 8) * i} y1={0} x2={(VIEW_W / 8) * i} y2={VIEW_H} />
          ))}
          {[1, 2, 3, 4].map((i) => (
            <line key={`my-${i}`} x1={0} y1={(VIEW_H / 5) * i} x2={VIEW_W} y2={(VIEW_H / 5) * i} />
          ))}
        </g>
        {/* Laval & South Shore */}
        <path d={MTL_LAVAL_PATH} fill="var(--map-land-muted)" stroke="var(--map-coast)" strokeWidth="1" strokeLinejoin="round" />
        <path d={MTL_SOUTH_SHORE_PATH} fill="var(--map-land-muted)" stroke="var(--map-coast)" strokeWidth="1" strokeLinejoin="round" />
        {/* Island of Montréal */}
        <path d={MTL_ISLAND_PATH} fill="var(--map-land)" stroke="var(--map-coast)" strokeWidth="1.35" strokeLinejoin="round" />
        <path d={MTL_ISLANDS_PATH} fill="var(--map-land)" stroke="var(--map-coast)" strokeWidth="1" strokeLinejoin="round" />
        {/* Mount Royal Park */}
        <path d={MTL_PARK_PATH} fill="var(--map-park)" stroke="var(--map-park-edge)" strokeWidth="0.9" strokeLinejoin="round" />
        {/* Lachine Canal */}
        <path d={MTL_CANAL_PATH} fill="none" stroke="var(--map-water-deep)" strokeWidth="4" strokeLinecap="round" />
        {/* Highway arteries & bridges */}
        <path d={MTL_HIGHWAYS_PATH} fill="none" stroke="var(--map-road)" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        <path d={MTL_HIGHWAYS_PATH} fill="none" stroke="#ffffff" strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" opacity="0.7" />
        <path d={MTL_BRIDGES_PATH} fill="none" stroke="var(--map-road-strong)" strokeWidth="3.2" strokeLinecap="round" />

        <g fontFamily="var(--font-mono)" fontSize="9.5" letterSpacing="0.16em" fill="var(--map-label-muted)">
          <text x="155" y="72">LAVAL</text>
          <text x="900" y="340" transform="rotate(-54 900 340)">SAINT LAWRENCE RIVER</text>
          <text x="415" y="68">RIVIÈRE DES PRAIRIES</text>
          <text x="645" y="294" fontSize="9" letterSpacing="0.08em" fill="#526b55">Mount Royal</text>
          <text x="145" y="275" fontSize="9" letterSpacing="0.08em" opacity="0.65">SAINT-LAURENT</text>
          <text x="720" y="425" fontSize="9" letterSpacing="0.08em" opacity="0.65">VILLE-MARIE</text>
        </g>
        {/* Minimal highway shields */}
        <g fontFamily="var(--font-mono)" fontSize="8.5" fontWeight="600" fill="var(--map-label-muted)">
          <text x="305" y="220">A-40</text>
          <text x="465" y="395">A-15</text>
          <text x="315" y="478">A-20</text>
        </g>
      </>
    );
  }

  if (region === "sparks") {
    return (
      <>
        <rect width={VIEW_W} height={VIEW_H} fill="var(--map-land)" />
        <g stroke="var(--map-grid)" strokeWidth="0.75">
          {[1, 2, 3, 4, 5, 6, 7].map((i) => (
            <line key={`sx-${i}`} x1={(VIEW_W / 8) * i} y1={0} x2={(VIEW_W / 8) * i} y2={VIEW_H} />
          ))}
          {[1, 2, 3, 4].map((i) => (
            <line key={`sy-${i}`} x1={0} y1={(VIEW_H / 5) * i} x2={VIEW_W} y2={(VIEW_H / 5) * i} />
          ))}
        </g>
        {/* Urban Reno-Sparks & TRIC Industrial Center footprints */}
        <path d={SPARKS_URBAN_PATH} fill="var(--map-urban)" stroke="var(--map-border)" strokeWidth="0.8" />
        <path d={SPARKS_TRIC_ZONE_PATH} fill="rgba(212,132,47,0.09)" stroke="rgba(212,132,47,0.45)" strokeWidth="1" strokeDasharray="4 3" />
        {/* Lakes & Truckee River */}
        <path d={SPARKS_LAKE_TAHOE_PATH} fill="var(--map-water)" stroke="var(--map-coast)" strokeWidth="1.2" />
        <path d={SPARKS_PYRAMID_LAKE_PATH} fill="var(--map-water)" stroke="var(--map-coast)" strokeWidth="1" />
        <path d={SPARKS_RIVER_PATH} fill="none" stroke="var(--map-water-deep)" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        {/* CA / NV State line */}
        <path d={SPARKS_BORDER_PATH} fill="none" stroke="var(--map-border-strong)" strokeWidth="1.6" strokeDasharray="6 4" />
        {/* Highways */}
        <path d={SPARKS_HIGHWAYS_PATH} fill="none" stroke="var(--map-road)" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
        <path d={SPARKS_HIGHWAYS_PATH} fill="none" stroke="#ffffff" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
        <path d={SPARKS_TRIC_ROAD_PATH} fill="none" stroke="var(--accent)" strokeWidth="2.4" strokeLinecap="round" opacity="0.7" />

        <g fontFamily="var(--font-mono)" fontSize="10" letterSpacing="0.16em" fill="var(--map-label-muted)">
          <text x="150" y="140">CALIFORNIA</text>
          <text x="640" y="140">NEVADA</text>
          <text x="295" y="455" fontSize="9.5" letterSpacing="0.12em" fill="#4f6d88">LAKE TAHOE</text>
          <text x="455" y="198" fontSize="8.5" letterSpacing="0.1em">RENO · SPARKS</text>
          <text x="725" y="220" fontSize="8.5" fontWeight="600" fill="var(--text-on-light)">I-80</text>
          <text x="462" y="348" fontSize="8.5" fontWeight="600" fill="var(--text-on-light)">US-395</text>
          <text x="705" y="160" fontSize="8" letterSpacing="0.08em" fill="var(--accent-on-light)">TAHOE-RENO IND. CTR</text>
        </g>
      </>
    );
  }

  // harvard (Cambridge / Boston, MA)
  return (
    <>
      <rect width={VIEW_W} height={VIEW_H} fill="var(--map-land)" />
      {HARVARD_LAND_PATH && <path d={HARVARD_LAND_PATH} fill="var(--map-land)" />}
      <g stroke="var(--map-grid)" strokeWidth="0.75">
        {[1, 2, 3, 4, 5, 6, 7].map((i) => (
          <line key={`hx-${i}`} x1={(VIEW_W / 8) * i} y1={0} x2={(VIEW_W / 8) * i} y2={VIEW_H} />
        ))}
        {[1, 2, 3, 4].map((i) => (
          <line key={`hy2-${i}`} x1={0} y1={(VIEW_H / 5) * i} x2={VIEW_W} y2={(VIEW_H / 5) * i} />
        ))}
      </g>
      {/* Boston Harbor & Rivers */}
      <path d={HARVARD_HARBOR_PATH} fill="var(--map-water)" stroke="var(--map-coast)" strokeWidth="1" />
      <path d={HARVARD_FRESH_POND_PATH} fill="var(--map-water)" stroke="var(--map-coast)" strokeWidth="0.9" />
      <path d={HARVARD_MYSTIC_RIVER_PATH} fill="none" stroke="var(--map-water-deep)" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <path d={HARVARD_CHARLES_RIVER_PATH} fill="none" stroke="var(--map-water-deep)" strokeWidth="9.5" strokeLinecap="round" strokeLinejoin="round" />
      {/* Parks */}
      <path d={HARVARD_YARD_PATH} fill="var(--map-park)" stroke="var(--map-park-edge)" strokeWidth="1" />
      <path d={HARVARD_COMMON_PATH} fill="var(--map-park)" stroke="var(--map-park-edge)" strokeWidth="0.9" />
      {/* Arteries */}
      <path d={HARVARD_HIGHWAYS_PATH} fill="none" stroke="var(--map-road)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <path d={HARVARD_HIGHWAYS_PATH} fill="none" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d={HARVARD_MASS_AVE_PATH} fill="none" stroke="var(--map-road-strong)" strokeWidth="2.2" strokeLinecap="round" opacity="0.65" />

      <g fontFamily="var(--font-mono)" fontSize="9.5" letterSpacing="0.16em" fill="var(--map-label-muted)">
        <text x="415" y="195">CAMBRIDGE</text>
        <text x="645" y="340">BOSTON</text>
        <text x="845" y="255" fill="#4f6d88">BOSTON</text>
        <text x="845" y="272" fill="#4f6d88">HARBOR</text>
        <text x="465" y="328" fontSize="8.5" fill="#4f6d88" letterSpacing="0.1em">CHARLES RIVER</text>
        <text x="625" y="395" fontSize="8" fill="#526b55" letterSpacing="0.08em">Boston Common</text>
        <text x="470" y="396" fontSize="8.5" fontWeight="600" fill="var(--text-on-light)">I-90</text>
        <text x="665" y="135" fontSize="8.5" fontWeight="600" fill="var(--text-on-light)">I-93</text>
      </g>
    </>
  );
}

export default function JourneyMap({ id }: { id: string }) {
  const [region, setRegion] = useState<MapRegion>("na");
  const [selectedId, setSelectedId] = useState<string>("na-montreal");
  const [activeMilestoneIdx, setActiveMilestoneIdx] = useState<number>(0);
  const [filter, setFilter] = useState<MapFilter>("All");
  const [touring, setTouring] = useState(false);

  // Camera zoom/pan state inside the active region
  const [cam, setCam] = useState({ zoom: 1, x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [transitionKey, setTransitionKey] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ pointerId: number; startX: number; startY: number; camX: number; camY: number; captured: boolean } | null>(null);
  const timelineRef = useRef<HTMLDivElement>(null);

  const pins = PINS_BY_REGION[region];
  const selected: MapPin = useMemo(
    () => pins.find((p) => p.id === selectedId) ?? pins[pins.length - 1],
    [pins, selectedId]
  );

  const clampedIdx = Math.min(activeMilestoneIdx, Math.max(0, selected.milestones.length - 1));
  const activeMilestone = selected.milestones[clampedIdx] ?? selected.milestones[0];
  const meta = REGION_META[region];

  // Switch between North America / Montréal / Sparks / Harvard with smooth fly-to transition
  const flyToRegion = useCallback((nextRegion: MapRegion, nextPinId?: string, nextMilestoneId?: string) => {
    setRegion(nextRegion);
    const targetPins = PINS_BY_REGION[nextRegion];
    const targetPin =
      (nextPinId ? targetPins.find((p) => p.id === nextPinId) : undefined) ??
      (nextRegion === "na"
        ? targetPins.find((p) => p.id === "na-montreal")
        : nextRegion === "mtl"
          ? targetPins.find((p) => p.id === "mtl-lockheed")
          : targetPins[0]) ??
      targetPins[0];
    setSelectedId(targetPin.id);
    if (nextMilestoneId) {
      const mIdx = targetPin.milestones.findIndex((m) => m.id === nextMilestoneId);
      setActiveMilestoneIdx(mIdx >= 0 ? mIdx : 0);
    } else {
      setActiveMilestoneIdx(0);
    }
    setCam({ zoom: 1, x: 0, y: 0 });
    setTransitionKey((k) => k + 1);
  }, []);

  const jumpToTimelineStop = useCallback(
    (stop: TimelineStop) => {
      setTouring(false);
      if (stop.region !== region) {
        flyToRegion(stop.region, stop.pinId, stop.milestoneId);
      } else {
        setSelectedId(stop.pinId);
        const pin = PINS_BY_REGION[stop.region].find((p) => p.id === stop.pinId);
        const mIdx = pin?.milestones.findIndex((m) => m.id === stop.milestoneId) ?? 0;
        setActiveMilestoneIdx(mIdx >= 0 ? mIdx : 0);
      }
      // Keep the active timeline chip gently in view
      window.requestAnimationFrame(() => {
        const el = timelineRef.current?.querySelector<HTMLElement>(`[data-tl-id="${stop.id}"]`);
        el?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
      });
    },
    [region, flyToRegion]
  );

  // Filtered timeline list
  const visibleTimeline = useMemo(
    () => (filter === "All" ? TIMELINE_STOPS : TIMELINE_STOPS.filter((s) => s.category === filter)),
    [filter]
  );

  const currentTimelineIdx = useMemo(
    () => visibleTimeline.findIndex((s) => s.pinId === selected.id && s.milestoneId === activeMilestone?.id),
    [visibleTimeline, selected.id, activeMilestone?.id]
  );

  const stepChronology = useCallback(
    (dir: 1 | -1) => {
      setTouring(false);
      if (visibleTimeline.length === 0) return;
      const nextIdx =
        currentTimelineIdx === -1
          ? dir === 1
            ? 0
            : visibleTimeline.length - 1
          : (currentTimelineIdx + dir + visibleTimeline.length) % visibleTimeline.length;
      jumpToTimelineStop(visibleTimeline[nextIdx]);
    },
    [visibleTimeline, currentTimelineIdx, jumpToTimelineStop]
  );

  // Auto-play tour through the chronological journey
  useEffect(() => {
    if (!touring || visibleTimeline.length === 0) return;
    const timer = window.setInterval(() => {
      const idx = visibleTimeline.findIndex((s) => s.pinId === selectedId && s.milestoneId === activeMilestone?.id);
      const next = visibleTimeline[(idx + 1) % visibleTimeline.length];
      if (next.region !== region) {
        flyToRegion(next.region, next.pinId, next.milestoneId);
      } else {
        setSelectedId(next.pinId);
        const pin = PINS_BY_REGION[next.region].find((p) => p.id === next.pinId);
        const mIdx = pin?.milestones.findIndex((m) => m.id === next.milestoneId) ?? 0;
        setActiveMilestoneIdx(mIdx >= 0 ? mIdx : 0);
      }
    }, 3400);
    return () => window.clearInterval(timer);
  }, [touring, visibleTimeline, selectedId, activeMilestone?.id, region, flyToRegion]);

  // Clamp pan so map edges never float loose
  const clampPan = (zoom: number, x: number, y: number) => {
    if (zoom <= 1.01) return { zoom: 1, x: 0, y: 0 };
    const maxX = ((zoom - 1) * 50) / zoom;
    const maxY = ((zoom - 1) * 50) / zoom;
    return {
      zoom,
      x: Math.max(-maxX, Math.min(maxX, x)),
      y: Math.max(-maxY, Math.min(maxY, y)),
    };
  };

  const adjustZoom = (delta: number) => {
    setCam((c) => {
      const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round((c.zoom + delta) * 100) / 100));
      return clampPan(nextZoom, c.x, c.y);
    });
  };

  // Drag-to-pan (defers setPointerCapture until > 6px movement so pin clicks never get swallowed!)
  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || cam.zoom <= 1.02) return;
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      camX: cam.x,
      camY: cam.y,
      captured: false,
    };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (!d.captured && Math.hypot(dx, dy) < 6) return;
    if (!d.captured) {
      d.captured = true;
      setIsDragging(true);
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const pxPctX = (dx / rect.width) * 100;
    const pxPctY = (dy / rect.height) * 100;
    setCam((c) => clampPan(c.zoom, d.camX + pxPctX / c.zoom, d.camY + pxPctY / c.zoom));
  };

  const endDrag = () => {
    dragRef.current = null;
    setIsDragging(false);
  };

  // Ctrl/Cmd + wheel zoom only (never hijacks plain page scroll)
  const handleWheel = (e: WheelEvent<HTMLDivElement>) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    adjustZoom(e.deltaY < 0 ? 0.25 : -0.25);
  };

  const handlePinClick = (pin: MapPin) => {
    setTouring(false);
    if (region === "na" && pin.id === selected.id && pin.zoomToRegion) {
      // Clicking the already-selected hub jumps right into it!
      flyToRegion(pin.zoomToRegion);
      return;
    }
    setSelectedId(pin.id);
    setActiveMilestoneIdx(0);
  };

  return (
    <section
      id={id}
      data-theme="light"
      aria-labelledby="journey-map-heading"
      className="white scroll-mt-16 border-t border-[var(--border)] px-4 py-12 sm:px-6 sm:py-16 md:px-10 xl:px-16"
    >
      <div className="mx-auto max-w-[1360px]">
        {/* Editorial header + single crisp category toolbar */}
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2
              id="journey-map-heading"
              className="reveal-heading text-[clamp(2rem,4.5vw,3.5rem)]"
            >
              Where I&apos;ve built.
            </h2>
            <p className="mt-2.5 max-w-[58ch] text-[15px] leading-relaxed text-[var(--text-secondary)] sm:text-[17px]">
              Jump into Montréal, Sparks, Nevada, or Harvard University to explore internships, hackathons, and talks with dates and logos.
            </p>
          </div>

          <div
            role="toolbar"
            aria-label="Filter locations by category"
            className="inline-flex max-w-full flex-wrap items-center gap-1 rounded-[12px] border border-[var(--border-light)] bg-[var(--bg-light)] p-1 self-start lg:self-end"
          >
            {FILTERS.map((f) => {
              const on = filter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setFilter(f.id)}
                  className={`min-h-10 rounded-[8px] px-3.5 text-[13px] font-medium transition-colors ${
                    on
                      ? "bg-[var(--text)] text-[var(--bg)] shadow-xs"
                      : "text-[var(--text-secondary)] hover:text-[var(--text)]"
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Full-width Studio Cartography Stage (NO bulky right sidebar!) */}
        <div className="map-stage-shell mt-7 overflow-hidden rounded-[22px] border border-[var(--border-light)] shadow-[0_24px_60px_-34px_rgba(15,23,42,0.22)]">
          {/* Mobile-only clean top breadcrumb bar (prevents overlapping pins on narrow phones) */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-light)] bg-white px-3 py-2 md:hidden">
            <nav aria-label="Map zoom level" className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => flyToRegion("na", region === "mtl" ? "na-montreal" : region === "sparks" ? "na-sparks" : "na-harvard")}
                className={`inline-flex min-h-8 items-center gap-1 rounded-[7px] px-2 text-[12px] font-semibold transition-colors ${
                  region === "na"
                    ? "bg-[var(--text)] text-white"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-light)] hover:text-[var(--text)]"
                }`}
              >
                {region !== "na" ? <ArrowLeft aria-hidden="true" className="h-3 w-3" /> : <Compass aria-hidden="true" className="h-3 w-3 text-[var(--accent)]" />}
                <span>North America</span>
              </button>
              {region !== "na" && (
                <>
                  <span aria-hidden="true" className="px-0.5 text-xs text-[var(--text-tertiary)]">/</span>
                  <span className="inline-flex min-h-8 items-center rounded-[7px] bg-[var(--text)] px-2 text-[12px] font-semibold text-white">
                    {meta.shortLabel}
                  </span>
                </>
              )}
            </nav>
            <span className="font-mono text-[9.5px] uppercase tracking-[0.06em] text-[var(--text-tertiary)]">
              {meta.scaleNote}
            </span>
          </div>

          {/* Interactive Map Canvas */}
          <div
            ref={stageRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onWheel={handleWheel}
            className={`relative aspect-[16/10] w-full overflow-hidden select-none sm:aspect-[1000/560] ${
              cam.zoom > 1.02 ? (isDragging ? "cursor-grabbing" : "cursor-grab") : "cursor-default"
            }`}
            style={{ backgroundColor: "var(--map-water)" }}
          >
            {/* Transformable world layer (vector map + crisp HTML logo medallions move together) */}
            <div
              key={transitionKey}
              className="map-camera-plane relative h-full w-full"
              style={{
                transform: `scale(${cam.zoom}) translate3d(${cam.x}%, ${cam.y}%, 0)`,
                transition: isDragging ? "none" : "transform 420ms cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            >
              <svg
                viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
                role="img"
                aria-label={`${meta.label} interactive map`}
                className="block h-full w-full"
                preserveAspectRatio="xMidYMid slice"
              >
                <RegionCartography region={region} />
              </svg>

              {/* Crisp HTML Logo Medallion Pins */}
              <div className="pointer-events-none absolute inset-0">
                {pins.map((pin) => {
                  const isActive = pin.id === selected.id;
                  const matched = pinMatchesFilter(pin, filter);
                  const leftPct = (pin.x / VIEW_W) * 100;
                  const topPct = (pin.y / VIEW_H) * 100;
                  const labelPos =
                    pin.labelSide === "top"
                      ? "bottom-full left-1/2 mb-1.5 -translate-x-1/2"
                      : pin.labelSide === "left"
                        ? "right-full top-1/2 mr-2 -translate-y-1/2"
                        : pin.labelSide === "right"
                          ? "left-full top-1/2 ml-2 -translate-y-1/2"
                          : "top-full left-1/2 mt-1.5 -translate-x-1/2";

                  return (
                    <div
                      key={pin.id}
                      style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                      className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 transition-opacity duration-200 ${
                        matched ? "opacity-100" : "opacity-25"
                      } ${isActive ? "z-30" : "z-20 hover:z-30"}`}
                    >
                      <button
                        type="button"
                        aria-label={`${pin.name} (${pin.dateRange})`}
                        aria-pressed={isActive}
                        onClick={() => handlePinClick(pin)}
                        onDoubleClick={() => {
                          if (pin.zoomToRegion) flyToRegion(pin.zoomToRegion);
                        }}
                        className="group relative flex items-center justify-center focus:outline-none"
                      >
                        {/* Active radar halo */}
                        {isActive && (
                          <span
                            aria-hidden="true"
                            className="map-pin-halo pointer-events-none absolute -inset-2 rounded-[14px] border-2 border-[var(--accent)]"
                          />
                        )}

                        {pin.clusterLogos && region === "na" ? (
                          /* Stacked multi-logo Montréal hub badge */
                          <span
                            className={`inline-flex items-center rounded-[14px] bg-white p-1 pr-2 shadow-[0_10px_24px_-8px_rgba(15,23,42,0.34)] transition-transform duration-200 group-hover:scale-105 ${
                              isActive
                                ? "ring-2 ring-[var(--accent)] scale-105"
                                : "border border-black/10"
                            }`}
                          >
                            <span className="flex -space-x-2">
                              {pin.clusterLogos.map((l, i) => (
                                <OrgLogo key={i} spec={l} className="h-7 w-7 sm:h-8 sm:w-8 ring-2 ring-white" rounded="rounded-[8px]" />
                              ))}
                            </span>
                            <span className="ml-1.5 rounded-full bg-[var(--text)] px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-white">
                              9
                            </span>
                          </span>
                        ) : (
                          /* Single crisp org logo medallion */
                          <span
                            className={`relative inline-flex items-center justify-center rounded-[10px] bg-white p-[2px] shadow-[0_8px_20px_-6px_rgba(15,23,42,0.32)] transition-transform duration-200 group-hover:scale-110 sm:rounded-[11px] sm:p-[3px] ${
                              isActive
                                ? "ring-2 ring-[var(--accent)] scale-110"
                                : "border border-black/10"
                            }`}
                          >
                            <OrgLogo
                              spec={pin.logo}
                              className={isActive ? "h-7 w-7 sm:h-9 sm:w-9" : "h-6 w-6 sm:h-8 sm:w-8"}
                              rounded="rounded-[7px] sm:rounded-[8px]"
                            />
                            {pin.milestones.length > 1 && (
                              <span className="absolute -right-1.5 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-[var(--text)] px-1 font-mono text-[8.5px] font-semibold tabular-nums text-white ring-2 ring-white sm:h-4.5 sm:min-w-4.5 sm:text-[9px]">
                                {pin.milestones.length}
                              </span>
                            )}
                          </span>
                        )}

                        {/* Crisp floating label + date pill (on small phones, only show active pin label to prevent clutter) */}
                        <span
                          className={`pointer-events-none absolute whitespace-nowrap rounded-[7px] border px-2 py-0.5 text-[11px] font-semibold leading-tight shadow-[0_4px_12px_-4px_rgba(15,23,42,0.22)] transition-colors ${labelPos} ${
                            isActive
                              ? "border-[var(--text)] bg-[var(--text)] text-white"
                              : "hidden border-black/10 bg-white/95 text-[var(--text)] group-hover:border-[var(--accent)] sm:inline-flex sm:items-center"
                          }`}
                        >
                          <span>{pin.shortName}</span>
                          {region === "na" && (
                            <span className={`ml-1.5 font-mono text-[9.5px] font-medium ${isActive ? "text-white/75" : "text-[var(--text-tertiary)]"}`}>
                              {pin.id === "na-sparks" ? "Jun '26" : pin.id === "na-harvard" ? "Oct '26" : "2024–26"}
                            </span>
                          )}
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Top-left floating Breadcrumb / Jump-Out Pill (desktop/tablet) */}
            <nav
              aria-label="Map zoom level"
              className="pointer-events-auto absolute left-3 top-3 z-40 hidden flex-wrap items-center gap-1 rounded-[12px] border border-black/10 bg-white/92 p-1 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.28)] backdrop-blur-md md:flex sm:left-4 sm:top-4"
            >
              <button
                type="button"
                onClick={() => flyToRegion("na", region === "mtl" ? "na-montreal" : region === "sparks" ? "na-sparks" : "na-harvard")}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-[8px] px-2.5 text-[12px] font-semibold transition-colors ${
                  region === "na"
                    ? "bg-[var(--text)] text-white"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-light)] hover:text-[var(--text)]"
                }`}
              >
                {region !== "na" ? <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" /> : <Compass aria-hidden="true" className="h-3.5 w-3.5 text-[var(--accent)]" />}
                <span>North America</span>
              </button>
              {region !== "na" && (
                <>
                  <span aria-hidden="true" className="px-0.5 text-xs text-[var(--text-tertiary)]">/</span>
                  <span className="inline-flex min-h-9 items-center rounded-[8px] bg-[var(--text)] px-2.5 text-[12px] font-semibold text-white">
                    {meta.shortLabel}
                  </span>
                </>
              )}
              <span className="hidden pr-2 pl-1 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--text-tertiary)] md:inline">
                {meta.scaleNote}
              </span>
            </nav>

            {/* Top-right Quick Region Jump Buttons (Desktop) */}
            <div className="pointer-events-auto absolute right-3 top-3 z-40 hidden items-center gap-1 rounded-[12px] border border-black/10 bg-white/92 p-1 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.28)] backdrop-blur-md md:flex sm:right-4 sm:top-4">
              {(
                [
                  { id: "mtl", label: "Montréal", logo: LOGOS.poly },
                  { id: "sparks", label: "Sparks, NV", logo: LOGOS.tesla },
                  { id: "harvard", label: "Harvard", logo: LOGOS.harvard },
                ] as const
              ).map((hub) => {
                const active = region === hub.id;
                return (
                  <button
                    key={hub.id}
                    type="button"
                    onClick={() => {
                      setTouring(false);
                      flyToRegion(hub.id);
                    }}
                    className={`inline-flex min-h-9 items-center gap-1.5 rounded-[8px] pl-1.5 pr-2.5 text-[12px] font-semibold transition-colors ${
                      active
                        ? "bg-[var(--text)] text-white"
                        : "text-[var(--text-secondary)] hover:bg-[var(--bg-light)] hover:text-[var(--text)]"
                    }`}
                  >
                    <OrgLogo spec={hub.logo} className="h-5 w-5" rounded="rounded-[5px]" />
                    <span>{hub.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Bottom-right floating Zoom Controls (desktop/tablet so mobile pins stay unobstructed) */}
            <div className="pointer-events-auto absolute bottom-3 right-3 z-40 hidden flex-col overflow-hidden rounded-[12px] border border-black/10 bg-white/92 shadow-[0_8px_24px_-12px_rgba(15,23,42,0.28)] backdrop-blur-md md:flex sm:bottom-4 sm:right-4">
              <button
                type="button"
                aria-label="Zoom in"
                disabled={cam.zoom >= MAX_ZOOM}
                onClick={() => adjustZoom(0.4)}
                className="grid h-10 w-10 place-items-center text-[var(--text)] transition-colors hover:bg-[var(--bg-light)] disabled:opacity-35"
              >
                <Plus aria-hidden="true" className="h-4 w-4" />
              </button>
              <span className="h-px bg-black/8" aria-hidden="true" />
              <button
                type="button"
                aria-label="Zoom out"
                disabled={cam.zoom <= MIN_ZOOM}
                onClick={() => adjustZoom(-0.4)}
                className="grid h-10 w-10 place-items-center text-[var(--text)] transition-colors hover:bg-[var(--bg-light)] disabled:opacity-35"
              >
                <Minus aria-hidden="true" className="h-4 w-4" />
              </button>
              {region !== "na" && (
                <>
                  <span className="h-px bg-black/8" aria-hidden="true" />
                  <button
                    type="button"
                    aria-label="Zoom back out to North America"
                    title="Zoom out to North America"
                    onClick={() => flyToRegion("na", region === "mtl" ? "na-montreal" : region === "sparks" ? "na-sparks" : "na-harvard")}
                    className="grid h-10 w-10 place-items-center text-[var(--accent-on-light)] transition-colors hover:bg-[var(--bg-light)]"
                  >
                    <ZoomOut aria-hidden="true" className="h-4 w-4" />
                  </button>
                </>
              )}
            </div>

            {/* Desktop Floating Inspector Card (bottom-center-left over Texas/Gulf on NA so Sparks NV, Montréal & Harvard all stay 100% visible!) */}
            <aside
              aria-label="Selected location details"
              className={`pointer-events-auto absolute bottom-4 z-40 hidden w-[352px] rounded-[16px] border border-black/10 bg-white/94 p-4 shadow-[0_18px_42px_-20px_rgba(15,23,42,0.34)] backdrop-blur-md lg:block ${
                region === "na" ? "left-[23%]" : "left-4"
              }`}
            >
              <InspectorCardContent
                pin={selected}
                milestone={activeMilestone}
                milestoneIdx={clampedIdx}
                onSelectMilestone={setActiveMilestoneIdx}
                onJumpIn={selected.zoomToRegion ? () => flyToRegion(selected.zoomToRegion!) : undefined}
                onJumpOut={region !== "na" ? () => flyToRegion("na", region === "mtl" ? "na-montreal" : region === "sparks" ? "na-sparks" : "na-harvard") : undefined}
                onPrev={() => stepChronology(-1)}
                onNext={() => stepChronology(1)}
              />
            </aside>
          </div>

          {/* Mobile/Tablet Docked Inspector Card (sits cleanly under the map so pins are never obscured) */}
          <div className="border-t border-[var(--border-light)] bg-white p-4 lg:hidden">
            {/* Compact region quick-switcher on mobile */}
            <div className="mb-3 flex flex-wrap gap-1.5 md:hidden">
              {(
                [
                  { id: "na", label: "Overview" },
                  { id: "mtl", label: "Montréal (9)" },
                  { id: "sparks", label: "Sparks, NV" },
                  { id: "harvard", label: "Harvard" },
                ] as const
              ).map((hub) => (
                <button
                  key={hub.id}
                  type="button"
                  onClick={() => {
                    setTouring(false);
                    flyToRegion(hub.id);
                  }}
                  className={`min-h-9 rounded-[8px] border px-2.5 text-[12px] font-medium transition-colors ${
                    region === hub.id
                      ? "border-[var(--text)] bg-[var(--text)] text-white"
                      : "border-[var(--border-light)] bg-[var(--bg-light)] text-[var(--text-secondary)]"
                  }`}
                >
                  {hub.label}
                </button>
              ))}
            </div>
            <InspectorCardContent
              pin={selected}
              milestone={activeMilestone}
              milestoneIdx={clampedIdx}
              onSelectMilestone={setActiveMilestoneIdx}
              onJumpIn={selected.zoomToRegion ? () => flyToRegion(selected.zoomToRegion!) : undefined}
              onJumpOut={region !== "na" ? () => flyToRegion("na", region === "mtl" ? "na-montreal" : region === "sparks" ? "na-sparks" : "na-harvard") : undefined}
              onPrev={() => stepChronology(-1)}
              onNext={() => stepChronology(1)}
            />
          </div>

          {/* Chronological Date Timeline Strip (2024 → 2025 → 2026) */}
          <div className="flex flex-col gap-3 border-t border-[var(--border-light)] bg-[var(--surface-light)] px-3 py-3 sm:flex-row sm:items-center sm:px-4">
            <div className="flex shrink-0 items-center justify-between gap-2 sm:justify-start sm:border-r sm:border-[var(--border-light)] sm:pr-3">
              <button
                type="button"
                onClick={() => setTouring((t) => !t)}
                className={`inline-flex min-h-10 items-center gap-1.5 rounded-[9px] border px-3 text-[12px] font-semibold transition-colors ${
                  touring
                    ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]"
                    : "border-[var(--border-light)] bg-[var(--bg-light)] text-[var(--text)] hover:border-black/25"
                }`}
              >
                {touring ? <Pause aria-hidden="true" className="h-3.5 w-3.5" /> : <Play aria-hidden="true" className="h-3.5 w-3.5 text-[var(--accent-on-light)]" />}
                <span>{touring ? "Pause" : "Play journey"}</span>
              </button>
              <span className="font-mono text-[10.5px] tabular-nums text-[var(--text-tertiary)] sm:hidden">
                2024 – 2026
              </span>
            </div>

            <div
              ref={timelineRef}
              className="map-timeline-scroll flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0"
              aria-label="Chronological journey timeline"
            >
              {YEARS.map((year) => {
                const items = visibleTimeline.filter((s) => s.year === year);
                if (items.length === 0) return null;
                return (
                  <div key={year} className="flex shrink-0 items-center gap-1.5">
                    <span className="pl-1 pr-0.5 font-mono text-[10.5px] font-semibold tabular-nums text-[var(--text-tertiary)]">
                      {year}
                    </span>
                    {items.map((stop) => {
                      const active = stop.pinId === selected.id && stop.milestoneId === activeMilestone?.id;
                      return (
                        <button
                          key={stop.id}
                          type="button"
                          data-tl-id={stop.id}
                          aria-pressed={active}
                          onClick={() => jumpToTimelineStop(stop)}
                          className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-[10px] border pl-1.5 pr-2.5 text-left transition-all ${
                            active
                              ? "border-[var(--text)] bg-[var(--text)] text-white shadow-sm"
                              : "border-[var(--border-light)] bg-[var(--bg-light)]/60 text-[var(--text)] hover:border-[var(--accent)] hover:bg-white"
                          }`}
                        >
                          <OrgLogo spec={stop.logo} className="h-5.5 w-5.5" rounded="rounded-[6px]" />
                          <span className="flex flex-col leading-none">
                            <span className="text-[11.5px] font-semibold whitespace-nowrap">{stop.label}</span>
                            <span className={`mt-0.5 font-mono text-[9.5px] tabular-nums whitespace-nowrap ${active ? "text-white/75" : "text-[var(--text-tertiary)]"}`}>
                              {stop.shortDate}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function InspectorCardContent({
  pin,
  milestone,
  milestoneIdx,
  onSelectMilestone,
  onJumpIn,
  onJumpOut,
  onPrev,
  onNext,
}: {
  pin: MapPin;
  milestone: MapPin["milestones"][number];
  milestoneIdx: number;
  onSelectMilestone: (idx: number) => void;
  onJumpIn?: () => void;
  onJumpOut?: () => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  return (
    <div>
      {/* Header: Logo + Place + Date Badge */}
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex min-w-0 items-start gap-2.5">
          <OrgLogo spec={milestone.logo} className="h-10 w-10 shadow-xs" rounded="rounded-[10px]" />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-[5px] bg-[var(--bg-light)] px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums text-[var(--text-on-light)]">
                {milestone.date}
              </span>
              {milestone.highlight && (
                <span className="rounded-[5px] bg-[rgba(212,132,47,0.14)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--accent-on-light)]">
                  {milestone.highlight}
                </span>
              )}
            </div>
            <h3 className="mt-1 text-[16px] font-semibold leading-snug text-[var(--text)]">
              {milestone.title}
            </h3>
            <p className="mt-0.5 flex items-center gap-1 truncate text-[11.5px] text-[var(--text-secondary)]">
              <MapPinIcon aria-hidden="true" className="h-3 w-3 shrink-0 text-[var(--accent-on-light)]" />
              <span className="truncate">{pin.locationLabel}</span>
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            aria-label="Previous milestone"
            onClick={onPrev}
            className="grid h-8 w-8 place-items-center rounded-[7px] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-light)] hover:text-[var(--text)]"
          >
            <ChevronLeft aria-hidden="true" className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Next milestone"
            onClick={onNext}
            className="grid h-8 w-8 place-items-center rounded-[7px] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-light)] hover:text-[var(--text)]"
          >
            <ChevronRight aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Role + concise description */}
      <p className="mt-2.5 text-[12px] font-medium text-[var(--accent-on-light)]">
        {milestone.role}
      </p>
      <p className="mt-1 text-[13px] leading-relaxed text-[var(--text-secondary)] line-clamp-3">
        {milestone.detail}
      </p>

      {/* Multi-milestone switcher inside a hub (Polytechnique, Concordia, Montréal) */}
      {pin.milestones.length > 1 && (
        <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[var(--border-light)] pt-2.5">
          {pin.milestones.map((m, idx) => {
            const on = idx === milestoneIdx;
            return (
              <button
                key={m.id}
                type="button"
                aria-pressed={on}
                onClick={() => onSelectMilestone(idx)}
                className={`inline-flex min-h-8 items-center gap-1.5 rounded-[7px] border pl-1 pr-2 text-[11px] font-medium transition-colors ${
                  on
                    ? "border-[var(--text)] bg-[var(--text)] text-white"
                    : "border-[var(--border-light)] bg-[var(--bg-light)]/70 text-[var(--text-secondary)] hover:border-black/25 hover:text-[var(--text)]"
                }`}
              >
                <OrgLogo spec={m.logo} className="h-4 w-4" rounded="rounded-[4px]" />
                <span className="max-w-[110px] truncate">{m.shortDate}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Action footer */}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-light)] pt-3">
        <div className="flex flex-wrap items-center gap-2">
          {onJumpIn && (
            <button
              type="button"
              onClick={onJumpIn}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-[8px] bg-[var(--text)] px-3 text-[12px] font-semibold text-white transition-colors hover:bg-black"
            >
              <ZoomIn aria-hidden="true" className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Jump in</span>
            </button>
          )}
          {milestone.href && (
            <Link
              href={milestone.href}
              className={`inline-flex min-h-9 items-center gap-1 rounded-[8px] px-3 text-[12px] font-semibold transition-colors ${
                onJumpIn
                  ? "border border-[var(--border-light)] bg-white text-[var(--text)] hover:border-black/30"
                  : "bg-[var(--text)] text-white hover:bg-black"
              }`}
            >
              <span>Read case study</span>
              <ArrowUpRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          )}
          {!onJumpIn && onJumpOut && (
            <button
              type="button"
              onClick={onJumpOut}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-[8px] border border-[var(--border-light)] bg-white px-2.5 text-[12px] font-medium text-[var(--text-secondary)] transition-colors hover:border-black/25 hover:text-[var(--text)]"
            >
              <ZoomOut aria-hidden="true" className="h-3.5 w-3.5" />
              <span>Overview</span>
            </button>
          )}
        </div>
        <span className="hidden font-mono text-[9.5px] tabular-nums text-[var(--text-tertiary)] sm:inline">
          {pin.coordsLabel.split(",")[0]}
        </span>
      </div>
    </div>
  );
}
