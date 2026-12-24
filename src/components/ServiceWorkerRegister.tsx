"use client";
import { useEffect } from "react";

/**
 * Registers the service worker exactly once per page load.
 * Kept separate from SyncManager so the SW is registered even on pages
 * that don't need the sync toast UI.
 */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js")
      .catch(() => { /* SW registration is best-effort */ });
  }, []);

  return null;
}
