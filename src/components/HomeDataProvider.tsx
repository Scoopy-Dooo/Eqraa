"use client";
import { useEffect, useState } from "react";
import { saveHomeSnapshot, loadHomeSnapshot, type HomeSnapshot } from "@/lib/offline-db";
import { ReadingPanel } from "@/components/ReadingPanel";
import { MakeupList } from "@/components/MakeupList";
import { Avatar } from "@/components/Avatar";
import { kh } from "@/i18n/khatmah";
import { ui } from "@/i18n/ui";
import { rk } from "@/i18n/rank";
const k = kh.ar, u = ui.ar, r = rk.ar;

type Props = { isAdmin: boolean };

const Card = ({ title, body }: { title: string; body: string }) => (
  <section className="rounded-2xl border border-line bg-surface p-6">
    <h2 className="text-xl font-bold">{title}</h2>
    <p className="mt-2 max-w-[60ch] text-muted">{body}</p>
  </section>
);

export function HomeDataProvider({ isAdmin }: Props) {
  const [snap, setSnap] = useState<HomeSnapshot | null>(null);
  const [offline, setOffline] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      // 1. Try network first
      try {
        const res = await fetch("/api/home");
        if (!res.ok) throw new Error("not ok");
        const data: HomeSnapshot = await res.json();
        if (!cancelled) { setSnap(data); setOffline(false); }
        // save snapshot for next offline visit (fire-and-forget)
        saveHomeSnapshot(data).catch(() => {});
      } catch {
        // 2. Network failed — try cached snapshot
        const cached = await loadHomeSnapshot().catch(() => null);
        if (!cancelled) { setSnap(cached); setOffline(true); }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => { cancelled = true; };
  }, []);

  if (loading) {
    return (
      <div className="mt-6 grid gap-6 animate-pulse">
        <div className="h-14 rounded-2xl bg-line" />
        <div className="h-8 w-48 rounded-xl bg-line" />
        <div className="h-56 rounded-3xl bg-line" />
      </div>
    );
  }

  if (!snap) {
    return (
      <div className="mt-10 text-center text-muted">
        <p className="text-4xl mb-3">📵</p>
        <p className="font-semibold">لا يوجد اتصال بالإنترنت</p>
        <p className="text-sm mt-1">افتح التطبيق مرة أولى وأنت متصل لحفظ بياناتك محليًا</p>
      </div>
    );
  }

  const { today: t, streak: st, missed, user } = snap;

  const atRisk =
    t.state === "open" &&
    t.mine &&
    t.mine.status !== "completed" &&
    st.current > 0 &&
    t.day &&
    Date.parse(t.day.endsAt) - Date.now() < 3 * 36e5;

  return (
    <main className="mt-6 grid gap-6">
      {offline && (
        <p role="status" className="rounded-xl border border-dawn bg-surface px-4 py-2 text-sm text-dawn-text">
          📵 وضع عدم الاتصال — تعرض آخر بيانات محفوظة
        </p>
      )}
      <div className="flex items-center gap-3">
        <Avatar k={user.avatarKey} size={56} />
        <div>
          <h1 className="text-2xl font-bold">{u.hello} {user.firstName}</h1>
          {"groupName" in t && t.groupName && <p className="text-muted">{t.groupName}</p>}
        </div>
      </div>

      <div className="flex gap-4 text-lg">
        <span>🔥 {st.current} {r.streakLabel}</span>
        <span>🛡 {st.protections} {r.protection}</span>
      </div>

      {atRisk && (
        <p role="status" className="rounded-xl border border-dawn p-3 text-dawn-text">
          {r.risk}{st.protections > 0 ? ` — ${r.riskShield}` : ""}
        </p>
      )}

      {t.state === "no_group" && (!t.backups || t.backups.length === 0) && (
        <Card title={u.waitTitle} body={u.waitBody} />
      )}
      {t.state === "not_started" && (
        <Card title={k.notStarted} body={k.notStartedBody} />
      )}
      {t.state === "open" && t.mine && t.day && t.progress && t.serverNow && (
        <ReadingPanel
          assignmentId={t.mine.id}
          part={t.mine.part}
          initial={t.mine.status}
          endsAt={t.day.endsAt}
          serverNow={t.serverNow}
          done={t.progress.done}
          total={t.progress.total}
          day={t.day.number}
        />
      )}
      {t.state === "open" && !t.mine && t.progress && (
        <Card title={k.nextDay} body={`${k.progress}: ${t.progress.done}/${t.progress.total}`} />
      )}

      {t.backups?.map((b) => (
        <ReadingPanel
          key={b.id}
          role="backup"
          assignmentId={b.id}
          part={b.part}
          initial={b.status}
          endsAt={b.endsAt}
          serverNow={t.serverNow ?? new Date().toISOString()}
          done={b.progress.done}
          total={b.progress.total}
          day={b.day}
        />
      ))}

      <MakeupList items={missed} />

      {isAdmin && (
        <a href="/admin" className="min-h-11 rounded-xl border border-line px-4 py-2 text-center font-semibold">
          لوحة الإدارة
        </a>
      )}
    </main>
  );
}
