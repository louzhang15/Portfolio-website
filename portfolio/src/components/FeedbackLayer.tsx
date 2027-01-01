"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const ROUTE_START = "route:start";
/** For router.push, which has no link click to react to. */
export const routeStart = () => window.dispatchEvent(new Event(ROUTE_START));

const SLOW_MS = 8000;

/** What to say about a tap whose result the page itself cannot show; null when the page already reacts. */
function tapMessage(a: HTMLAnchorElement): string | null {
  if (a.hasAttribute("download"))
    return navigator.onLine ? "Download started. The file goes to your browser's downloads." : "You are offline. Reconnect, then download again.";
  if (a.protocol === "mailto:") return `Opening your email app. If nothing opens, write to ${decodeURIComponent(a.pathname)}`;
  return null;
}

/**
 * Mounted once in the root layout: a bar while the next page loads, a short confirmation for downloads and email
 * links, a grey tone on images that have not arrived, and a second try for images that failed.
 */
export default function FeedbackLayer() {
  const pathname = usePathname();
  const [from, setFrom] = useState<string | null>(null);
  const [slow, setSlow] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const toast = useRef<HTMLDivElement>(null);
  // pending only while still on the page where the tap happened, so arriving needs no extra state change
  const pending = from === pathname;

  useEffect(() => {
    const start = () => {
      setSlow(false);
      setFrom(location.pathname);
    };
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a) return;
      const message = tapMessage(a);
      if (message) return setNote(message);
      // files (".pdf", ".webp") and new tabs are not route changes
      if (a.origin === location.origin && a.target !== "_blank" && a.pathname !== location.pathname && !/\.\w+$/.test(a.pathname)) start();
    };
    document.addEventListener("click", onClick, true);
    window.addEventListener(ROUTE_START, start);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener(ROUTE_START, start);
    };
  }, []);

  useEffect(() => {
    if (!pending) return;
    const t = window.setTimeout(() => setSlow(true), SLOW_MS);
    return () => window.clearTimeout(t);
  }, [pending]);

  const text = pending && slow ? "Still loading this page. Your connection looks slow or offline." : note;
  useEffect(() => {
    if (!text) return;
    const el = toast.current;
    // popover: the top layer, so it also shows above an open dialog (the PDF viewer has a download link)
    el?.showPopover?.();
    const t = window.setTimeout(() => {
      setNote(null);
      setFrom(null);
    }, 6000);
    return () => {
      window.clearTimeout(t);
      el?.hidePopover?.();
    };
  }, [text]);

  useEffect(() => {
    for (const img of document.querySelectorAll<HTMLImageElement>('main img[loading="lazy"]')) if (!img.complete) img.dataset.loading = "";
    const failed = new Set<HTMLImageElement>();
    const retry = (img: HTMLImageElement) => {
      failed.delete(img);
      // setting src again makes the browser request it again, srcset included
      if (img.isConnected) img.setAttribute("src", img.getAttribute("src") ?? "");
    };
    // images above the fold can fail before this code runs, so their error event is already gone
    for (const img of document.images) if (img.complete && !img.naturalWidth && img.getAttribute("src")) failed.add(img);
    const onLoad = (e: Event) => e.target instanceof HTMLImageElement && delete e.target.dataset.loading;
    const onError = (e: Event) => {
      const img = e.target;
      if (!(img instanceof HTMLImageElement)) return;
      delete img.dataset.loading;
      failed.add(img);
      if (img.dataset.retried !== undefined || !navigator.onLine) return;
      img.dataset.retried = "";
      window.setTimeout(retry, 2000, img);
    };
    const onOnline = () => [...failed].forEach(retry);
    document.addEventListener("load", onLoad, true);
    document.addEventListener("error", onError, true);
    window.addEventListener("online", onOnline);
    return () => {
      document.removeEventListener("load", onLoad, true);
      document.removeEventListener("error", onError, true);
      window.removeEventListener("online", onOnline);
    };
  }, [pathname]);

  return (
    <>
      {pending && <div aria-hidden className="route-bar" />}
      <div ref={toast} popover="manual" role="status" className="tap-note">
        {text}
      </div>
    </>
  );
}
