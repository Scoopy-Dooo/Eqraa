"use client";
import { usePathname } from "next/navigation";

const ADMIN_LINKS = [
  ["/admin",               "📊 لوحة التحكم"],
  ["/admin/daily",         "📖 الختمة اليومية"],
  ["/admin/groups",        "👥 المجموعات"],
  ["/admin/users",         "🙍 المستخدمون"],
  ["/admin/history",       "📋 السجل"],
  ["/admin/notifications", "🔔 الإشعارات"],
  ["/admin/audit",         "🔍 سجل التدقيق"],
  ["/admin/admins",        "⚙️ المشرفون"],
  ["/home",                "← التطبيق"],
] as const;

export function AdminSideNav({ allowedLinks }: { allowedLinks: readonly string[] }) {
  const path = usePathname();
  return (
    <aside className="hidden lg:flex lg:w-56 lg:shrink-0 lg:flex-col lg:gap-1 lg:py-4 lg:sticky lg:top-4 lg:self-start">
      {ADMIN_LINKS
        .filter(([href]) => allowedLinks.includes(href))
        .map(([href, label]) => {
          const active = path === href || (href !== "/admin" && path.startsWith(href));
          return (
            <a
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors
                ${active ? "bg-primary/10 text-primary" : "text-muted hover:bg-line"}`}
            >
              {label}
            </a>
          );
        })}
    </aside>
  );
}
