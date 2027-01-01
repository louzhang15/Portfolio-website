"use client";

import { ArrowLeft, ArrowUpRight, Download, FileText, GitBranch, ExternalLink } from "lucide-react";
import Link from "next/link";
import { Fragment, useState } from "react";
import type { PortfolioItem } from "@/lib/portfolio";
import { CONTACT, OpenTo, SOCIAL } from "@/components/prototype/stage";
import { DRAWINGS, FOCUS, allProjects, photoFor, splitMetric } from "@/components/prototype/projectData";
import LunarEngineering from "./LunarEngineering";
import "@/components/prototype/prototype.css";
import { DeepDive, Tradeoffs } from "./CaseStudyDeepDive";
import TechTimeline from "./deepDives/TechTimeline";
import { techDiveFor } from "./deepDives";
import CadViewer from "./cad/CadViewer";

/**
 * Case study page in the homepage's "Machined Product" system (portfolio/DESIGN.md): light page, Archivo set wide
 * for headings, one kapton accent, crisp hairlines. Everything is visible on first paint; the title's word mask is
 * the page's one entrance.
 */

const WRAP = "mx-auto w-full max-w-[1480px] px-6 md:px-10 xl:px-16";

// ── details text → structured blocks ─────────────────────────────────────────
// The data writes headings in capitals ("WHY WE BUILT IT", "RESULTS (no-hindsight replays)") and bullets as "• ".
type Block = { kind: "p"; text: string } | { kind: "h"; text: string } | { kind: "ul"; items: string[] };

const isHeading = (line: string) => {
  const head = line.split("(")[0].trim();
  return head.length > 2 && head.length < 48 && /[A-Z]/.test(head) && head === head.toUpperCase() && !/[.:]$/.test(head);
};

const sentenceCase = (line: string) => {
  const i = line.indexOf("(");
  const head = (i > 0 ? line.slice(0, i) : line).trim().toLowerCase();
  const rest = i > 0 ? ` ${line.slice(i)}` : "";
  return head.charAt(0).toUpperCase() + head.slice(1) + rest;
};

// videos and the portfolio PDF open in the in-page overlay (MediaOverlay, PdfOverlay); other links open a new tab
const opensIn = (href: string) => (/youtube\.com|youtu\.be|portfolio-pages\/portfolio\.pdf/.test(href) ? "(opens in a viewer)" : "(opens in a new tab)");

function parseDetails(details: string): Block[] {
  const blocks: Block[] = [];
  for (const raw of details.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    if (/^[•\-–]\s*/.test(line)) {
      const text = line.replace(/^[•\-–]\s*/, "");
      const last = blocks[blocks.length - 1];
      if (last?.kind === "ul") last.items.push(text);
      else blocks.push({ kind: "ul", items: [text] });
    } else if (isHeading(line)) {
      blocks.push({ kind: "h", text: sentenceCase(line) });
    } else {
      blocks.push({ kind: "p", text: line });
    }
  }
  return blocks;
}

function Details({ text }: { text: string }) {
  const blocks = parseDetails(text);
  // the first sentence is the summary; the rest of a long first paragraph reads at body size
  const [opening, ...others] = blocks[0]?.kind === "p" ? blocks[0].text.split(/(?<=[.!?])\s+(?=[A-Z])/) : [];
  const rest = others.join(" ");
  return (
    <div className="max-w-[60ch] text-pretty text-base leading-[1.65] text-[var(--text-secondary)]">
      {blocks.map((b, i) => {
        if (b.kind === "h")
          return (
            <h3 key={i} className="mb-4 mt-12 text-2xl text-[var(--text)] first:mt-0">
              {b.text}
            </h3>
          );
        if (b.kind === "ul")
          return (
            <ul key={i} className="my-6 space-y-4">
              {b.items.map((item, j) => (
                <li key={j} className="relative pl-6">
                  <span aria-hidden className="absolute left-0 top-[0.72em] h-px w-3 bg-[var(--accent)]" />
                  {item}
                </li>
              ))}
            </ul>
          );
        return (
          <Fragment key={i}>
            {i === 0 && <p className="text-2xl leading-[1.4] text-[var(--text)]">{opening}</p>}
            {(i > 0 || rest) && <p className="my-6">{i > 0 ? b.text : rest}</p>}
          </Fragment>
        );
      })}
    </div>
  );
}

// ── pieces ───────────────────────────────────────────────────────────────────
function LinkIcon({ kind }: { kind?: string }) {
  return kind === "github" ? <GitBranch aria-hidden className="h-4 w-4" /> : <ExternalLink aria-hidden className="h-4 w-4" />;
}

const BTN =
  "group inline-flex min-h-[44px] items-center gap-2 rounded-[10px] border px-6 py-2 text-base font-medium transition-[transform,background-color,border-color,box-shadow] duration-200 motion-safe:hover:-translate-y-px motion-safe:active:translate-y-0";
const BTN_PRIMARY = `${BTN} border-black/30 bg-[var(--text)] text-[var(--bg)] hover:bg-black`;
const BTN_GHOST = `${BTN} border-[var(--border-hover)] bg-[rgba(var(--bg-rgb),.72)] text-[var(--text)] hover:border-[var(--text-tertiary)] hover:bg-[var(--bg)]`;

/** Back to the homepage chapter this page belongs to. */
const backTo = (item: PortfolioItem) => {
  const group = allProjects.find((p) => p.id === item.id)?.group;
  if (!group) return { href: "/#chapter-experience", label: "All roles" };
  return { href: group === "Hardware & robotics" ? "/#chapter-projects" : "/#chapter-software", label: "All projects" };
};

function TopBar({ item }: { item: PortfolioItem }) {
  const back = backTo(item);
  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-[var(--border)] bg-[rgba(var(--bg-rgb),.95)] bg-linear-to-b from-white/45 to-transparent shadow-[0_1px_4px_rgba(0,0,0,.04)] backdrop-blur-xl backdrop-saturate-150">
      <div className="mx-auto grid h-12 max-w-[1480px] grid-cols-[1fr_auto_1fr] items-center gap-4 px-6 md:px-10 xl:px-16">
        <Link
          href={back.href}
          className="group inline-flex min-h-[44px] items-center gap-2 justify-self-start whitespace-nowrap text-sm text-[var(--text-secondary)] transition-colors hover:text-[var(--text)]"
        >
          <ArrowLeft aria-hidden className="h-4 w-4 transition-transform duration-200 motion-safe:group-hover:-translate-x-0.5" />
          {back.label}
        </Link>
        <Link href="/" className="wide inline-flex min-h-[44px] items-center whitespace-nowrap text-base tracking-tight text-[var(--text)]">
          Louis Zhang
        </Link>
        <span className="hidden max-w-[220px] truncate justify-self-end text-sm text-[var(--text-tertiary)] md:block">{item.title}</span>
      </div>
    </header>
  );
}

/** With a `photo` the picture is the whole first screen and the title, result and buttons sit on one sheet of glass over it. */
function Hero({ item, logo, photo, hasHardwareDetails }: { item: PortfolioItem; logo: string | null; photo: string | null; hasHardwareDetails: boolean }) {
  const isLunar = item.slug === "lunar-transport-system";
  // every hero reads: category, title, meta row, buttons, then the media frame. The subtitle often carries the date already; say it once
  // the sector reads as the first fact under the title (no label above a heading)
  const meta = [item.displaySector, ...item.subtitle.split(" · "), item.date && !item.subtitle.includes(item.date) ? item.date : ""].filter(
    (m, i, all) => Boolean(m) && all.indexOf(m) === i,
  );
  const words = item.title.split(" ");
  const lead = photo ? metricCells(item).find((c) => c.caption) : undefined;
  const Box = photo ? "div" : "section";
  const copy = (
    <Box className={photo ? "min-w-0" : `${WRAP} pb-10 pt-28 md:pt-36`}>
      {logo && (
        // logos come with their own ground (red Tesla, navy Lockheed), so the tile is the logo itself
        <img src={logo} alt={`${item.title} logo`} width={88} height={56} className="mb-4 h-14 w-[88px] rounded-[var(--radius-md)] border border-[var(--border)] object-cover" />
      )}
      <h1 className={`text-balance text-[var(--text)] ${photo ? "text-title" : "max-w-[14ch] text-display leading-[1.06]"}`}>
        {words.map((w, i) => (
          <Fragment key={i}>
            <span className="word-mask">
              <span style={{ animationDelay: `${0.05 + i * 0.06}s` }}>{w}</span>
            </span>
            {i < words.length - 1 ? " " : ""}
          </Fragment>
        ))}
      </h1>
      {isLunar ? (
        <>
          <p className="mt-4 max-w-[60ch] text-base text-[var(--text)]">
            A 3 m telescoping tube links a lunar greenhouse to a habitat. A wagon on rails inside carries fresh produce through it. I led the seven-student team that designed the tube’s structure and fitted in parts from four partner teams.
          </p>
          <dl className="mt-4 grid max-w-3xl grid-cols-2 gap-x-8 gap-y-4 text-sm max-sm:hidden sm:grid-cols-4">
            {[["Role", "Team lead, structure and integration"], ["Program", "Canadian Space Agency (CSA) LEAP OASIS challenge"], ["School", "Polytechnique Montréal"], ["When", "Jan. to Apr. 2025"]].map(([k, v]) => (
              <div key={k}>
                <dt className="text-[var(--text-secondary)]">{k}</dt>
                <dd className="mt-1 text-[var(--text)]">{v}</dd>
              </div>
            ))}
          </dl>
        </>
      ) : (
        <ul className="mt-4 flex max-w-3xl flex-wrap gap-x-4 gap-y-1 text-base leading-[1.5] text-[var(--text-secondary)] sm:gap-x-8">
          {meta.filter((m) => !lead || !m.includes(lead.value)).map((m) => (
            <li key={m}>
              {m}
            </li>
          ))}
        </ul>
      )}
      {(isLunar || hasHardwareDetails || item.links.length > 0 || item.documents.length > 0) && (
        <div className="mt-6 flex flex-wrap gap-2 sm:gap-4">
          {isLunar && <a href="#lunar-engineering" className={BTN_PRIMARY}>See the engineering work</a>}
          {isLunar && item.documents.map((d) => (
            <a key={d.href} href={d.href} target="_blank" rel="noopener noreferrer" className={BTN_GHOST}>
              <FileText aria-hidden className="h-4 w-4" />
              {d.label}
              <span className="sr-only">{opensIn(d.href)}</span>
            </a>
          ))}
          {hasHardwareDetails && <a href="#hardware-details" className={BTN_PRIMARY}>Explore the hardware</a>}
          {!isLunar && item.links.map((link, i) => (
            <a key={`${link.href}-${i}`} href={link.href} target="_blank" rel="noopener noreferrer" className={i === 0 && !hasHardwareDetails ? BTN_PRIMARY : BTN_GHOST}>
              <LinkIcon kind={link.kind} />
              {link.label}
              <ArrowUpRight aria-hidden className="h-3.5 w-3.5 transition-transform duration-200 motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:translate-x-0.5" />
              <span className="sr-only">{opensIn(link.href)}</span>
            </a>
          ))}
          {item.documents.filter((d) => d.download).map((d) => (
            <a key={d.href} href={d.href} download className={BTN_GHOST}>
              <Download aria-hidden className="h-4 w-4" />
              Download the {d.label.replace(/ \(.*\)$/, "").toLowerCase()}
              <span className="sr-only"> (PDF)</span>
            </a>
          ))}
        </div>
      )}
    </Box>
  );
  if (!photo) return copy;
  return (
    <section className="relative flex min-h-[100svh] flex-col justify-end overflow-hidden bg-[var(--mat-ink)] px-4 pb-4 pt-[40svh] md:px-10 md:pb-10 xl:px-16">
      <img
        src={photo}
        alt={`${item.title}, featured image`}
        width={1600}
        height={900}
        fetchPriority="high"
        decoding="async"
        // Nursie's photo is portrait: on phones it is raised so the radar board clears the glass
        className={`absolute inset-x-0 w-full object-cover ${item.id === "P-5" ? "max-md:-top-[35%] max-md:h-[135%] md:top-0 md:h-full" : "top-0 h-full"}`}
        style={{ objectPosition: FOCUS[item.id] }}
      />
      <div className="glass relative mx-auto grid w-full max-w-[1352px] gap-6 p-6 md:p-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-16">
        {copy}
        {lead && (
          <p className="text-base text-[var(--text)] max-lg:-order-1">
            <span className={`wide block whitespace-nowrap leading-none tabular-nums ${lead.value.length > 6 ? "text-title" : "text-display"}`}>{lead.value}</span>
            <span className="mt-2 block max-w-[32ch]">{lead.caption}</span>
          </p>
        )}
      </div>
    </section>
  );
}

const metricCells = (item: PortfolioItem) => item.metrics.slice(0, 4).map(splitMetric);

/** The measured results. Under a photo hero the lead number is already on the glass, so only the others show. */
function Specs({ item, led }: { item: PortfolioItem; led: boolean }) {
  const all = metricCells(item);
  const shown = led ? all.find((c) => c.caption) : undefined;
  const cells = all.filter((c) => c !== shown);
  const nums = cells.filter((c) => c.caption);
  const phrases = cells.filter((c) => !c.caption);
  if (!cells.length) return null;
  const [lead, ...rest] = nums;
  return (
    <div className={`${WRAP} ${led ? "mt-8 md:mt-16" : "mt-12"}`}>
      <div className={led ? "" : "border-t border-[var(--border)] pt-8"}>
        {lead && (
          <div className="grid gap-x-12 gap-y-6 lg:grid-cols-[auto_minmax(0,1fr)] lg:items-end">
            <dl className="flex flex-col-reverse justify-end gap-2">
              <dt className="text-base text-[var(--text)]">{lead.caption}</dt>
              <dd className="wide text-title leading-none tabular-nums text-[var(--text)]">{lead.value}</dd>
            </dl>
            {rest.length > 0 && (
              <dl className="grid grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-3">
                {rest.map((c) => (
                  <div key={c.value + c.caption} className="flex flex-col-reverse justify-end gap-1">
                    <dt className="text-sm text-[var(--text)]">{c.caption}</dt>
                    <dd className="wide text-2xl leading-8 tabular-nums text-[var(--text)]">{c.value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        )}
        {phrases.length > 0 && (
          <ul className={`flex flex-wrap gap-x-8 gap-y-2 text-base text-[var(--text)] ${lead ? "mt-6 border-t border-[var(--border)] pt-4" : ""}`}>
            {phrases.map((c) => (
              <li key={c.value}>{c.value}</li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function Gallery({ item, src }: { item: PortfolioItem; src: string[] }) {
  const pages = src.some((s) => s.includes("/portfolio-pages/full/"));
  // portrait photos (Nursie's sensor shots) get a portrait frame instead of a wide crop; measured once each loads
  const [tall, setTall] = useState<Record<string, boolean>>({});
  const measure = (s: string, el: HTMLImageElement | null) => {
    if (!el?.complete || !el.naturalWidth) return;
    const t = el.naturalHeight > el.naturalWidth;
    setTall((m) => (m[s] === t ? m : { ...m, [s]: t }));
  };
  const allTall = !pages && src.length > 1 && src.every((s) => tall[s]);
  if (!src.length) return null;
  return (
    <section className="light mt-24 py-20 md:py-28">
      <div className={WRAP}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-balance text-title">{pages ? "Portfolio pages" : "Gallery"}</h2>
          {pages && item.documents[0] && (
            <a href={item.documents[0].href} target="_blank" rel="noopener noreferrer" className={BTN_GHOST}>
              Full PDF
              <span className="sr-only"> {opensIn(item.documents[0].href)}</span>
            </a>
          )}
        </div>
        <div className={`mt-10 grid gap-6 ${pages ? "mx-auto max-w-[940px]" : allTall ? "sm:grid-cols-2 lg:grid-cols-3" : src.length > 1 ? "md:grid-cols-2" : ""}`}>
          {src.map((s, i) => (
            <a
              key={s}
              data-lead={!pages && !allTall && src.length % 2 === 1 && i === 0 ? "" : undefined}
              href={s}
              target="_blank"
              rel="noopener noreferrer"
              className="group block overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border-light)] bg-white data-[lead]:md:col-span-2 shadow-[0_1px_0_rgba(0,0,0,.03),0_24px_48px_-28px_rgba(0,0,0,.28)] transition-[transform,box-shadow] duration-300 hover:-translate-y-0.5 hover:shadow-[0_1px_0_rgba(0,0,0,.03),0_36px_60px_-28px_rgba(0,0,0,.35)]"
            >
              <div className={pages ? "aspect-[8.5/11] p-2" : allTall ? "aspect-[3/4] overflow-hidden" : "aspect-[16/10] overflow-hidden group-data-[lead]:md:aspect-[2/1]"}>
                <img
                  src={s}
                  alt={pages ? `${item.title}, portfolio page ${i + 1}` : `${item.title}, image ${i + 1}`}
                  width={pages ? 850 : 1600}
                  height={pages ? 1100 : 1000}
                  loading="lazy"
                  decoding="async"
                  ref={(el) => measure(s, el)}
                  onLoad={(e) => measure(s, e.currentTarget)}
                  className={`h-full w-full ${pages || (tall[s] && !allTall) ? "object-contain" : "object-cover transition-transform duration-300 ease-out group-hover:scale-[1.025]"}`}
                />
              </div>
              <span className="sr-only">(opens full size in a new tab)</span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

function Related({ item, related: all }: { item: PortfolioItem; related: PortfolioItem[] }) {
  // a card without a picture reads as a broken box, so only projects with one are suggested
  const related = all.filter((r) => r.image ?? r.gallery[0]);
  if (!related.length) return null;
  return (
    <section className={`${WRAP} py-20 md:py-28`}>
      <h2 className="text-balance text-title">More in {item.displaySector.toLowerCase()}</h2>
      <ul className={`mt-10 grid gap-6 sm:grid-cols-2 ${related.length >= 3 ? "lg:grid-cols-3" : ""}`}>
        {related.map((rel) => {
          const thumb = rel.image ?? rel.gallery[0];
          return (
            <li key={rel.id}>
              <Link href={`/portfolio/${rel.slug}`} className="group block">
                <div className="aspect-[16/10] overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border-light)] bg-[var(--bg-light)]">
                  {thumb && (
                    <img
                      src={thumb}
                      alt=""
                      width={800}
                      height={500}
                      loading="lazy"
                      decoding="async"
                      className={`h-full w-full transition-transform duration-300 ease-out group-hover:scale-[1.03] ${
                        thumb.includes("/logo/") ? "object-contain p-10" : "object-cover"
                      }`}
                    />
                  )}
                </div>
                <h3 className="mt-4 flex items-center justify-between gap-4 text-2xl text-[var(--text)]">
                  {rel.title}
                  <ArrowUpRight aria-hidden className="h-4 w-4 shrink-0 text-[var(--accent-on-light)] transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </h3>
                <p className="mt-1 text-base text-[var(--text-tertiary)]">{rel.metrics[0] ?? rel.subtitle.split(" · ").join(", ")}</p>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Footer({ item }: { item: PortfolioItem }) {
  const back = backTo(item);
  return (
    <footer className="border-t border-[var(--border)]">
      <div className={`${WRAP} flex flex-col gap-8 py-16 md:flex-row md:items-end md:justify-between`}>
        <div>
          <h2 className="text-title">Let&apos;s build the next one.</h2>
          <OpenTo className="mt-6" />
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4 text-base [&>a]:inline-flex [&>a]:min-h-[44px] [&>a]:items-center">
          <a href={`mailto:${CONTACT.email}`} className="link font-medium">
            {CONTACT.email}
          </a>
          <div className="flex items-center gap-2">
            {SOCIAL.map((s) => (
              <a
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${s.label} (opens in a new tab)`}
                title={s.label}
                className="flex h-11 w-11 items-center justify-center rounded-[12px] border border-[var(--border)] text-[var(--text)] transition-[transform,background-color,color,border-color] duration-300 hover:-translate-y-0.5 hover:border-[var(--text)] hover:bg-[var(--text)] hover:text-[var(--bg)]"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                  <path d={s.path} />
                </svg>
              </a>
            ))}
          </div>
          <Link href={back.href} className="text-[var(--text-secondary)] transition-colors hover:text-[var(--text)]">
            {back.label}
          </Link>
        </div>
      </div>
    </footer>
  );
}

// ============================================================================
export default function ProjectCaseStudy({ item, related }: { item: PortfolioItem; related: PortfolioItem[] }) {
  const isLunar = item.slug === "lunar-transport-system";
  const hasHardwareDetails = item.id === "P-3" || item.id === "P-5" || item.id === "P-15";
  // a real photo leads when there is one; a page of the PDF deck stays in the gallery
  const heroSrc = photoFor(item.id) ?? item.image ?? item.gallery[0] ?? null;
  const heroIsPage = heroSrc?.includes("/portfolio-pages/full/") ?? false;
  const heroIsLogo = heroSrc?.includes("/logo/") ?? false;
  // diagrams, drawings and CAD show whole in the frame; photos and screenshots fill it
  const heroWhole = DRAWINGS.has(item.id) || /\/diagrams\/|drawing|cutaway/.test(heroSrc ?? "");
  const photo = heroSrc && !heroIsPage && !heroIsLogo && !heroWhole ? heroSrc : null;
  // a page or logo already shown as the hero isn't repeated in the gallery
  const gallery = item.gallery.filter((s) => !(heroIsLogo && s === heroSrc));

  return (
    <main className="proto min-h-screen overflow-x-clip">
      <TopBar item={item} />
      <Hero item={item} logo={heroIsLogo ? heroSrc : null} photo={photo} hasHardwareDetails={hasHardwareDetails} />

      {heroSrc && !photo && !heroIsPage && !heroIsLogo && (
        <img
          src={heroSrc}
          alt={`${item.title}, featured image`}
          width={1600}
          height={900}
          fetchPriority="high"
          decoding="async"
          className="h-[56.25vw] max-h-[84svh] w-full bg-white object-contain p-4 md:p-8"
        />
      )}

      <Specs item={item} led={Boolean(photo)} />

      <CadViewer id={item.id} title={item.title} />

      {isLunar && <LunarEngineering demos={item.links} />}

      {!isLunar && (
      <section className={`${WRAP} mt-20 grid gap-8 md:mt-28 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-16`}>
        <aside className="max-lg:contents lg:sticky lg:top-24 lg:self-start">
          <h2 className="text-balance text-title">Overview</h2>
          {/* phones and tablets read the story first, then the tools and documents */}
          <div className="max-lg:order-1">
          {item.skills.length > 0 && (
            <>
              <h3 className="mt-10 text-base font-medium [font-stretch:100%] text-[var(--text-tertiary)]">Tools and skills</h3>
              <ul className="mt-4 flex flex-wrap gap-2">
                {item.skills.map((s) => (
                  <li key={s} className="rounded-[var(--radius-sm)] border border-[var(--border)] px-2 py-1 text-sm text-[var(--text-secondary)]">
                    {s}
                  </li>
                ))}
              </ul>
            </>
          )}
          {item.documents.length > 0 && (
            <>
              <h3 className="mt-10 text-base font-medium [font-stretch:100%] text-[var(--text-tertiary)]">Documents</h3>
              <ul className="mt-4 border-t border-[var(--border)]">
                {item.documents.map((d) => (
                  <li key={d.href} className="border-b border-[var(--border)]">
                    <a href={d.href} {...(d.download ? { download: true } : { target: "_blank", rel: "noopener noreferrer" })} className="group flex min-h-[48px] items-center gap-4 text-base text-[var(--text)]">
                      <FileText aria-hidden className="h-4 w-4 text-[var(--text-tertiary)]" />
                      <span className="flex-1">{d.label}</span>
                      {d.download ? (
                        <Download aria-hidden className="h-4 w-4 text-[var(--accent-on-light)]" />
                      ) : (
                        <ArrowUpRight aria-hidden className="h-4 w-4 text-[var(--accent-on-light)] transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                      )}
                      <span className="sr-only">{d.download ? "(downloads the file)" : opensIn(d.href)}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </>
          )}
          </div>
        </aside>
        <Details text={item.details} />
      </section>
      )}

      {!isLunar && (
        <>
          {/* a single decision card reads as unfinished; the timeline's own decisions stage covers it */}
          <Tradeoffs id={item.id} min={techDiveFor(item.id) ? 2 : 1} />
          {techDiveFor(item.id) ? (
            <TechTimeline dive={techDiveFor(item.id)!} anchor={hasHardwareDetails ? "hardware-details" : undefined} />
          ) : (
            <DeepDive id={item.id} anchor={hasHardwareDetails ? "hardware-details" : undefined} />
          )}
          <Gallery item={item} src={gallery} />
        </>
      )}
      {isLunar && techDiveFor(item.id) && <TechTimeline dive={techDiveFor(item.id)!} collapsed="Full engineering record: stages, calculations and drawings" />}
      <Related item={item} related={related} />
      <Footer item={item} />
    </main>
  );
}
