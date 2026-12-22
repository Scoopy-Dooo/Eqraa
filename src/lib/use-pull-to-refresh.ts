"use client";
/**
 * usePullToRefresh — mobile pull-down gesture that triggers a refresh callback.
 * - Works on touch screens; harmless no-op on desktop.
 * - Respects prefers-reduced-motion (no visual indicator animation).
 * - Threshold: 72px pull distance before release triggers refresh.
 * - Ignores pulls that start inside a scrollable child (scrollTop > 0).
 */
import { useEffect, useRef, useState } from "react";

const THRESHOLD = 72; // px

export function usePullToRefresh(onRefresh: () => Promise<void> | void) {
  const [pulling, setPulling]     = useState(false);
  const [distance, setDistance]   = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const startY = useRef(0);
  const active = useRef(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function onTouchStart(e: TouchEvent) {
      // only start if page is scrolled to top
      if (window.scrollY > 0) return;
      const target = e.target as HTMLElement;
      const scrollable = target.closest("[data-scroll]");
      if (scrollable && (scrollable as HTMLElement).scrollTop > 0) return;
      startY.current = e.touches[0].clientY;
      active.current = true;
    }

    function onTouchMove(e: TouchEvent) {
      if (!active.current || refreshing) return;
      const dy = e.touches[0].clientY - startY.current;
      if (dy <= 0) { active.current = false; setPulling(false); setDistance(0); return; }
      if (dy > 4) e.preventDefault(); // prevent browser's native pull-to-refresh
      const clamped = Math.min(dy, THRESHOLD * 1.5);
      setPulling(true);
      setDistance(reduced ? 0 : clamped);
    }

    function onTouchEnd() {
      if (!active.current) return;
      active.current = false;
      if (distance >= THRESHOLD) {
        setRefreshing(true);
        setDistance(THRESHOLD);
        Promise.resolve(onRefresh()).finally(() => {
          setRefreshing(false);
          setPulling(false);
          setDistance(0);
        });
      } else {
        setPulling(false);
        setDistance(0);
      }
    }

    document.addEventListener("touchstart", onTouchStart, { passive: true });
    document.addEventListener("touchmove",  onTouchMove,  { passive: false });
    document.addEventListener("touchend",   onTouchEnd);
    return () => {
      document.removeEventListener("touchstart", onTouchStart);
      document.removeEventListener("touchmove",  onTouchMove);
      document.removeEventListener("touchend",   onTouchEnd);
    };
  }, [distance, refreshing, onRefresh]);

  return { pulling, refreshing, distance };
}
