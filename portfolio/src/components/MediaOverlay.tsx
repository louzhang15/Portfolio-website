"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

/* fades only for people who allow motion; <dialog> has no built-in transition */
const OVERLAY_CSS = `
@keyframes media-overlay-in { from { opacity: 0; transform: translateY(8px) scale(0.98); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: no-preference) { .media-overlay[open] > div { animation: media-overlay-in 0.22s cubic-bezier(0.2, 0.8, 0.2, 1); } }
.media-overlay::backdrop { background: rgba(12, 12, 14, 0.82); }
`;

export type OverlayProps = {
  open: boolean;
  onClose: () => void;
  /** accessible name of the dialog, also shown in its header */
  title: string;
  children: ReactNode;
  /** "Open on YouTube" style fallback link under the content */
  fallbackHref?: string;
  fallbackLabel?: string;
  /** width class of the panel; default fits a 16:9 video. Use "full" for a PDF: the body then fills the viewport height. */
  size?: "video" | "short" | "full";
  /** extra header controls, rendered just before Close (e.g. a Download link) */
  actions?: ReactNode;
};

const PANEL = {
  video: "w-[min(100%,1100px)]",
  short: "w-[min(100%,420px,calc((100dvh_-_140px)*0.5625))]",
  full: "h-full w-[min(100%,1200px)]",
};

/**
 * Modal overlay on a native <dialog>: showModal() makes the page behind it inert and Esc fires `cancel`.
 * Backdrop click closes, focus goes back to the trigger, page scroll is frozen. Children unmount on close.
 * Colours are the .proto tokens with literal fallbacks, so it also works on /classic and /game.
 */
export function Overlay({
  open,
  onClose,
  title,
  children,
  fallbackHref,
  fallbackLabel = "Open on YouTube",
  size = "video",
  actions,
}: OverlayProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    const returnTo = document.activeElement as HTMLElement | null;
    const html = document.documentElement;
    const prevOverflow = html.style.overflow;
    const prevBody = document.body.style.overflow;
    // iOS Safari only stops the page behind from scrolling when body is locked too
    html.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    dialog.showModal();
    return () => {
      dialog.close();
      html.style.overflow = prevOverflow;
      document.body.style.overflow = prevBody;
      returnTo?.focus({ preventScroll: true });
    };
  }, [open]);

  if (!open) return null;

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      // a click on the dialog box itself (outside the panel) is a click on the backdrop
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={`proto media-overlay m-0 flex h-full max-h-none w-full max-w-none items-center justify-center p-3 sm:p-6 ${size === "full" ? "" : "overflow-y-auto"}`}
      // inline: the unlayered `.proto { background }` rule beats Tailwind's bg-transparent and hid the backdrop
      style={{ background: "transparent" }}
    >
      <style>{OVERLAY_CSS}</style>
      <div
        className={`${PANEL[size]} flex max-h-full flex-col overflow-hidden rounded-[var(--r-lg,16px)] bg-[var(--surface,#fff)] text-[var(--text,#1d1d1f)] shadow-2xl`}
      >
        <div className="flex items-center justify-between gap-3 py-1 pl-4 pr-1">
          <h2 className="min-w-0 truncate text-[15px] font-semibold">
            {title}
          </h2>
          <div className="flex shrink-0 items-center gap-1">
            {actions}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full text-2xl leading-none text-[var(--text-secondary,#515154)] transition-colors hover:bg-[var(--surface-hover,#ececf0)] hover:text-[var(--text,#1d1d1f)]"
            >
              ×
            </button>
          </div>
        </div>
        <div className={`min-h-0 bg-black ${size === "full" ? "flex-1" : ""}`}>
          {children}
        </div>
        {fallbackHref && (
          <a
            href={fallbackHref}
            target="_blank"
            rel="noopener noreferrer"
            className="self-start px-4 py-3 text-[13px] text-[var(--accent-on-light,#a35a14)] underline underline-offset-4"
          >
            {fallbackLabel}
          </a>
        )}
      </div>
    </dialog>
  );
}

/** YouTube id from a watch, youtu.be, shorts or embed link; null for anything else. */
export function youTubeVideo(
  href: string,
): { id: string; short: boolean } | null {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m)\./, "");
  const parts = url.pathname.split("/").filter(Boolean);
  let id: string | null = null;
  if (host === "youtu.be") id = parts[0] ?? null;
  else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    if (parts[0] === "watch") id = url.searchParams.get("v");
    else if (parts[0] === "shorts" || parts[0] === "embed")
      id = parts[1] ?? null;
  }
  return id && /^[\w-]{11}$/.test(id)
    ? { id, short: parts[0] === "shorts" }
    : null;
}

/**
 * Mounted once in the root layout. A plain left click on any YouTube link opens the video here;
 * the link keeps its href, so middle-click, ctrl-click and no-JS still go to YouTube.
 */
export default function VideoOverlay() {
  const [wait, setWait] = useState<"loading" | "slow" | "shown">("loading");
  const [video, setVideo] = useState<{
    id: string;
    short: boolean;
    href: string;
    title: string;
  } | null>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      )
        return;
      const a = (e.target as Element | null)?.closest?.(
        "a[href]",
      ) as HTMLAnchorElement | null;
      // the overlay's own fallback link must still leave for YouTube
      if (!a || a.closest(".media-overlay")) return;
      const v = youTubeVideo(a.href);
      if (!v) return;
      e.preventDefault();
      setWait("loading");
      setVideo({
        ...v,
        href: a.href,
        title:
          a.getAttribute("aria-label") ||
          // links carry a screen-reader "(opens in a new tab)" note that is wrong inside the overlay
          a.textContent?.replace(/\(opens in (a new tab|a viewer)\)/i, "").trim() ||
          "Project video",
      });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  useEffect(() => {
    if (!video || wait !== "loading") return;
    const t = window.setTimeout(() => setWait("slow"), 8000);
    return () => window.clearTimeout(t);
  }, [video, wait]);

  return (
    <Overlay
      open={video !== null}
      onClose={() => setVideo(null)}
      title={video?.title ?? ""}
      fallbackHref={video?.href}
      size={video?.short ? "short" : "video"}
    >
      {video && (
        <div className="relative">
          {wait !== "shown" && (
            <p role="status" className="absolute inset-0 grid place-items-center p-6 text-center text-base text-white">
              {wait === "loading" ? "Loading the video from YouTube" : "YouTube is not answering. This network may block it. The link below opens the video on YouTube."}
            </p>
          )}
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&rel=0`}
          title={video.title}
          loading="lazy"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          onLoad={() => setWait("shown")}
          className={`relative block w-full border-0 ${video.short ? "aspect-[9/16]" : "aspect-video"}`}
        />
        </div>
      )}
    </Overlay>
  );
}
