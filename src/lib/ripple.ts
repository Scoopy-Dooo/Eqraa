"use client";
/**
 * Attaches a material-style ripple to a button/link element.
 * Usage:
 *   const ref = useRef<HTMLButtonElement>(null);
 *   useRipple(ref);
 *
 * Or use the helper component <Btn> / <NavLink> that wraps this.
 */
import { useEffect, RefObject } from "react";

export function useRipple(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.classList.add("ripple-parent");

    function onPointerDown(e: PointerEvent) {
      const rect = el!.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height) * 2;
      const x = e.clientX - rect.left - size / 2;
      const y = e.clientY - rect.top - size / 2;
      const wave = document.createElement("span");
      wave.className = "ripple-wave";
      wave.style.cssText = `width:${size}px;height:${size}px;left:${x}px;top:${y}px`;
      el!.appendChild(wave);
      wave.addEventListener("animationend", () => wave.remove(), { once: true });
    }

    el.addEventListener("pointerdown", onPointerDown);
    return () => el.removeEventListener("pointerdown", onPointerDown);
  }, [ref]);
}
