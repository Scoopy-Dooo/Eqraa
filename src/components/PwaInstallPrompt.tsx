"use client";
import { useEffect, useState } from "react";

type DeferredPromptEvent = Event & {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: string }>;
};

type PromptState = "hidden" | "android" | "ios";

export function PwaInstallPrompt() {
  const [state, setState]           = useState<PromptState>("hidden");
  const [deferredPrompt, setDP]     = useState<DeferredPromptEvent | null>(null);
  const [dismissed, setDismissed]   = useState(false);

  useEffect(() => {
    // Don't show if already installed (standalone mode)
    if (window.matchMedia("(display-mode: standalone)").matches) return;
    // Don't show if user dismissed before
    try { if (localStorage.getItem("pwa-install-dismissed")) return; } catch { /* ignore */ }

    // Android/Chrome
    const handler = (e: Event) => {
      e.preventDefault();
      setDP(e as DeferredPromptEvent);
      setState("android");
    };
    window.addEventListener("beforeinstallprompt", handler);

    // iOS Safari — no beforeinstallprompt
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const isSafari = /safari/i.test(navigator.userAgent) && !/chrome/i.test(navigator.userAgent);
    if (isIos && isSafari) setState("ios");

    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  if (dismissed || state === "hidden") return null;

  function dismiss() {
    setDismissed(true);
    try { localStorage.setItem("pwa-install-dismissed", "1"); } catch { /* ignore */ }
  }

  if (state === "android") {
    return (
      <div className="fixed bottom-20 lg:bottom-6 inset-x-0 z-50 flex justify-center px-4 pointer-events-none">
        <div className="pointer-events-auto flex max-w-sm w-full items-center gap-3 rounded-2xl border border-primary/30 bg-surface p-4 shadow-xl">
          <span className="text-3xl shrink-0">📲</span>
          <div className="flex-1 min-w-0">
            <p className="font-bold text-sm">ثبّت إقرأ على هاتفك</p>
            <p className="text-xs text-muted mt-0.5">وصول سريع + يعمل بدون إنترنت</p>
          </div>
          <button
            onClick={async () => {
              if (!deferredPrompt) return;
              await deferredPrompt.prompt();
              const { outcome } = await deferredPrompt.userChoice;
              if (outcome === "accepted") dismiss();
              else dismiss();
            }}
            className="shrink-0 rounded-xl bg-primary px-3 py-1.5 text-sm font-semibold text-on-primary"
          >
            تثبيت
          </button>
          <button onClick={dismiss} aria-label="إغلاق" className="shrink-0 size-7 flex items-center justify-center rounded-full text-muted hover:bg-line text-xs">✕</button>
        </div>
      </div>
    );
  }

  // iOS
  return (
    <div className="fixed bottom-20 lg:bottom-6 inset-x-0 z-50 flex justify-center px-4 pointer-events-none">
      <div className="pointer-events-auto flex max-w-sm w-full flex-col gap-2 rounded-2xl border border-primary/30 bg-surface p-4 shadow-xl">
        <div className="flex items-start gap-3">
          <span className="text-3xl shrink-0">📲</span>
          <div className="flex-1">
            <p className="font-bold text-sm">ثبّت إقرأ على الآيفون</p>
            <p className="text-xs text-muted mt-1">
              اضغط <span className="font-semibold">مشاركة</span> ثم <span className="font-semibold">إضافة إلى الشاشة الرئيسية</span>
            </p>
          </div>
          <button onClick={dismiss} aria-label="إغلاق" className="shrink-0 size-7 flex items-center justify-center rounded-full text-muted hover:bg-line text-xs">✕</button>
        </div>
        <div className="flex items-center gap-2 rounded-xl bg-line px-3 py-2 text-xs text-muted">
          <span>١.</span><span>اضغط زر المشاركة 📤 في شريط Safari</span>
        </div>
        <div className="flex items-center gap-2 rounded-xl bg-line px-3 py-2 text-xs text-muted">
          <span>٢.</span><span>اختر &quot;إضافة إلى الشاشة الرئيسية&quot; ➕</span>
        </div>
      </div>
    </div>
  );
}
