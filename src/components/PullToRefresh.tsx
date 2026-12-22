"use client";
/**
 * Drop-in wrapper that adds pull-to-refresh behaviour to any page.
 * Usage:
 *   <PullToRefresh onRefresh={reload}>
 *     {children}
 *   </PullToRefresh>
 *
 * The visual indicator slides in from the top while the user pulls, then
 * shows a spinner while the refresh is in progress.
 */
import { useCallback } from "react";
import { usePullToRefresh } from "@/lib/use-pull-to-refresh";

interface Props {
  onRefresh: () => Promise<void> | void;
  children: React.ReactNode;
}

export function PullToRefresh({ onRefresh, children }: Props) {
  const { pulling, refreshing, distance } = usePullToRefresh(onRefresh);
  const show = pulling || refreshing;

  return (
    <div style={{ position: "relative" }}>
      {/* Indicator */}
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          top: "env(safe-area-inset-top, 0px)",
          left: 0,
          right: 0,
          zIndex: 9997,
          display: "flex",
          justifyContent: "center",
          pointerEvents: "none",
          transform: show
            ? `translateY(${Math.min(distance, 72)}px)`
            : "translateY(-64px)",
          transition: refreshing ? "none" : "transform 0.2s ease",
          opacity: show ? 1 : 0,
        }}
      >
        <div
          className="flex size-11 items-center justify-center rounded-full bg-surface shadow-lg border border-line"
          style={{
            transform: `scale(${Math.min(distance / 72, 1)})`,
            transition: refreshing ? "none" : "transform 0.15s ease",
          }}
        >
          {refreshing ? (
            <svg className="size-5 animate-spin text-primary" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="40 20" />
            </svg>
          ) : (
            <svg
              className="size-5 text-muted"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              style={{
                transform: `rotate(${Math.min((distance / 72) * 180, 180)}deg)`,
                transition: "transform 0.1s linear",
              }}
            >
              <path d="M12 5v14M5 12l7 7 7-7" />
            </svg>
          )}
        </div>
      </div>

      {children}
    </div>
  );
}
