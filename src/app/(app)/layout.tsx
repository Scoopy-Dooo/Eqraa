import { redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { and, eq, isNull, sql } from "drizzle-orm";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { BottomNav } from "@/components/BottomNav";
import { Bell } from "@/components/Bell";
import { SyncManager } from "@/components/SyncManager";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import { PageProgress } from "@/components/PageProgress";
import { Suspense } from "react";
export const dynamic = "force-dynamic";
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const me = await currentUser();
  if (!me) redirect("/login");
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(notifications).where(and(eq(notifications.userId, me.id), isNull(notifications.readAt)));
  return (
    <div className="mx-auto min-h-dvh max-w-xl px-5 pb-24 pt-[max(1rem,env(safe-area-inset-top))]">
      {/* PageProgress needs Suspense because it calls useSearchParams */}
      <Suspense fallback={null}><PageProgress /></Suspense>
      <ServiceWorkerRegister />
      <SyncManager />
      <header className="flex items-center justify-between py-2"><Logo size={36} /><div className="flex items-center gap-2"><Bell initialCount={n} userId={me.id} /><ThemeToggle /></div></header>
      <div id="main">{children}</div>
      <BottomNav />
    </div>
  );
}
