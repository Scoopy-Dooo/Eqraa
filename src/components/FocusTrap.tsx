"use client";
import { useEffect, useRef } from "react";

const FOCUSABLE =
  'button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

export function FocusTrap({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const container: HTMLDivElement = el;
    const focusable = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE));
    const first = focusable[0];
    const last  = focusable[focusable.length - 1];
    const prev  = document.activeElement as HTMLElement | null;

    first?.focus();

    function handleKey(e: KeyboardEvent) {
      if (e.key !== "Tab") return;
      if (focusable.length === 0) { e.preventDefault(); return; }
      if (e.shiftKey) {
        if (document.activeElement === first) { e.preventDefault(); last?.focus(); }
      } else {
        if (document.activeElement === last) { e.preventDefault(); first?.focus(); }
      }
    }

    function handleEsc(e: KeyboardEvent) {
      if (e.key === "Escape") {
        const closeBtn = container.querySelector<HTMLElement>('[aria-label="إغلاق"]');
        closeBtn?.click();
      }
    }

    document.addEventListener("keydown", handleKey);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.removeEventListener("keydown", handleEsc);
      prev?.focus();
    };
  }, []);

  return <div ref={ref}>{children}</div>;
}
