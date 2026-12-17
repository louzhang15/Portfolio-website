import Link from "next/link";
import "@/components/prototype/prototype.css";

/* Copies of btnPrimaryLight / btnGhostLight from components/prototype/stage.tsx: that module is "use client",
   so a server component cannot import its string constants as values. Keep these in sync. */
const btn =
  "inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 text-[15px] font-medium transition-[transform,background-color,border-color] duration-200 hover:-translate-y-px active:translate-y-0 active:scale-[0.98]";
const btnPrimaryLight = `${btn} bg-[var(--text-on-light)] text-[var(--bg-light)] hover:bg-[var(--mat-graphite)]`;
const btnGhostLight = `${btn} border border-[var(--border-light)] text-[var(--text-on-light)] hover:border-[var(--border-light-hover)] hover:bg-[var(--surface-light)]`;

export default function NotFound() {
  return (
    <main className="proto flex min-h-screen flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
      <p className="font-mono text-sm text-[var(--accent-on-light)]">404</p>
      <h1 className="mt-4 text-4xl text-[var(--text)] sm:text-6xl">Page not found.</h1>
      <p className="mt-5 max-w-md text-base leading-7 text-[var(--text-secondary)]">
        This address has no page. The homepage and the 3D game both list every project.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className={btnPrimaryLight}>
          Back to the homepage
        </Link>
        <Link href="/game" className={btnGhostLight}>
          Play the 3D game
        </Link>
      </div>
    </main>
  );
}
