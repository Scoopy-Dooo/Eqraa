import { redirect } from "next/navigation";
import { currentUser } from "@/lib/session";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { and, eq, isNull, sql } from "drizzle-orm";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";
import { BottomNav } from "@/components/BottomNav";
import { SideNav } from "@/components/SideNav";
import { Bell } from "@/components/Bell";
import { SyncManager } from "@/components/SyncManager";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import { PageProgress } from "@/components/PageProgress";
import { PwaInstallPrompt } from "@/components/PwaInstallPrompt";
import { Suspense } from "react";
export const dynamic = "force-dynamic";
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const me = await currentUser();
  if (!me) redirect("/login");
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(notifications).where(and(eq(notifications.userId, me.id), isNull(notifications.readAt)));
  return (
    <div className="mx-auto min-h-dvh max-w-screen-2xl px-4 pb-24 pt-[max(1rem,env(safe-area-inset-top))] sm:px-6 lg:px-10 lg:pb-10 lg:pe-64">
      {/* PageProgress needs Suspense because it calls useSearchParams */}
      <Suspense fallback={null}><PageProgress /></Suspense>
      <ServiceWorkerRegister />
      <SyncManager />
      <PwaInstallPrompt />
      <header className="flex items-center justify-between py-2 lg:hidden"><Logo size={36} /><div className="flex items-center gap-2"><Bell initialCount={n} userId={me.id} /><ThemeToggle /></div></header>
      <div id="main">{children}</div>
      <BottomNav />
      <SideNav />
    </div>
  );
}
