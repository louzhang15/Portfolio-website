import Link from "next/link";

import { ALSO_COMPETED, COMMUNITY, FOCUS, SCHOLARSHIPS, WINS, allProjects } from "./projectData";

/** A photo or screenshot from the winning project, filling its tile. */
function WinImage({ slug, image }: { slug: string; image?: string }) {
  const item = allProjects.find((p) => p.slug === slug);
  const src = image ?? item?.image;
  if (!item || !src) return null;
  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-safe:group-hover:scale-[1.03]"
      style={{ objectPosition: slug === "trace" ? "center top" : FOCUS[item.id] ?? "center" }}
    />
  );
}

type Row = { key: string; logo?: string; logoBg?: string; title: string; org: string; meta?: string; href?: string };

/** One list of the record: a small mark, what it was, who gave it. `money` sets the amount as the fact that matters. */
function Record({ title, rows, money }: { title: string; rows: Row[]; money?: boolean }) {
  return (
    <div>
      <h3 className="text-2xl text-[var(--text-on-light)]">{title}</h3>
      <ul className="mt-4">
        {rows.map((r) => {
          const body = (
            <>
              <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-[var(--border-light)]" style={{ background: r.logoBg ?? "#ffffff" }}>
                {r.logo && <img src={r.logo} alt="" width={48} height={48} loading="lazy" decoding="async" className="h-full w-full object-contain p-1" />}
              </span>
              <span className="min-w-0 flex-1">
                {money && r.meta && <span className="wide block text-2xl leading-8 tabular-nums text-[var(--text-on-light)]">{r.meta}</span>}
                <span className="block text-base font-semibold leading-6 text-[var(--text-on-light)] group-hover:underline">{r.title}</span>
                <span className="block text-sm text-[var(--text-on-light-secondary)]">{[r.org, money ? "" : r.meta].filter(Boolean).join(", ")}</span>
              </span>
            </>
          );
          return (
            <li key={r.key} className="border-t border-[var(--border-light)]">
              {r.href ? (
                <Link href={r.href} className="group flex items-start gap-4 py-4">
                  {body}
                </Link>
              ) : (
                <div className="flex items-start gap-4 py-4">{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Static chapter: the three wins as an edge-to-edge wall with the prize on glass, then the rest of the record as lists. */
export default function WinsChapter({ id }: { id: string }) {
  return (
    <section id={id} data-theme="light" className="white pb-16 pt-16 md:pb-24 md:pt-24">
      <div className="mx-auto flex max-w-[1480px] flex-wrap items-end justify-between gap-x-8 gap-y-4 px-6 md:px-10 xl:px-16">
        <h2 className="reveal-heading text-title">
          <span className="block">Three hackathon wins.</span>
        </h2>
        <p className="max-w-[26rem] text-base text-[var(--text-on-light-secondary)]">Each project was built over a hackathon weekend and has a full case study.</p>
      </div>

      <ol className="relative z-[36] mt-8 grid md:mt-12 md:grid-cols-3">
        {WINS.map((w) => (
          <li key={w.event}>
            <Link href={`/portfolio/${w.slug}`} className="group relative flex aspect-[4/5] max-h-[72svh] w-full flex-col justify-end overflow-hidden bg-[var(--mat-ink)] p-4 focus-visible:-outline-offset-4">
              <WinImage slug={w.slug} image={w.image} />
              <span className="glass relative block p-4 text-sm text-[var(--text)] lg:p-6">
                <span role="heading" aria-level={3} className="wide block text-2xl leading-8">
                  {w.prize}
                </span>
                <span className="mt-2 block text-base font-semibold group-hover:underline">{w.project}</span>
                <span className="block">{[w.event, w.sponsor, w.date].filter(Boolean).join(", ")}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>

      <div className="mx-auto mt-16 grid max-w-[1480px] gap-x-8 gap-y-16 px-6 md:mt-24 md:grid-cols-2 md:px-10 lg:grid-cols-3 lg:gap-x-16 xl:px-16">
        <Record
          title="Also built at hackathons"
          rows={ALSO_COMPETED.map((c) => ({ key: c.event, logo: c.logo, logoBg: c.logoBg, title: c.project, org: c.event, meta: c.date, href: `/portfolio/${c.slug}` }))}
        />
        <Record title="Beyond the hackathons" rows={COMMUNITY.map((r) => ({ ...r, key: r.title + r.org }))} />
        <Record title="Scholarships" money rows={SCHOLARSHIPS.map((r) => ({ ...r, key: r.title }))} />
      </div>
    </section>
  );
}
