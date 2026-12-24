"use client";
import { useRef } from "react";
import { usePathname } from "next/navigation";
import { ui } from "@/i18n/ui";
import { useRipple } from "@/lib/ripple";

const items = [
  ["/home",    "🏠", ui.ar.nav.home],
  ["/khatmah", "📖", ui.ar.nav.khatmah],
  ["/ranking", "🏆", ui.ar.nav.ranking],
  ["/history", "📋", ui.ar.nav.history],
  ["/profile", "👤", ui.ar.nav.profile],
] as const;

const live = new Set(["/home", "/khatmah", "/ranking", "/history", "/profile"]);

function NavItem({ href, icon, label, active }: { href: string; icon: string; label: string; active: boolean }) {
  const ref = useRef<HTMLAnchorElement>(null);
  useRipple(ref as React.RefObject<HTMLElement>);
  return (
    <a
      ref={ref}
      href={href}
      aria-current={active ? "page" : undefined}
      className={`nav-item ripple-parent flex min-h-14 w-full flex-col items-center justify-center gap-0.5 text-xs transition-colors
        ${active ? "font-bold text-primary" : "text-muted"}`}
    >
      <span aria-hidden="true" className="text-xl leading-none">{icon}</span>
      <span>{label}</span>
      {active && <span aria-hidden="true" className="mt-0.5 h-0.5 w-4 rounded-full bg-primary" />}
    </a>
  );
}

export function BottomNav() {
  const path = usePathname();
  const isActive = (href: string) => path === href || path.startsWith(href + "/");
  return (
    <nav aria-label="main" className="fixed inset-x-0 bottom-0 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
      <ul className="mx-auto flex max-w-xl">
        {items.map(([href, icon, label]) => (
          <li key={href} className="flex-1">
            {live.has(href) ? (
              <NavItem href={href} icon={icon} label={label} active={isActive(href)} />
            ) : (
              <span aria-disabled="true" title={ui.ar.soon} className="flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs text-muted opacity-50">
                <span aria-hidden="true" className="text-xl leading-none">{icon}</span>
                <span>{label}</span>
              </span>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
