export default function LunarRailTransit() {
  return (
    <figure className="lunar-transit-stage mt-12 rounded-[var(--radius-xl)] border border-[var(--border-light)] shadow-[0_24px_48px_-32px_rgba(0,0,0,0.28)] sm:mt-14">
      <figcaption className="sr-only">
        Scroll-linked cross-section diagram of the CSA LEAP produce wagon traveling along the 3.0 m telescoping lunar rail between greenhouse and habitat.
      </figcaption>

      {/* Upper light horizon: watermark, station markers, and scroll-driven produce wagon */}
      <div className="relative overflow-x-clip rounded-t-[calc(var(--radius-xl)-1px)] bg-[var(--surface)] pb-0 pt-7 sm:pt-9">
        <div
          aria-hidden="true"
          className="pointer-events-none select-none overflow-hidden whitespace-nowrap px-5 font-mono text-[clamp(1.65rem,5.2vw,4.25rem)] font-bold uppercase leading-none tracking-[0.14em] text-[var(--text)] opacity-[0.06] sm:px-8"
        >
          3.0 M · LUNAR TRANSIT
        </div>

        <div className="flex items-end justify-between gap-2 px-5 pt-3 font-mono text-[11px] tabular-nums text-[var(--text-tertiary)] sm:px-8">
          <span>0.0 m · Greenhouse airlock</span>
          <span className="hidden sm:inline">1.5 m · Telescoping joint</span>
          <span>3.0 m · Habitat airlock</span>
        </div>

        <div className="lunar-transit-track relative mt-3 h-[54px] w-full overflow-hidden sm:h-[58px]">
          {/* Subtle vertical datum ticks at 0%, 50%, and 100% */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-5 top-2 border-l border-dashed border-[var(--border-hover)] sm:left-8"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-1/2 top-2 -translate-x-1/2 border-l border-dashed border-[var(--border-hover)]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 right-5 top-2 border-r border-dashed border-[var(--border-hover)] sm:right-8"
          />

          <div className="lunar-wagon-carrier relative h-full w-full will-change-transform">
            <svg
              width="136"
              height="48"
              viewBox="0 0 136 48"
              aria-hidden="true"
              className="absolute bottom-0 left-0 block"
            >
              {/* Produce compartment body */}
              <rect
                x="10"
                y="6"
                width="116"
                height="28"
                rx="4"
                fill="var(--mat-alu-hi)"
                stroke="var(--mat-graphite)"
                strokeWidth="1.5"
              />
              {/* Structural rib lines & recessed cargo bay */}
              <rect
                x="18"
                y="12"
                width="28"
                height="16"
                rx="2"
                fill="var(--mat-alu-mid)"
                fillOpacity="0.28"
                stroke="var(--mat-steel)"
                strokeWidth="1"
              />
              <rect
                x="54"
                y="12"
                width="28"
                height="16"
                rx="2"
                fill="var(--mat-alu-mid)"
                fillOpacity="0.28"
                stroke="var(--mat-steel)"
                strokeWidth="1"
              />
              <rect
                x="90"
                y="12"
                width="28"
                height="16"
                rx="2"
                fill="var(--mat-alu-mid)"
                fillOpacity="0.28"
                stroke="var(--mat-steel)"
                strokeWidth="1"
              />
              {/* Side fairing / latch accents */}
              <rect x="4" y="21" width="6" height="8" rx="1" fill="var(--mat-graphite)" />
              <rect x="126" y="21" width="6" height="8" rx="1" fill="var(--mat-graphite)" />
              {/* Kapton-orange telemetry stripe */}
              <rect x="11" y="29" width="114" height="3" fill="var(--accent)" />
              {/* Chassis / bogie deck */}
              <rect x="16" y="34" width="104" height="5" rx="1.5" fill="var(--mat-graphite)" />
              {/* Leading & trailing bogie wheel assemblies resting cleanly on y = 48 */}
              <g>
                <circle cx="32" cy="40" r="8" fill="var(--mat-graphite)" />
                <circle cx="32" cy="40" r="4.25" fill="var(--mat-steel)" />
                <circle cx="32" cy="40" r="1.8" fill="var(--accent)" />
              </g>
              <g>
                <circle cx="104" cy="40" r="8" fill="var(--mat-graphite)" />
                <circle cx="104" cy="40" r="4.25" fill="var(--mat-steel)" />
                <circle cx="104" cy="40" r="1.8" fill="var(--accent)" />
              </g>
            </svg>
          </div>
        </div>

        {/* Sharp horizon rail datum line */}
        <div aria-hidden="true" className="relative flex h-[3px] w-full items-center bg-[var(--mat-alu-mid)]">
          <span className="block h-px w-full bg-[var(--accent)] opacity-85" />
        </div>
      </div>

      {/* Lower dark graphite telemetry band */}
      <div className="on-dark rounded-b-[calc(var(--radius-xl)-1px)] bg-[var(--mat-graphite)] px-5 py-5 sm:px-8 sm:py-6">
        <dl className="grid gap-5 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-[var(--border)]">
          <div className="sm:pr-6">
            <dt className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--text-secondary)]">
              Telescoping span
            </dt>
            <dd className="mt-1.5 text-lg font-semibold tabular-nums text-[var(--text)]">
              3.0 m deployed
            </dd>
            <dd className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              Two 1.52 m 6061-T6 aluminum sections · 42% launch volume savings (0.65 to 0.38 m³)
            </dd>
          </div>

          <div className="sm:px-6">
            <dt className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--text-secondary)]">
              Prototype wheel gap
            </dt>
            <dd className="mt-1.5 text-lg font-semibold tabular-nums text-[var(--text)]">
              1.90 mm clearance
            </dd>
            <dd className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              Inside the 2 mm target · nested solid-in-hollow powered rails
            </dd>
          </div>

          <div className="sm:pl-6">
            <dt className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--text-secondary)]">
              Structure leadership
            </dt>
            <dd className="mt-1.5 text-lg font-semibold tabular-nums text-[var(--text)]">
              7-person team
            </dd>
            <dd className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
              4 partner teams integrated across 3 CSA LEAP design reviews
            </dd>
          </div>
        </dl>
      </div>
    </figure>
  );
}
