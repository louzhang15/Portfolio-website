import Image from "next/image";
import Link from "next/link";
import type { Stop, WorldData } from "./driveData";

const SECTIONS: { kind: Stop["kind"]; title: string }[] = [
  { kind: "internship", title: "Internships" },
  { kind: "project", title: "Projects" },
  { kind: "win", title: "Hackathon wins" },
  { kind: "community", title: "Community" },
];

function Row({ stop }: { stop: Stop }) {
  if (!stop.href) {
    // no case study: show the role, with its outside links
    return (
      <li className="grid grid-cols-[12px_1fr] gap-4 border-b border-[#1d2321]/10 py-4">
        <span className="mt-1.5 h-3 w-3 shrink-0 self-start rounded-[3px]" style={{ background: stop.accent }} aria-hidden />
        <span className="min-w-0">
          <span className="block font-label text-lg font-bold leading-tight text-[#1d2321]">{stop.title}</span>
          <span className="mt-0.5 block font-label text-[13px] font-semibold text-[#5b625e]">{stop.kicker}</span>
          <span className="mt-1 block text-sm leading-snug text-[#5b625e]">{stop.line}</span>
          {stop.links.length > 0 && (
            <span className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
              {stop.links.map((l) => (
                <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className="font-label text-sm font-semibold underline decoration-[#1d2321]/30 underline-offset-4 hover:decoration-[#1d2321]">
                  {l.label} ↗
                </a>
              ))}
            </span>
          )}
        </span>
      </li>
    );
  }
  return (
    <li>
      <Link
        href={stop.href ?? "/"}
        className="group grid grid-cols-[12px_1fr_auto] items-center gap-4 border-b border-[#1d2321]/10 py-4 transition-colors hover:bg-[#1d2321]/[0.03] focus-visible:bg-[#1d2321]/[0.05] focus-visible:outline-none"
      >
        <span className="mt-1.5 h-3 w-3 shrink-0 self-start rounded-[3px]" style={{ background: stop.accent }} aria-hidden />
        <span className="min-w-0">
          <span className="block font-label text-lg font-bold leading-tight text-[#1d2321]">{stop.title}</span>
          <span className="mt-0.5 block font-label text-[13px] font-semibold text-[#5b625e]">{stop.kicker}</span>
          <span className="mt-1 block text-sm leading-snug text-[#5b625e]">{stop.line}</span>
        </span>
        <span className="pr-1 text-sm font-semibold text-[#1d2321] transition-transform group-hover:translate-x-0.5" aria-hidden>
          →
        </span>
      </Link>
    </li>
  );
}

/** the same world as a plain list: for reduced motion, no WebGL, or anyone who prefers reading */
export default function DriveList({ world, onDrive, notice }: { world: WorldData; onDrive?: () => void; notice?: string }) {
  const contact = world.stops.find((s) => s.kind === "contact");
  const featured = world.stops.find((s) => s.featureImage && s.href);
  return (
    <main className="min-h-dvh bg-[#e7ecdf] px-4 pb-16 pt-[calc(env(safe-area-inset-top)+1.25rem)] text-[#1d2321] sm:px-8">
      <div className="mx-auto max-w-2xl">
        <div className="flex items-center justify-between gap-4">
          <Link href="/" className="inline-flex min-h-11 items-center font-label text-sm font-semibold text-[#1d2321]/70 hover:text-[#1d2321]">
            ← Portfolio
          </Link>
          {onDrive && (
            <button
              type="button"
              onClick={onDrive}
              className="min-h-11 rounded-[6px] border border-[#1d2321]/20 bg-[#fbfaf6] px-3 py-1.5 font-label text-sm font-semibold hover:border-[#1d2321]/40"
            >
              Drive instead
            </button>
          )}
        </div>
        {notice && (
          <p role="alert" className="mt-4 rounded-[6px] border border-[#1d2321]/20 bg-[#fbfaf6] px-4 py-3 text-base">
            {notice}
          </p>
        )}
        <h1 className="mt-8 font-label text-4xl font-bold tracking-tight sm:text-5xl">Louis Zhang</h1>
        <p className="mt-2 text-[#5b625e]">Mechanical engineering, Polytechnique Montréal</p>
        {contact && <p className="mt-1 font-semibold text-[#a43e21]">{contact.line}</p>}

        {featured?.href && featured.featureImage && (
          <section className="mt-7" aria-labelledby="featured-drive-project">
            <Link
              href={featured.href}
              className="group grid overflow-hidden rounded-[6px] border border-[#1d2321]/20 bg-[#fbfaf6] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1d2321] sm:grid-cols-[1fr_1.35fr]"
            >
              <div className="relative aspect-[2/1] bg-[#d4d9cf] sm:aspect-auto">
                <Image src={featured.featureImage} alt="The structure team’s lunar transport bench prototype" fill sizes="(max-width: 639px) calc(100vw - 2rem), 286px" className="object-cover object-[50%_30%]" />
              </div>
              <div className="p-4 sm:p-5">
                <h2 id="featured-drive-project" className="font-label text-2xl font-bold leading-tight">{featured.title}</h2>
                <p className="mt-1 font-label text-[13px] font-semibold text-[#5b625e]">{featured.kicker}</p>
                <p className="mt-2 text-sm leading-relaxed text-[#3d4441]">{featured.line}</p>
                <span className="mt-3 inline-flex items-center gap-2 font-label text-sm font-bold group-hover:underline group-focus-visible:underline">
                  Explore the engineering case study
                </span>
              </div>
            </Link>
          </section>
        )}

        {SECTIONS.map((section) => {
          const items = world.stops.filter((s) => s.kind === section.kind && s.id !== featured?.id);
          if (items.length === 0) return null;
          return (
            <section key={section.kind} className="mt-10">
              <h2 className="border-b border-[#1d2321] pb-2 font-label text-sm font-semibold">{section.title}</h2>
              <ul>
                {items.map((s) => (
                  <Row key={s.id} stop={s} />
                ))}
              </ul>
            </section>
          );
        })}

        {contact && (
          <section className="mt-10">
            <h2 className="border-b border-[#1d2321] pb-2 font-label text-sm font-semibold">Contact</h2>
            <div className="flex flex-wrap gap-x-6 gap-y-2 pt-4">
              {contact.links.map((l) => (
                <a
                  key={l.label}
                  href={l.href}
                  target={l.href.startsWith("http") ? "_blank" : undefined}
                  rel={l.href.startsWith("http") ? "noreferrer" : undefined}
                  className="font-label font-semibold underline decoration-[#1d2321]/30 underline-offset-4 hover:decoration-[#1d2321]"
                >
                  {l.label}
                </a>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
