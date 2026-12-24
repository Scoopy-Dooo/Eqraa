"use client";
import { useRef, useEffect } from "react";
import { usePathname } from "next/navigation";
import { ui } from "@/i18n/ui";
import { useRipple } from "@/lib/ripple";

const items = [
  ["/home",     ui.ar.nav.home],
  ["/khatmah",  ui.ar.nav.khatmah],
  ["/ranking",  ui.ar.nav.ranking],
  ["/history",  ui.ar.nav.history],
  ["/profile",  ui.ar.nav.profile],
] as const;

const live = new Set(["/home", "/khatmah", "/ranking", "/history", "/profile"]);

function NavItem({ href, label, active }: { href: string; label: string; active: boolean }) {
  const ref = useRef<HTMLAnchorElement>(null);
  useRipple(ref as React.RefObject<HTMLElement>);
  return (
    <a
      ref={ref}
      href={href}
      aria-current={active ? "page" : undefined}
      className={`nav-item ripple-parent flex min-h-14 w-full items-center justify-center text-sm transition-colors
        ${active ? "font-bold text-primary" : "text-muted"}`}
    >
      {label}
    </a>
  );
}

export function BottomNav() {
  const path = usePathname();
  const isActive = (href: string) => path === href || path.startsWith(href + "/");
  return (
    <nav aria-label="main" className="fixed inset-x-0 bottom-0 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
      <ul className="mx-auto flex max-w-xl">
        {items.map(([href, label]) => (
          <li key={href} className="flex-1">
            {live.has(href) ? (
              <NavItem href={href} label={label} active={isActive(href)} />
            ) : (
              <span aria-disabled="true" title={ui.ar.soon} className="flex min-h-14 items-center justify-center text-sm text-muted opacity-50">{label}</span>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
