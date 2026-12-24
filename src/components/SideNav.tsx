"use client";
import { useRef } from "react";
import { usePathname } from "next/navigation";
import { ui } from "@/i18n/ui";
import { useRipple } from "@/lib/ripple";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";

const items = [
  ["/home",    "🏠", ui.ar.nav.home],
  ["/khatmah", "📖", ui.ar.nav.khatmah],
  ["/ranking", "🏆", ui.ar.nav.ranking],
  ["/history", "📋", ui.ar.nav.history],
  ["/profile", "👤", ui.ar.nav.profile],
] as const;

function SideNavItem({ href, icon, label, active }: { href: string; icon: string; label: string; active: boolean }) {
  const ref = useRef<HTMLAnchorElement>(null);
  useRipple(ref as React.RefObject<HTMLElement>);
  return (
    <a
      ref={ref}
      href={href}
      aria-current={active ? "page" : undefined}
      className={`ripple-parent flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-colors
        ${active ? "bg-primary/10 text-primary font-bold" : "text-muted hover:bg-line"}`}
    >
      <span className="text-xl leading-none">{icon}</span>
      <span>{label}</span>
    </a>
  );
}

export function SideNav() {
  const path = usePathname();
  const isActive = (href: string) => path === href || path.startsWith(href + "/");

  return (
    <nav
      aria-label="main"
      className="fixed inset-y-0 end-0 hidden lg:flex w-64 flex-col border-s border-line bg-surface px-4 py-6 me-2"
    >
      {/* Logo */}
      <div className="flex items-center gap-2 px-2 pb-6">
        <Logo size={36} />
        <span className="text-lg font-bold">إقرأ</span>
      </div>

      {/* Nav items */}
      <div className="flex flex-col gap-1 flex-1">
        {items.map(([href, icon, label]) => (
          <SideNavItem key={href} href={href} icon={icon} label={label} active={isActive(href)} />
        ))}
      </div>

      {/* Theme toggle at bottom */}
      <div className="flex items-center justify-center pt-4 border-t border-line">
        <ThemeToggle />
      </div>
    </nav>
  );
}
