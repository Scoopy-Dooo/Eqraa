"use client";
import { useCallback, useEffect, useState } from "react";
import { saveHomeSnapshot, loadHomeSnapshot, type HomeSnapshot } from "@/lib/offline-db";
import { ReadingPanel } from "@/components/ReadingPanel";
import { MakeupList } from "@/components/MakeupList";
import { Avatar } from "@/components/Avatar";
import { PullToRefresh } from "@/components/PullToRefresh";
import { kh } from "@/i18n/khatmah";
import { ui } from "@/i18n/ui";
import { rk } from "@/i18n/rank";
const k = kh.ar, u = ui.ar, r = rk.ar;

type Props = { isAdmin: boolean };

const Card = ({ title, body, icon }: { title: string; body: string; icon?: string }) => (
  <section className="rounded-2xl border border-line bg-surface p-6">
    {icon && <p className="text-3xl mb-3">{icon}</p>}
    <h2 className="text-xl font-bold">{title}</h2>
    <p className="mt-2 max-w-[60ch] text-muted">{body}</p>
  </section>
);

/** Onboarding card for new users waiting to be added to a group */
function WaitingCard() {
  return (
    <section className="rounded-2xl border-2 border-dashed border-primary/40 bg-primary/5 p-6 space-y-4">
      <div className="flex items-center gap-3">
        <span className="text-4xl">🕌</span>
        <div>
          <h2 className="text-xl font-bold">{u.waitTitle}</h2>
          <p className="text-sm text-muted mt-0.5">{u.waitBody}</p>
        </div>
      </div>
      {/* Steps */}
      <ol className="space-y-3 mt-2">
        {[
          { n: "١", label: "تم إنشاء حسابك بنجاح ✓", done: true },
          { n: "٢", label: "سيضيفك المشرف لمجموعة قرآنية", done: false },
          { n: "٣", label: "سيظهر جزؤك اليومي هنا عند الفجر", done: false },
        ].map((s) => (
          <li key={s.n} className={`flex items-center gap-3 text-sm ${s.done ? "text-primary font-semibold" : "text-muted"}`}>
            <span className={`flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold
              ${s.done ? "bg-primary text-on-primary" : "border border-line bg-surface"}`}>
              {s.done ? "✓" : s.n}
            </span>
            {s.label}
          </li>
        ))}
      </ol>
    </section>
  );
}

export function HomeDataProvider({ isAdmin }: Props) {
  const [snap, setSnap]       = useState<HomeSnapshot | null>(null);
  const [offline, setOffline] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/home");
      if (!res.ok) throw new Error("not ok");
      const data: HomeSnapshot = await res.json();
      setSnap(data); setOffline(false);
      saveHomeSnapshot(data).catch(() => {});
    } catch {
      const cached = await loadHomeSnapshot().catch(() => null);
      setSnap(cached); setOffline(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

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
    <PullToRefresh onRefresh={load}>
      <main className="mt-6 grid gap-6">
        {offline && (
          <p role="status" className="rounded-xl border border-dawn bg-surface px-4 py-2 text-sm text-dawn-text">
            📵 وضع عدم الاتصال — تعرض آخر بيانات محفوظة
          </p>
        )}

        {/* Header */}
        <div className="flex items-center gap-3">
          <Avatar k={user.avatarKey} size={56} />
          <div>
            <h1 className="text-2xl font-bold">{u.hello} {user.firstName}</h1>
            {"groupName" in t && t.groupName && <p className="text-muted">{t.groupName}</p>}
          </div>
        </div>

        {/* Streak pills */}
        <div className="flex gap-3 items-stretch flex-wrap">
          <div className="flex items-center gap-2 rounded-xl bg-surface border border-line px-4 py-2">
            <span className="text-xl">🔥</span>
            <div>
              <p className="text-xs text-muted leading-none">{r.streakLabel}</p>
              <p className="text-lg font-bold leading-tight">{st.current}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-surface border border-line px-4 py-2">
            <span className="text-xl">🛡</span>
            <div>
              <p className="text-xs text-muted leading-none">{r.protection}</p>
              <p className="text-lg font-bold leading-tight">{st.protections}</p>
            </div>
          </div>
          {st.toward > 0 && (
            <div className="flex items-center gap-2 rounded-xl bg-surface border border-line px-4 py-2">
              <span className="text-xl">⭐</span>
              <div>
                <p className="text-xs text-muted leading-none">نحو حماية</p>
                <p className="text-lg font-bold leading-tight">{st.toward}/15</p>
              </div>
            </div>
          )}
          {/* Share streak */}
          {st.current > 0 && (
            <button
              type="button"
              onClick={async () => {
                const text = `أنا محافظ على ${st.current} يوم متواصل من قراءة القرآن في تطبيق إقرأ 🔥📚 انضم ليّا: ${location.origin}`;
                try {
                  if (navigator.share) await navigator.share({ title: "إقرأ", text });
                  else await navigator.clipboard.writeText(text);
                } catch { /* user dismissed */ }
              }}
              className="ms-auto flex items-center gap-1 rounded-xl border border-primary/40 bg-primary/5 px-3 text-sm font-semibold text-primary ripple-parent"
              aria-label="مشاركة الإنجاز"
            >
              📤 مشاركة
            </button>
          )}
        </div>

        {/* At-risk warning */}
        {atRisk && (
          <p role="status" className="rounded-xl border border-dawn p-3 text-dawn-text">
            {r.risk}{st.protections > 0 ? ` — ${r.riskShield}` : ""}
          </p>
        )}

        {/* States */}
        {t.state === "no_group" && (!t.backups || t.backups.length === 0) && <WaitingCard />}
        {t.state === "not_started" && (
          <Card icon="🌙" title={k.notStarted} body={k.notStartedBody} />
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
    </PullToRefresh>
  );
}
