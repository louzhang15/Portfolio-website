"use client";

import { CarFront, Check, Copy, Search } from "lucide-react";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { openCommandPalette } from "@/components/CommandPalette";
import "./prototype.css";
import { useLight } from "./ambient";
import DeckChapter from "./DeckChapter";
import ExperienceChapter from "./ExperienceChapter";
import LunarChapter from "./LunarChapter";
import PhoneChapter from "./PhoneChapter";
import ProjectsChapter from "./ProjectsChapter";
import { StaticIntro, StaticSkills } from "./StaticDevices";
import WatchChapter from "./WatchChapter";
import WinsChapter from "./WinsChapter";
import Loader from "./Loader";
import MagneticPull from "./MagneticPull";
import ProjectCanvasPreview from "./ProjectCanvasPreview";
import ScrollProgressRail from "./ScrollProgressRail";
import StepNav from "./StepNav";
import { CONTACT, FooterBlueprint, OpenTo, SOCIAL, takeSwapAnchor, useWebGL, useReducedMotionSafe } from "./stage";

/** Each chapter scrolls on its own track; the bar names them by content and shows progress through the current one. */
const chapters = [
  { label: "Intro", id: "chapter-intro" },
  { label: "Experience", id: "chapter-experience" },
  { label: "Lunar Transport", id: "chapter-lunar" },
  { label: "Wins", id: "chapter-wins" },
  { label: "Hardware", id: "chapter-projects" },
  { label: "Software", id: "chapter-software" },
  { label: "Skills", id: "chapter-skills" },
  { label: "Portfolio", id: "chapter-deck" },
];
/** The footer is tracked too (it lights the Contact button), so "Software" does not stay lit at the end. */
const CONTACT_ID = "contact";
const tracked = [...chapters.map((c) => c.id), CONTACT_ID];
/** Everything the step arrows can land on, in page order (module-level, so its identity never changes). */
const stepChapters = [...chapters, { id: CONTACT_ID, label: "Contact" }];

/**
 * Current chapter for the bar. Measured once per frame, and React only hears about it when the chapter or theme
 * changes; the progress hairline is written straight to the DOM. Re-rendering the frosted bar on every scroll event
 * made it stutter on phones, worst in Projects where the page is already swapping a project per step.
 */
function useChapterPosition() {
  const bar = useRef<HTMLDivElement>(null);
  const [state, setState] = useState({ active: 0, light: false });
  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      // a section is current once its top crosses the middle of the viewport, i.e. once it fills most of the view
      const probe = window.innerHeight * 0.5;
      let active = 0;
      tracked.forEach((id, i) => {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= probe) active = i;
      });
      if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 24) {
        active = tracked.length - 1;
      }
      const el = document.getElementById(tracked[active]);
      const rect = el?.getBoundingClientRect();
      const span = rect ? Math.max(1, rect.height - window.innerHeight) : 1;
      const progress = rect ? Math.min(1, Math.max(0, -rect.top / span)) : 0;
      if (bar.current) bar.current.style.transform = `scaleX(${progress})`;
      const light = el?.dataset.theme === "light";
      setState((s) => (s.active === active && s.light === light ? s : { active, light }));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);
  return { ...state, bar };
}

function ChapterNav() {
  const { active, light, bar } = useChapterPosition();
  const shortcut = useShortcut();
  const atContact = active === chapters.length;
  const fg = light ? "var(--text-on-light)" : "var(--text)";
  const muted = "var(--text-secondary)"; // the bar lets dark photos through, so the lighter greys fall under 4.5:1
  const current = chapters[active]?.label ?? (atContact ? "Contact" : "");
  // phones: the current chapter name opens a small menu of every chapter
  const [menu, setMenu] = useState(false);
  const menuTrigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      close();
      if (e.target instanceof Element && e.target.closest("#chapter-menu")) {
        menuTrigger.current?.focus({ preventScroll: true });
      }
    };
    // tap outside the bar closes it (a fixed overlay can't be used: the bar's backdrop-filter contains it)
    const onTap = (e: PointerEvent) => !(e.target as Element).closest("header") && close();
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onTap);
    window.addEventListener("scroll", close, { passive: true });
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onTap);
      window.removeEventListener("scroll", close);
    };
  }, [menu]);

  return (
    <header
      className="chapter-glass-nav fixed inset-x-0 top-0 z-40 border-b transition-colors duration-300"
      style={{
        backgroundColor: light ? "rgba(var(--bg-light-rgb),.95)" : "rgba(var(--bg-rgb),.94)",
        borderColor: light ? "var(--border-light)" : "var(--border)",
      }}
    >
      {/* first tab stop: the projects are what most visitors came for */}
      <a
        href="#chapter-projects"
        className="sr-only left-3 top-3 z-50 rounded-md bg-[var(--text)] text-sm font-medium text-[var(--bg)] focus:not-sr-only focus:fixed focus:px-4 focus:py-2"
      >
        Skip to projects
      </a>
      {/* quiet typographic bar: wordmark, text links, a hairline under the current chapter; no pills */}
      <div className="mx-auto grid h-12 max-w-[1480px] grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-1 px-2 sm:gap-4 sm:px-6 md:px-10 min-[1180px]:grid-cols-[1fr_auto_1fr] xl:px-16">
        <div className="flex items-center gap-2 justify-self-start">
          <Link href="/" className="wide inline-flex min-h-11 items-center whitespace-nowrap text-base tracking-tight max-[359px]:text-sm" style={{ color: fg }}>
            Louis Zhang
          </Link>
          <button
            type="button"
            onClick={openCommandPalette}
            aria-label={`Open quick search (${shortcut})`}
            className="hidden h-8 items-center gap-2 rounded-[8px] border border-[var(--border)] bg-[rgba(var(--bg-rgb),0.72)] px-2 text-sm text-[var(--text-secondary)] transition-colors hover:border-[var(--border-hover)] hover:text-[var(--text)] min-[1180px]:inline-flex"
          >
            <Search aria-hidden="true" className="h-3.5 w-3.5" />
            <kbd className="font-mono text-sm">{shortcut}</kbd>
          </button>
        </div>
        <nav aria-label="Chapters" className="hidden h-full items-stretch min-[1180px]:flex">
          {chapters.map((c, i) => {
            const on = i === active;
            // plain anchors: deep-linkable, work without JS; html scroll-behavior keeps the glide
            return (
              <a
                key={c.id}
                href={`#${c.id}`}
                aria-current={on ? "location" : undefined}
                className="relative flex items-center whitespace-nowrap px-2 text-sm min-[1360px]:px-4 transition-colors duration-200 hover:!text-[var(--text)]"
                style={{ color: on ? fg : muted }}
              >
                {c.label}
                <span
                  aria-hidden
                  className="absolute inset-x-2 -bottom-px h-px min-[1360px]:inset-x-4 origin-center transition-transform duration-300"
                  style={{ background: fg, transform: `scaleX(${on ? 1 : 0})` }}
                />
              </a>
            );
          })}
        </nav>
        {/* phones: the bar names where you are; tapping it opens the chapter menu */}
        <button
          ref={menuTrigger}
          type="button"
          onClick={() => setMenu((m) => !m)}
          aria-expanded={menu}
          aria-controls="chapter-menu"
          aria-label={`Sections, currently ${current}`}
          className="chapter-glass-trigger flex h-11 w-full min-w-11 max-w-[11rem] items-center justify-center gap-1 justify-self-center px-1 text-sm min-[1180px]:hidden"
          style={{ color: menu ? fg : muted }}
        >
          <span className="truncate">{current === "Lunar Transport" ? "Lunar" : current}</span>
          <svg aria-hidden width="10" height="6" viewBox="0 0 10 6" className="shrink-0 transition-transform duration-200" style={{ transform: menu ? "rotate(180deg)" : undefined }}>
            <path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        {/* step arrows, then contact (recruiters shouldn't have to scroll to the end to reach me). Phones keep the
            arrows; Contact is in the sections menu and at the foot of the page */}
        <div className="flex items-center gap-1 justify-self-end sm:gap-4 md:gap-6">
          {/* the game is the other way in: always on screen, so nobody has to find it in the footer */}
          <MagneticPull strength={3.5}>
            <Link
              href="/game"
              aria-label="Play the 3D game, the portfolio as a driving game"
              className="nav-game group relative inline-flex min-h-11 min-w-11 items-center justify-center gap-2 whitespace-nowrap px-2 text-sm font-semibold transition-[background-color,transform] duration-200 before:absolute before:inset-x-0 before:-inset-y-[5px] before:content-[''] hover:-translate-y-px sm:px-4 lg:min-h-[34px]"
            >
              <CarFront aria-hidden className="relative h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-rotate-6 max-[400px]:hidden" strokeWidth={2} />
              <span className="relative max-sm:hidden">Play the 3D game</span>
              <span className="relative sm:hidden">Play</span>
            </Link>
          </MagneticPull>
          <StepNav chapters={stepChapters} color={muted} className="chapter-step-controls" />
          <a
            href="#contact"
            aria-current={atContact ? "location" : undefined}
            className="group inline-flex min-h-11 items-center whitespace-nowrap text-sm font-medium max-[1179px]:hidden"
            style={{ color: fg }}
          >
            <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat py-1 transition-[background-size] duration-300 group-hover:bg-[length:100%_1px]" style={atContact ? { backgroundSize: "100% 1px" } : undefined}>
              Contact
            </span>
          </a>
        </div>
      </div>
      {menu && (
        <>
          <nav
            id="chapter-menu"
            aria-label="Sections"
            // solid, not frosted: a backdrop-filter nested in the bar's own doesn't blur, so the page showed through
            className="absolute inset-x-0 top-full border-b shadow-[0_24px_40px_-24px_rgba(0,0,0,0.25)] min-[1180px]:hidden"
            style={{ background: light ? "var(--bg-light)" : "var(--bg)", borderColor: light ? "var(--border-light)" : "var(--border)" }}
          >
            <ul className="px-6 py-2">
              {[...chapters, { id: CONTACT_ID, label: "Contact" }].map((c, i) => {
                const on = i === active;
                return (
                  <li key={c.id} className="border-b last:border-b-0" style={{ borderColor: light ? "var(--border-light)" : "var(--border)" }}>
                    <a
                      href={`#${c.id}`}
                      onClick={() => setMenu(false)}
                      aria-current={on ? "location" : undefined}
                      className="flex min-h-[48px] items-center justify-between text-base"
                      style={{ color: on ? fg : muted, fontWeight: on ? 500 : 400 }}
                    >
                      {c.label}
                      {on && <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>
        </>
      )}
      {/* progress through the current chapter: a hairline, not a stripe */}
      <div ref={bar} className="absolute inset-x-0 bottom-[-1px] hidden h-px origin-left bg-[var(--accent)] opacity-70 xl:block" style={{ transform: "scaleX(0)" }} />
    </header>
  );
}

/** Right column of the footer: a recap of facts already on the page, plus jump links back to each chapter. */
const RECAP: [string, string][] = [
  ["Studying", "B.Eng. Mechanical Engineering, Polytechnique Montréal"],
  ["Leadership", "VP Events, Google Developer Group on Campus at Polytechnique Montréal"],
  ["Interned at", "Tesla, Lockheed Martin, City of Montréal"],
  ["Hackathon wins", "HackHarvard 2026, ConUHacks X, RoboHacks 2025"],
  ["Speaking and judging", "Guest speaker at SCS Concordia; judge at MPC Hacks and Hack Découverte"],
];

/** Social links and marks are shared via stage.tsx (`SOCIAL`). */

function FooterRecap() {
  return (
    <div className="lg:border-l lg:border-[var(--border)] lg:pl-12">
      <dl className="space-y-6">
        {RECAP.map(([k, v]) => (
          <div key={k}>
            <dt className="text-sm text-[var(--text-tertiary)]">{k}</dt>
            <dd className="mt-1 text-base text-[var(--text)]">{v}</dd>
          </div>
        ))}
      </dl>
      {/* padding (not a min-width) makes each link 44px wide, so short labels keep the same visible gap as long ones */}
      <nav aria-label="Back to a chapter" className="-mx-2 mt-6 flex flex-wrap gap-x-1 text-base">
        {chapters.map((c) => (
          <a key={c.id} href={`#${c.id}`} className="inline-flex min-h-11 items-center px-2 text-[var(--text-secondary)] underline-offset-4 transition-colors hover:text-[var(--text)] hover:underline">
            {c.label}
          </a>
        ))}
      </nav>
    </div>
  );
}

let lastCopyMessage = "";

function CopyEmailButton() {
  const btnRef = useRef<HTMLButtonElement>(null);
  const tipRef = useRef<HTMLSpanElement>(null);
  const timerRef = useRef<number | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const report = (button: HTMLButtonElement, ok: boolean, target: Element) => {
      const tip = tipRef.current;
      if (!tip) return;
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      button.removeAttribute("data-copied");
      button.removeAttribute("data-failed");
      // blocked clipboard: select the address, so the keyboard or the phone's own menu can copy it
      if (!ok) getSelection()?.selectAllChildren(target);
      const keys = matchMedia("(pointer: coarse)").matches ? "hold it to copy" : /Mac/.test(navigator.platform) ? "press ⌘C" : "press Ctrl C";
      let message = ok ? "Copied" : `Copying is blocked. Address selected: ${keys}`;
      if (message === lastCopyMessage) message += "\u00A0";
      lastCopyMessage = message;
      tip.textContent = "";
      void button.offsetWidth;
      button.setAttribute(ok ? "data-copied" : "data-failed", "");
      setCopied(ok);
      requestAnimationFrame(() => {
        tip.textContent = message;
      });
      timerRef.current = window.setTimeout(() => {
        button.removeAttribute("data-copied");
        button.removeAttribute("data-failed");
        setCopied(false);
        tip.textContent = "";
        timerRef.current = null;
      }, ok ? 2000 : 8000);
    };

    const runCopy = async (button: HTMLButtonElement, target: Element | null) => {
      const text = target?.textContent?.trim();
      if (!target || !text) return;
      try {
        await navigator.clipboard.writeText(text);
        report(button, true, target);
      } catch {
        report(button, false, target);
      }
    };

    const hasCommandEvent = typeof window !== "undefined" && "CommandEvent" in window;
    if (hasCommandEvent) {
      const onCommand = (event: Event) => {
        const ce = event as Event & { command?: string; source?: Element | null; target?: EventTarget | null };
        if (ce.command !== "--copy" || ce.source !== btnRef.current) return;
        void runCopy(ce.source as HTMLButtonElement, ce.target as Element | null);
      };
      document.addEventListener("command", onCommand, true);
      return () => {
        if (timerRef.current !== null) window.clearTimeout(timerRef.current);
        document.removeEventListener("command", onCommand, true);
      };
    }

    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented) return;
      const button = (event.target as Element | null)?.closest('button[command="--copy"]');
      if (!button || button !== btnRef.current) return;
      const targetId = button.getAttribute("commandfor");
      const target = targetId ? document.getElementById(targetId) : null;
      void runCopy(button as HTMLButtonElement, target);
    };
    document.addEventListener("click", onClick);
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      document.removeEventListener("click", onClick);
    };
  }, []);

  return (
    <span className="relative inline-flex items-center gap-2">
      <button
        ref={btnRef}
        type="button"
        {...({ command: "--copy", commandfor: "contact-email-value" } as Record<string, string>)}
        className="copy-button inline-flex shrink-0 min-h-11 min-w-11 items-center justify-center gap-2 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-hover)] hover:text-[var(--text)]"
      >
        {copied ? (
          <Check aria-hidden="true" className="h-3.5 w-3.5 text-[var(--accent-on-light)]" />
        ) : (
          <Copy aria-hidden="true" className="h-3.5 w-3.5" />
        )}
        <span>Copy</span>
        <span className="sr-only"> email address</span>
      </button>
      <span
        ref={tipRef}
        role="status"
        className="copy-tip pointer-events-none rounded-[6px] bg-[var(--mat-graphite)] px-2 py-1 font-mono text-sm font-medium text-[var(--mat-alu-hi)] transition-opacity duration-150"
      />
    </span>
  );
}

function ContactFooter() {
  return (
    <footer id={CONTACT_ID} data-theme="light" className="white relative overflow-hidden border-t border-[var(--border)] px-6 md:px-10 xl:px-16 pb-16 pt-32">
      <FooterBlueprint />
      <div className="relative z-10 mx-auto grid max-w-[1352px] grid-cols-[minmax(0,1fr)] gap-16 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:items-end lg:gap-16">
        <div>
          <h2 className="reveal-heading max-w-3xl text-title">
<span className="block">Let&apos;s build the next one.</span>
</h2>
          <p className="mt-6 max-w-xl text-base text-[var(--text-secondary)]">
            I&apos;m looking for work in mechanical design, manufacturing, mechatronics and robotics, from consumer hardware to batteries and aerospace.
          </p>
          <OpenTo className="mt-6" />
          {/* typographic contact: the address itself is the call to action, no button chrome */}
          <div className="mt-10 flex flex-wrap items-center gap-4">
            <MagneticPull strength={4} className="max-w-full">
              <a href={`mailto:${CONTACT.email}`} className="group flex w-fit max-w-full items-baseline gap-4 text-[var(--text)] max-md:min-h-11 max-md:items-center">
                <span
                  id="contact-email-value"
                  className="wide min-w-0 [overflow-wrap:anywhere] bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_2px] bg-left-bottom bg-no-repeat pb-1 text-[clamp(1.25rem,6.2vw,1.5rem)] leading-tight sm:text-title transition-[background-size] duration-300 group-hover:bg-[length:100%_2px]"
                >
                  {CONTACT.email}
                </span>
              </a>
            </MagneticPull>
            <CopyEmailButton />
          </div>
          {/* the marks themselves are the links: recognisable at a glance, quieter than a row of labelled buttons */}
          <ul className="mt-8 flex flex-wrap items-center gap-4 text-base font-medium">
            {SOCIAL.map((s) => (
              <li key={s.label}>
                <a
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${s.label} (opens in a new tab)`}
                  title={s.label}
                  className="flex h-12 w-12 items-center justify-center rounded-[14px] border border-[var(--border)] text-[var(--text)] transition-[transform,background-color,color,border-color] duration-300 hover:-translate-y-0.5 hover:border-[var(--text)] hover:bg-[var(--text)] hover:text-[var(--bg-light)]"
                >
                  <svg aria-hidden viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
                    <path d={s.path} />
                  </svg>
                </a>
              </li>
            ))}
            <li className="ml-4 flex items-center gap-6">
              <Link href="/gallery" className="group inline-flex min-h-11 items-center gap-2 text-[var(--text-secondary)] transition-colors hover:text-[var(--text)]">
                Project canvas
              </Link>
              <a href="/game" className="group inline-flex min-h-11 items-center gap-2 text-[var(--text-secondary)] transition-colors hover:text-[var(--text)]">
                Game version
              </a>
            </li>
          </ul>
        </div>
        <FooterRecap />
        <p className="mt-10 border-t border-[var(--border)] pt-6 text-sm text-[var(--text-tertiary)] lg:col-span-2 lg:mt-8">
          Louis Zhang, mechanical engineering, Polytechnique Montréal
        </p>
      </div>
    </footer>
  );
}

/**
 * Opening `/#chapter-wins`, or coming back from a case study, lands on that chapter. The browser's own jump is lost:
 * the loader locks scrolling, and the chapters change height as they mount. So hold the target until it stays put,
 * and let go the moment the reader scrolls, taps or types.
 */
function useHashLanding() {
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    if (!id || !document.getElementById(id)) return;
    const started = performance.now();
    let steady = 0;
    const stop = () => {
      window.clearInterval(timer);
      HAND_OVER.forEach((e) => window.removeEventListener(e, stop));
    };
    const timer = window.setInterval(() => {
      const before = window.scrollY;
      document.getElementById(id)?.scrollIntoView({ behavior: "instant", block: "start" });
      const loading = document.documentElement.style.overflow === "hidden";
      steady = !loading && Math.abs(window.scrollY - before) < 2 ? steady + 1 : 0;
      if (steady > 15 || performance.now() - started > 15000) stop();
    }, 100);
    HAND_OVER.forEach((e) => window.addEventListener(e, stop, { passive: true }));
    return stop;
  }, []);
}
const HAND_OVER = ["wheel", "touchstart", "pointerdown", "keydown"] as const;

const noSubscription = () => () => {};
const useShortcut = () => useSyncExternalStore(noSubscription, () => (/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘K" : "Ctrl K"), () => "Ctrl K");

export default function DeviceEcosystem() {
  useHashLanding();
  // reduced motion or no WebGL: static layouts with the CSS device drawings
  const webgl = useWebGL();
  const light = useLight();
  const reduced = useReducedMotionSafe() || !webgl;
  // after a mid-scroll swap to the static layouts, put the reader back in the same chapter at the same depth
  useLayoutEffect(() => {
    const a = takeSwapAnchor();
    const el = a && document.getElementById(a.id);
    if (!a || !el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: Math.max(0, top + a.at * el.offsetHeight - window.innerHeight / 2), behavior: "instant" });
  }, [reduced]);
  return (
    <main data-light={light} className="proto min-h-screen overflow-x-clip">
      <span data-token-source className="on-dark hidden" />
      <Loader static={reduced} />
      <ChapterNav />
      <ScrollProgressRail chapters={stepChapters} />
      {reduced ? <StaticIntro id="chapter-intro" /> : <WatchChapter id="chapter-intro" />}
      {/* work first: a recruiter gives the page half a minute, and the book repeats what the chapters show */}
      <ExperienceChapter id="chapter-experience" />
      <ProjectCanvasPreview />
      <LunarChapter id="chapter-lunar" />
      <WinsChapter id="chapter-wins" />
      <ProjectsChapter
        id="chapter-projects"
        groups={["Hardware & robotics"]}
        title="Hardware projects."
        intro="Built, machined, wired and tested: CAD, FEA, embedded control and fabrication."
        canvasHref="/gallery"
      />
      <ProjectsChapter
        id="chapter-software"
        groups={["Software & AI", "Side projects"]}
        title="Software projects."
        intro="AI agents, web apps and tools, each with the design decision behind it."
      />
      {reduced ? <StaticSkills id="chapter-skills" /> : <PhoneChapter id="chapter-skills" />}
      <DeckChapter id="chapter-deck" />
      <ContactFooter />
    </main>
  );
}
