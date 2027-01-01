"use client";

import "@/components/prototype/prototype.css";
import { btnGhostLight, btnPrimaryLight } from "@/components/prototype/stage";

/** Any page that fails while running: nearly always a file that did not download, so reloading is the fix. */
export default function ErrorPage() {
  return (
    <main className="proto flex min-h-screen flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
      <h1 className="text-title text-[var(--text)]">Part of this page did not load.</h1>
      <p className="mt-6 max-w-md text-base leading-7 text-[var(--text-secondary)]">
        The connection probably dropped, or the site was updated while this page was open. Reloading gets the missing files.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-4">
        <button type="button" onClick={() => location.reload()} className={btnPrimaryLight}>
          Reload the page
        </button>
        {/* a full page load on purpose: the files in memory may be the broken ones */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" className={btnGhostLight}>
          Back to the homepage
        </a>
      </div>
    </main>
  );
}
