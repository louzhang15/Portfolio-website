const STATS = [
  { value: "3", label: "Engineering internships", note: "Tesla, Lockheed Martin and the City of Montréal" },
  { value: "3", label: "Hackathon wins", note: "HackHarvard, ConUHacks and RoboHacks" },
  { value: "42%", label: "Smaller when packed for launch", note: "Lunar Transport System" },
  { value: "1,498.5 g", label: "Interactive Robot mass", note: "Under its 1,500 g limit" },
] as const;

/** Four measured facts between the portfolio book and the work history. */
export default function VerifiedSpecsStrip() {
  return (
    <section
      aria-label="Highlights"
      data-theme="light"
      className="white border-t border-[var(--border-light)] bg-[var(--bg)] px-6 py-10 sm:py-12 md:px-10 xl:px-16"
    >
      <dl className="mx-auto grid max-w-[1352px] grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4 lg:gap-x-0">
        {STATS.map((s, i) => (
          <div key={s.label} className={i > 0 ? "lg:border-l lg:border-[var(--border-light)] lg:pl-6" : "lg:pr-6"}>
            <dt className="text-sm text-[var(--text-secondary)]">{s.label}</dt>
            <dd className="mt-1 text-3xl font-semibold tracking-tight text-[var(--text)] tabular-nums sm:text-4xl">
              {s.value}
            </dd>
            <dd className="mt-1 text-sm text-[var(--text-secondary)] [text-wrap:pretty]">{s.note}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
