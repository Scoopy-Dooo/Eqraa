"use client";
import { useEffect, useRef, useState } from "react";
import { flushQueue, queueCount } from "@/lib/offline-db";

type ToastState =
  | { kind: "offline" }
  | { kind: "connecting" }
  | { kind: "syncing"; count: number }
  | { kind: "done" }
  | { kind: "hidden" };

const ICONS: Record<string, string> = {
  offline:    "📵",
  connecting: "🔄",
  syncing:    "⬆️",
  done:       "✅",
};

const MESSAGES: Record<string, string | ((n: number) => string)> = {
  offline:    "لا يوجد اتصال بالإنترنت",
  connecting: "جارٍ الاتصال بالشبكة…",
  syncing:    (n: number) => `جارٍ مزامنة ${n} عملية…`,
  done:       "تم الاتصال والمزامنة بنجاح",
};

const BG: Record<string, string> = {
  offline:    "bg-danger",
  connecting: "bg-dawn",
  syncing:    "bg-dawn",
  done:       "bg-primary",
};

function getMessage(s: ToastState): string {
  if (s.kind === "hidden") return "";
  const m = MESSAGES[s.kind];
  if (typeof m === "function" && s.kind === "syncing") return m((s as { count: number }).count);
  return m as string;
}

export function SyncManager() {
  const [toast, setToast]   = useState<ToastState>({ kind: "hidden" });
  const [visible, setVisible] = useState(false);
  const hideTimer   = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pollTimer   = useRef<ReturnType<typeof setInterval> | null>(null);

  function show(state: ToastState) {
    if (hideTimer.current) { clearTimeout(hideTimer.current); hideTimer.current = null; }
    setToast(state);
    setVisible(true);
  }

  function autohide(delayMs = 2800) {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => {
      setVisible(false);
      setTimeout(() => setToast({ kind: "hidden" }), 350);
    }, delayMs);
  }

  function stopPoll() {
    if (pollTimer.current) { clearInterval(pollTimer.current); pollTimer.current = null; }
  }

  function startPoll() {
    stopPoll();
    pollTimer.current = setInterval(async () => {
      if (!navigator.onLine) return;
      const count = await queueCount().catch(() => 0);
      if (count > 0) {
        await doSync();
      } else {
        // Nothing left in queue — stop polling to save resources
        stopPoll();
      }
    }, 20_000);
  }

  async function doSync() {
    const count = await queueCount().catch(() => 0);
    if (count === 0) {
      // No pending actions — just show "connected" briefly if we were offline
      show({ kind: "done" });
      autohide(2000);
      stopPoll();
      return;
    }
    show({ kind: "syncing", count });
    await flushQueue().catch(() => {});
    const remaining = await queueCount().catch(() => 0);
    if (remaining === 0) {
      show({ kind: "done" });
      autohide(2800);
      stopPoll();
    } else {
      // Some items still failed (server error) — keep polling
      show({ kind: "syncing", count: remaining });
    }
  }

  useEffect(() => {
    function handleOffline() {
      show({ kind: "offline" });
      stopPoll();
      // No autohide — stays until online
    }

    async function handleOnline() {
      show({ kind: "connecting" });
      await new Promise((r) => setTimeout(r, 800));
      await doSync();
      // If there were items and some remain, keep polling
      const remaining = await queueCount().catch(() => 0);
      if (remaining > 0) startPoll();
    }

    // Initial state
    if (!navigator.onLine) {
      show({ kind: "offline" });
    } else {
      // Start polling only if there's something in the queue already
      queueCount().then((n) => { if (n > 0) startPoll(); }).catch(() => {});
    }

    window.addEventListener("offline", handleOffline);
    window.addEventListener("online",  handleOnline);

    return () => {
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online",  handleOnline);
      stopPoll();
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (toast.kind === "hidden") return null;

  const icon       = ICONS[toast.kind]  ?? "";
  const msg        = getMessage(toast);
  const bg         = BG[toast.kind]     ?? "bg-primary";
  const isSpinning = toast.kind === "connecting" || toast.kind === "syncing";

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position:        "fixed",
        top:             "env(safe-area-inset-top, 0px)",
        left:            0,
        right:           0,
        zIndex:          9998,
        display:         "flex",
        justifyContent:  "center",
        pointerEvents:   "none",
        transform:       visible ? "translateY(0)" : "translateY(-110%)",
        transition:      "transform 0.35s cubic-bezier(0.34,1.56,0.64,1)",
      }}
    >
      <div
        className={`${bg} mx-4 mt-3 flex items-center gap-2.5 rounded-2xl px-5 py-3 text-sm font-semibold text-on-primary shadow-lg`}
        style={{ maxWidth: "22rem", backdropFilter: "blur(8px)" }}
      >
        <span style={{ display: "inline-block", animation: isSpinning ? "spin 1s linear infinite" : "none" }}>
          {icon}
        </span>
        <span>{msg}</span>

        {isSpinning && (
          <span className="ms-auto flex gap-1" aria-hidden>
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="size-1.5 rounded-full bg-on-primary"
                style={{ animation: `pulse-dot 1.2s ease-in-out ${i * 0.2}s infinite`, opacity: 0.5 }}
              />
            ))}
          </span>
        )}
      </div>

      <style>{`
        @keyframes pulse-dot {
          0%,80%,100% { opacity: 0.3; transform: scale(0.8); }
          40%          { opacity: 1;   transform: scale(1.2); }
        }
      `}</style>
    </div>
  );
}
