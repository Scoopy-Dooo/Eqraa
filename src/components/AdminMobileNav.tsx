"use client";
import { useState } from "react";
import { usePathname } from "next/navigation";

export function AdminMobileNav({ links }: { links: readonly { href: string; label: string }[] }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const current = links.find((l) => l.href === path || (l.href !== "/admin" && path.startsWith(l.href)));
  const currentLabel = current?.label ?? "القائمة";

  return (
    <div className="relative mb-4 lg:hidden">
      {/* Trigger button */}
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-2 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-semibold"
      >
        <span>{currentLabel}</span>
        <span
          aria-hidden="true"
          className={`text-muted transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        >
          ▾
        </span>
      </button>

      {/* Dropdown */}
      {open && (
        <>
          {/* Click-outside overlay */}
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />

          <ul
            role="listbox"
            aria-label="تنقل الإدارة"
            className="absolute start-0 top-full z-20 mt-1 w-full overflow-hidden rounded-xl border border-line bg-surface shadow-lg"
          >
            {links.map(({ href, label }) => {
              const active = href === path || (href !== "/admin" && path.startsWith(href));
              return (
                <li key={href} role="option" aria-selected={active}>
                  <a
                    href={href}
                    onClick={() => setOpen(false)}
                    className={`flex items-center gap-2 px-4 py-3 text-sm transition-colors
                      ${active
                        ? "bg-primary/10 font-bold text-primary"
                        : "hover:bg-line"}`}
                  >
                    {active && <span aria-hidden="true" className="size-1.5 rounded-full bg-primary shrink-0" />}
                    {label}
                  </a>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
