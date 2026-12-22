"use client";
/**
 * Drop-in replacement for <button> that adds:
 *  • Material ripple on tap/click
 *  • Spinning loader icon when busy=true (replaces children)
 *  • Pressed scale feedback on touch screens
 *
 * All existing className / props pass through unchanged.
 */
import { useRef, type ButtonHTMLAttributes } from "react";
import { useRipple } from "@/lib/ripple";

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  busy?: boolean;
}

export function Btn({ busy, disabled, children, className = "", ...rest }: Props) {
  const ref = useRef<HTMLButtonElement>(null);
  useRipple(ref);

  return (
    <button
      ref={ref}
      disabled={disabled || busy}
      className={`${className} ripple-parent`}
      {...rest}
    >
      {busy ? (
        <span className="inline-flex items-center justify-center gap-2">
          <Spinner />
          {children}
        </span>
      ) : children}
    </button>
  );
}

function Spinner() {
  return (
    <svg
      className="size-5 animate-spin"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="40 20" />
    </svg>
  );
}
