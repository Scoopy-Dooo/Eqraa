"use client";
/**
 * Thin progress bar at the top of the screen that fires on every Next.js
 * navigation (soft-nav via the router) AND on plain <a href> clicks that
 * go to same-origin pages.  Uses nprogress under the hood; styles live in
 * globals.css (#nprogress).
 *
 * Drop this once inside AppLayout — it handles everything globally.
 */
import { useEffect, useCallback } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import NProgress from "nprogress";

NProgress.configure({ showSpinner: false, trickleSpeed: 180, minimum: 0.12 });

export function PageProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Complete bar whenever the route actually changes
  useEffect(() => {
    NProgress.done();
  }, [pathname, searchParams]);

  // Start bar on any same-origin <a> click (catches BottomNav & all plain links)
  const handleClick = useCallback((e: MouseEvent) => {
    const anchor = (e.target as Element).closest("a");
    if (!anchor) return;
    const href = anchor.getAttribute("href");
    if (!href) return;
    // only same-origin, non-hash, non-external links
    if (href.startsWith("/") && !href.startsWith("//") && !anchor.hasAttribute("download") && anchor.target !== "_blank") {
      NProgress.start();
    }
  }, []);

  useEffect(() => {
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, [handleClick]);

  return null; // renders nothing — side effects only
}
