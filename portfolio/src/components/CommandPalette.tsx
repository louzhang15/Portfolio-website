"use client";

import {
  ArrowRight,
  Briefcase,
  CarFront,
  Check,
  Copy,
  FileText,
  FolderKanban,
  LayoutGrid,
  Navigation,
  Search,
} from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { internships } from "@/lib/portfolio";
import { routeStart } from "@/components/FeedbackLayer";
import { openPortfolioPdf } from "@/components/PdfOverlay";
import { allProjects } from "./prototype/projectData";
import { CONTACT } from "./prototype/stage";
import "./prototype/prototype.css";

type PaletteGroup = "Quick actions" | "Projects" | "Internships" | "Sections";

type PaletteItem = {
  id: string;
  group: PaletteGroup;
  title: string;
  subtitle: string;
  badge: string;
  keywords: string;
  kind: "route" | "hash" | "pdf" | "copy-email";
  href?: string;
};

const OPEN_EVENT = "portfolio:open-palette";

export function openCommandPalette() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(OPEN_EVENT));
  }
}

const SECTION_ITEMS: PaletteItem[] = [
  { id: "sec-intro", group: "Sections", title: "Intro", subtitle: "Hero overview & 3D watch", badge: "Section", keywords: "top home hero watch", kind: "hash", href: "/#chapter-intro" },
  { id: "sec-exp", group: "Sections", title: "Experience", subtitle: "Tesla, Lockheed Martin, City of Montréal", badge: "Section", keywords: "work internships career laptop", kind: "hash", href: "/#chapter-experience" },
  { id: "sec-lunar", group: "Sections", title: "Lunar Transport", subtitle: "Canadian Space Agency LEAP showcase", badge: "Section", keywords: "csa moon leap tube cutaway", kind: "hash", href: "/#chapter-lunar" },
  { id: "sec-wins", group: "Sections", title: "Wins & Recognition", subtitle: "HackHarvard, ConUHacks X, RoboHacks", badge: "Section", keywords: "awards prizes scholarships", kind: "hash", href: "/#chapter-wins" },
  { id: "sec-hw", group: "Sections", title: "Hardware Projects", subtitle: "Robotics, CAD, mechanisms & PCB", badge: "Section", keywords: "mechanical hardware robotics", kind: "hash", href: "/#chapter-projects" },
  { id: "sec-sw", group: "Sections", title: "Software Projects", subtitle: "AI agents, web apps & extensions", badge: "Section", keywords: "code ai web software", kind: "hash", href: "/#chapter-software" },
  { id: "sec-skills", group: "Sections", title: "Skills", subtitle: "CAD, FEA, embedded, software", badge: "Section", keywords: "tools stack catia solidworks phone", kind: "hash", href: "/#chapter-skills" },
  { id: "sec-deck", group: "Sections", title: "Portfolio Book", subtitle: "15-page flipbook & PDF", badge: "Section", keywords: "pdf book resume flipbook", kind: "hash", href: "/#chapter-deck" },
  { id: "sec-contact", group: "Sections", title: "Contact", subtitle: CONTACT.email, badge: "Section", keywords: "email linkedin github reach out", kind: "hash", href: "/#contact" },
];

const QUICK_ACTIONS: PaletteItem[] = [
  { id: "act-canvas", group: "Quick actions", title: "Open Infinite Project Canvas", subtitle: "Pan, drag & zoom all 13 projects", badge: "Canvas", keywords: "gallery infinite canvas map board", kind: "route", href: "/gallery" },
  { id: "act-game", group: "Quick actions", title: "Play 3D Driving Game", subtitle: "Drive through the portfolio in 3D", badge: "3D Game", keywords: "game car drive 3d play", kind: "route", href: "/game" },
  { id: "act-pdf", group: "Quick actions", title: "Open 15-page Portfolio PDF", subtitle: "Louis Zhang - Portfolio.pdf", badge: "PDF", keywords: "pdf document download portfolio", kind: "pdf" },
  { id: "act-copy", group: "Quick actions", title: `Copy Email (${CONTACT.email})`, subtitle: "Copy directly to clipboard", badge: "Copy", keywords: "email contact mail clipboard copy", kind: "copy-email" },
];

const GROUP_ORDER: readonly PaletteGroup[] = [
  "Quick actions",
  "Projects",
  "Internships",
  "Sections",
];

function ItemIcon({ item, copied }: { item: PaletteItem; copied: boolean }) {
  if (item.id === "act-canvas") return <LayoutGrid aria-hidden="true" className="h-4 w-4 shrink-0" />;
  if (item.id === "act-game") return <CarFront aria-hidden="true" className="h-4 w-4 shrink-0" />;
  if (item.id === "act-pdf") return <FileText aria-hidden="true" className="h-4 w-4 shrink-0" />;
  if (item.id === "act-copy") {
    return copied ? (
      <Check aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--accent)]" />
    ) : (
      <Copy aria-hidden="true" className="h-4 w-4 shrink-0" />
    );
  }
  if (item.group === "Internships") return <Briefcase aria-hidden="true" className="h-4 w-4 shrink-0" />;
  if (item.group === "Sections") return <Navigation aria-hidden="true" className="h-4 w-4 shrink-0" />;
  return <FolderKanban aria-hidden="true" className="h-4 w-4 shrink-0" />;
}

export default function CommandPalette() {
  const pathname = usePathname();
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const [announce, setAnnounce] = useState("");

  const items = useMemo<PaletteItem[]>(() => {
    const projItems: PaletteItem[] = allProjects.map((p) => ({
      id: `proj-${p.id}`,
      group: "Projects",
      title: p.title,
      subtitle: p.metrics[0] ?? p.subtitle,
      badge: p.group === "Hardware & robotics" ? "Hardware" : "Software",
      keywords: `${p.subtitle} ${p.skills.join(" ")} ${p.group}`,
      kind: "route",
      href: `/portfolio/${p.slug}`,
    }));

    const internItems: PaletteItem[] = internships
      .filter((i) => i.status === "active")
      .map((i) => ({
        id: `int-${i.id}`,
        group: "Internships",
        title: i.title,
        subtitle: i.subtitle.split("·").map((s) => s.trim()).join(" · "),
        badge: i.date || "Internship",
        keywords: `${i.subtitle} ${i.skills.join(" ")} internship`,
        kind: "route",
        href: `/portfolio/${i.slug}`,
      }));

    return [...QUICK_ACTIONS, ...projItems, ...internItems, ...SECTION_ITEMS];
  }, []);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.badge.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q)
    );
  }, [items, query]);

  // nothing found: offer the two places most people are after instead of a dead end
  const noMatch = matches.length === 0;
  const filtered = noMatch ? items.filter((i) => i.id === "sec-hw" || i.id === "sec-contact") : matches;

  const safeActive = filtered.length ? Math.min(activeIdx, filtered.length - 1) : 0;

  useEffect(() => {
    if (pathname === "/game") return;
    const dialog = dialogRef.current;
    if (!dialog) return;

    const open = () => {
      setQuery("");
      setActiveIdx(0);
      setCopiedEmail(false);
      setCopyFailed(false);
      if (!dialog.open) {
        dialog.showModal();
      }
      requestAnimationFrame(() => inputRef.current?.focus());
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (dialog.open) dialog.close();
        else open();
      }
    };

    const onCustomOpen = () => open();

    // Light-dismiss fallback for browsers without native dialog `closedby` (e.g. Safari)
    let pressedOutside = false;
    const outside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const onPointerDown = (e: PointerEvent) => {
      if (!dialog.open) return;
      pressedOutside = outside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!dialog.open || !pressedOutside) return;
      pressedOutside = false;
      if (outside(e)) dialog.close();
    };

    const hasClosedBy = "closedBy" in HTMLDialogElement.prototype;
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener(OPEN_EVENT, onCustomOpen);
    if (!hasClosedBy) {
      dialog.addEventListener("pointerdown", onPointerDown);
      dialog.addEventListener("pointerup", onPointerUp);
    }

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener(OPEN_EVENT, onCustomOpen);
      if (!hasClosedBy) {
        dialog.removeEventListener("pointerdown", onPointerDown);
        dialog.removeEventListener("pointerup", onPointerUp);
      }
    };
  }, [pathname]);

  useEffect(() => {
    const activeEl = listRef.current?.querySelector<HTMLElement>(`[data-idx="${safeActive}"]`);
    activeEl?.scrollIntoView({ block: "nearest" });
  }, [safeActive]);

  useEffect(() => {
    if (!copiedEmail) return;
    const t = window.setTimeout(() => {
      setCopiedEmail(false);
      if (dialogRef.current?.open) dialogRef.current.close();
    }, 650);
    return () => window.clearTimeout(t);
  }, [copiedEmail]);

  const execute = useCallback(async (item: PaletteItem) => {
    if (item.kind === "copy-email") {
      try {
        await navigator.clipboard.writeText(CONTACT.email);
        setCopiedEmail(true);
        setAnnounce("Email copied to clipboard");
      } catch {
        setCopyFailed(true);
        setAnnounce("Copy failed. The address is shown in the list.");
      }
      return;
    }

    const dialog = document.getElementById("command-palette") as HTMLDialogElement | null;
    dialog?.close();
    if (item.kind === "pdf") {
      openPortfolioPdf(1);
    } else if (item.href) {
      if (item.href !== location.pathname) routeStart();
      router.push(item.href);
    }
  }, [router]);

  const onInputKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    // a search field spends the first Esc on clearing itself; the button beside it says Esc closes
    if (e.key === "Escape") {
      e.preventDefault();
      dialogRef.current?.close();
    }
    if (!filtered.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) => (i + 1) % filtered.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) => (i - 1 + filtered.length) % filtered.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      void execute(filtered[safeActive]);
    }
  };

  if (pathname === "/game") return null;

  // Group filtered items while preserving flat index for keyboard nav
  const grouped: { group: PaletteGroup; entries: { item: PaletteItem; flatIdx: number }[] }[] = [];
  for (const group of GROUP_ORDER) {
    const entries: { item: PaletteItem; flatIdx: number }[] = [];
    filtered.forEach((item, idx) => {
      if (item.group === group) entries.push({ item, flatIdx: idx });
    });
    if (entries.length) grouped.push({ group, entries });
  }

  return (
    <>
      <dialog
        ref={dialogRef}
        id="command-palette"
        aria-labelledby="cmd-palette-title"
        {...({ closedby: "any" } as Record<string, string>)}
        className="cmd-dialog proto fixed inset-x-0 top-[11vh] mx-auto w-[min(92vw,600px)] overflow-hidden rounded-[16px] border border-[var(--border-hover)] bg-[var(--surface)] p-0 text-[var(--text)] shadow-[0_32px_80px_-24px_rgba(0,0,0,0.45)]"
      >
        <h1 id="cmd-palette-title" className="sr-only">
          Quick jump and search
        </h1>

        <div className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-3">
          <Search aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--text-tertiary)]" />
          <input
            ref={inputRef}
            type="search"
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIdx(0);
            }}
            onKeyDown={onInputKeyDown}
            placeholder="Jump to a project, internship, or action..."
            aria-label="Search projects, internships, sections, and actions"
            className="min-w-0 flex-1 bg-transparent text-base text-[var(--text)] placeholder:text-[var(--text-tertiary)] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close quick search"
            className="inline-flex min-h-8 items-center rounded-[6px] border border-[var(--border)] bg-[var(--bg-light)] px-2 font-mono text-sm font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-hover)] hover:text-[var(--text)]"
          >
            Esc
          </button>
        </div>

        <div ref={listRef} className="max-h-[min(60vh,420px)] overflow-y-auto p-2">
          {noMatch && (
            <p className="px-3 py-4 text-base text-[var(--text-secondary)]">
              No matches for &ldquo;{query.trim()}&rdquo;. Try one of these.
            </p>
          )}
          {grouped.map(({ group, entries }) => (
              <div key={group} className="mb-2 last:mb-0">
                <div className="px-3 py-1.5 text-sm font-semibold text-[var(--text-tertiary)]">
                  {group}
                </div>
                <ul className="space-y-0.5">
                  {entries.map(({ item, flatIdx }) => {
                    const isActive = flatIdx === safeActive;
                    const isCopied = item.id === "act-copy" && copiedEmail;
                    const isFailed = item.id === "act-copy" && copyFailed;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          data-idx={flatIdx}
                          onMouseEnter={() => setActiveIdx(flatIdx)}
                          onClick={() => void execute(item)}
                          className={`flex w-full items-center gap-3 rounded-[10px] px-3 py-2.5 text-left transition-colors ${
                            isActive
                              ? "bg-[var(--bg-light)] text-[var(--text)]"
                              : "text-[var(--text-secondary)] hover:bg-[var(--bg-light)] hover:text-[var(--text)]"
                          }`}
                        >
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] border ${
                              isActive
                                ? "border-[var(--accent)]/50 bg-[var(--surface)] text-[var(--accent-on-light)]"
                                : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)]"
                            }`}
                          >
                            <ItemIcon item={item} copied={isCopied} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-base font-medium text-[var(--text)]">
                              {isCopied ? "Email copied to clipboard" : isFailed ? "Copy failed. The address is:" : item.title}
                            </span>
                            <span className={`block truncate text-sm text-[var(--text-secondary)]`}>
                              {isFailed ? CONTACT.email : item.subtitle}
                            </span>
                          </span>
                          <span className="hidden shrink-0 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-sm text-[var(--text-tertiary)] sm:inline-block">
                            {isCopied ? "Copied" : item.badge}
                          </span>
                          {isActive && (
                            <ArrowRight
                              aria-hidden="true"
                              className="h-3.5 w-3.5 shrink-0 text-[var(--accent-on-light)]"
                            />
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--border)] bg-[var(--bg-light)] px-4 py-2 text-sm text-[var(--text-tertiary)]">
          <span>↑↓ navigate · Enter open</span>
          <span>⌘K / Ctrl+K toggle</span>
        </div>
      </dialog>
      <p role="status" className="sr-only">
        {announce}
      </p>
    </>
  );
}
