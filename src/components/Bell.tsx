"use client";
import { useEffect, useRef, useState } from "react";

/**
 * Live-updating notification bell.
 * Polls the unread count every 60s and refetches when the tab regains focus,
 * so new notifications appear without a full page reload.
 */
export function Bell({ initialCount, userId }: { initialCount: number; userId: string }) {
  const [n, setN] = useState(initialCount);
  // Track whether the component is still mounted to avoid state updates after unmount.
  const cancelledRef = useRef(false);

  useEffect(() => {
    cancelledRef.current = false;

    const fetchCount = async () => {
      try {
        const r = await fetch("/api/notifications/count", { cache: "no-store" });
        if (!r.ok || cancelledRef.current) return;
        const { count } = await r.json();
        if (!cancelledRef.current && typeof count === "number") setN(count);
      } catch { /* offline — keep last known count */ }
    };

    const handleVisibilityChange = () => {
      if (!document.hidden) fetchCount();
    };

    // Poll every 60s. First fetch happens inside the interval after 60s;
    // the mount fetch is handled below after the event listener is attached.
    const id = setInterval(fetchCount, 60_000);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    // Initial fetch on mount (once, not duplicated by the interval).
    fetchCount();

    return () => {
      cancelledRef.current = true;
      clearInterval(id);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [userId]);

  return (
    <a
      href="/notifications"
      aria-label="الإشعارات"
      className="relative flex size-11 items-center justify-center rounded-full border border-line text-lg"
    >
      🔔
      {n > 0 && (
        <span
          key={n}
          className="absolute -end-1 -top-1 flex size-5 animate-[bell-pop_.3s_ease] items-center justify-center rounded-full bg-danger text-xs text-on-primary"
        >
          {n > 9 ? "9+" : n}
        </span>
      )}
      <style>{`@keyframes bell-pop { from { transform: scale(0); } 60% { transform: scale(1.3); } to { transform: scale(1); } }`}</style>
    </a>
  );
}
