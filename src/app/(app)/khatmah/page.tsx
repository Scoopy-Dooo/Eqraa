"use client";
import { Suspense, useCallback, useEffect, useState } from "react";
import { PullToRefresh } from "@/components/PullToRefresh";
import { Avatar } from "@/components/Avatar";
import { kh } from "@/i18n/khatmah";

const k = kh.ar;

/* ── Types ─────────────────────────────────────────────────────────── */
type PartCard = {
  partNumber: number;
  readerName: string;
  status: string;
  backupName: string | null;
  isCurrentUser: boolean;
};
type KhatmahView =
  | { state: "no_group" }
  | { state: "not_started"; groupName: string }
  | {
      state: "open";
      groupName: string;
      dayNumber: number;
      endsAt: string;
      progress: { done: number; total: number };
      parts: PartCard[];
    };

/* ── Status styling ────────────────────────────────────────────────── */
const STATUS_STYLE: Record<string, { dot: string; label: string }> = {
  assigned:             { dot: "bg-line",    label: k.statusAssigned },
  reading:              { dot: "bg-dawn animate-pulse", label: k.statusReading },
  completed:            { dot: "bg-primary", label: k.statusCompleted },
  missed:               { dot: "bg-danger",  label: k.statusMissed },
  backup_assigned:      { dot: "bg-dawn",    label: k.statusBackupAssigned },
  completed_by_backup:  { dot: "bg-primary/60", label: k.statusCompletedByBackup },
};

/* ── Countdown (client-only, no server clock needed here) ─────────── */
function useCountdown(endsAt: string) {
  const [left, setLeft] = useState(() => Date.parse(endsAt) - Date.now());
  useEffect(() => {
    const id = setInterval(() => setLeft(Date.parse(endsAt) - Date.now()), 1000);
    return () => clearInterval(id);
  }, [endsAt]);
  const s = Math.max(0, Math.floor(left / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return `${h}:${String(m).padStart(2,"0")}:${String(sec).padStart(2,"0")}`;
}

/* ── Sub-components ────────────────────────────────────────────────── */
function ProgressRing({ done, total }: { done: number; total: number }) {
  const pct = total > 0 ? done / total : 0;
  const r = 20, circ = 2 * Math.PI * r;
  return (
    <div className="relative flex items-center justify-center">
      <svg width="56" height="56" viewBox="0 0 56 56" className="-rotate-90">
        <circle cx="28" cy="28" r={r} fill="none" stroke="var(--line)" strokeWidth="4" />
        <circle
          cx="28" cy="28" r={r} fill="none"
          stroke="var(--primary)" strokeWidth="4"
          strokeDasharray={circ}
          strokeDashoffset={circ * (1 - pct)}
          strokeLinecap="round"
          style={{ transition: "stroke-dashoffset 0.6s ease" }}
        />
      </svg>
      <span className="absolute text-xs font-bold">{Math.round(pct * 100)}%</span>
    </div>
  );
}

function CountdownDisplay({ endsAt }: { endsAt: string }) {
  const time = useCountdown(endsAt);
  return (
    <div className="text-center">
      <p className="text-xs text-muted mb-0.5">{k.timeLeft}</p>
      <p className="text-2xl font-bold tabular-nums" dir="ltr">{time}</p>
    </div>
  );
}

function PartRow({ p }: { p: PartCard }) {
  const style = STATUS_STYLE[p.status] ?? { dot: "bg-muted", label: p.status };
  return (
    <li
      className={`flex items-center gap-3 rounded-xl border p-3 transition-colors
        ${p.isCurrentUser ? "border-primary bg-primary/5" : "border-line bg-surface"}`}
    >
      {/* Part number */}
      <span className={`flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-bold
        ${p.isCurrentUser ? "bg-primary text-on-primary" : "bg-line text-muted"}`}>
        {p.partNumber}
      </span>

      {/* Reader */}
      <div className="flex-1 min-w-0">
        <p className={`truncate text-sm font-semibold ${p.isCurrentUser ? "text-primary" : ""}`}>
          {p.readerName}{p.isCurrentUser ? " (أنت)" : ""}
        </p>
        {p.backupName && (
          <p className="text-xs text-muted truncate">بديل: {p.backupName}</p>
        )}
      </div>

      {/* Status */}
      <div className="flex items-center gap-1.5 shrink-0">
        <span className={`size-2 rounded-full ${style.dot}`} />
        <span className="text-xs text-muted">{style.label}</span>
      </div>
    </li>
  );
}

/* ── Skeleton ──────────────────────────────────────────────────────── */
function KhatmahSkeleton() {
  return (
    <main className="mt-6 space-y-6 animate-pulse">
      <div className="h-8 w-32 rounded-xl bg-line" />
      <div className="h-28 rounded-2xl bg-line" />
      <div className="space-y-2">
        {[1,2,3,4,5].map(i => <div key={i} className="h-14 rounded-xl bg-line" />)}
      </div>
    </main>
  );
}

/* ── Main page ─────────────────────────────────────────────────────── */
export default function KhatmahPage() {
  return <Suspense fallback={<KhatmahSkeleton />}><KhatmahInner /></Suspense>;
}

function KhatmahInner() {
  const [view, setView]       = useState<KhatmahView | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter]   = useState<"all" | "done" | "pending">("all");

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/khatmah");
      if (!res.ok) throw new Error();
      setView(await res.json());
    } catch {
      /* keep previous view */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading) return <KhatmahSkeleton />;

  if (!view) return (
    <main className="mt-6 text-center text-muted">
      <p className="text-4xl mb-2">📵</p>
      <p>تعذّر التحميل</p>
    </main>
  );

  if (view.state === "no_group") return (
    <main className="mt-6 space-y-6">
      <h1 className="text-2xl font-bold">{k.khatmahTitle}</h1>
      <section className="rounded-2xl border border-line bg-surface p-6">
        <p className="text-4xl mb-3">🕌</p>
        <h2 className="text-xl font-bold">{k.noGroup}</h2>
        <p className="mt-2 text-muted">{k.noGroupBody}</p>
      </section>
    </main>
  );

  if (view.state === "not_started") return (
    <main className="mt-6 space-y-6">
      <h1 className="text-2xl font-bold">{k.khatmahTitle}</h1>
      <section className="rounded-2xl border border-line bg-surface p-6">
        <p className="text-4xl mb-3">🌙</p>
        <h2 className="text-xl font-bold">{view.groupName}</h2>
        <p className="mt-2 text-muted">{k.notStartedYetBody}</p>
      </section>
    </main>
  );

  /* ── Open day ─────────────────────────────────────────────────────── */
  const { parts, progress, dayNumber, endsAt, groupName } = view;

  const filtered = parts.filter((p) => {
    if (filter === "done")    return p.status === "completed" || p.status === "completed_by_backup";
    if (filter === "pending") return p.status === "assigned" || p.status === "reading";
    return true;
  });

  const doneParts    = parts.filter(p => p.status === "completed" || p.status === "completed_by_backup").length;
  const readingNow   = parts.filter(p => p.status === "reading").length;
  const pendingParts = parts.filter(p => p.status === "assigned").length;
  const khatmahComplete = progress.total > 0 && doneParts === progress.total;

  return (
    <PullToRefresh onRefresh={load}>
      <main className="mt-6 space-y-5 lg:grid lg:grid-cols-[320px_1fr] lg:gap-8 lg:space-y-0 lg:items-start">
        <div className="space-y-5 lg:sticky lg:top-20">
        <div>
          <h1 className="text-2xl font-bold">{k.khatmahTitle}</h1>
          <p className="text-muted text-sm">{groupName}</p>
        </div>

        {/* Khatmah completion celebration banner */}
        {khatmahComplete && (
          <section className="relative overflow-hidden rounded-2xl border-2 border-primary bg-primary/10 p-6 text-center space-y-2">
            <p className="text-5xl">🎉</p>
            <h2 className="text-xl font-bold text-primary">أُكملت الختمة بفضل الله!</h2>
            <p className="text-sm text-muted">أكملت مجموعتكم ختمة القرآن كاملة اليوم — تقبل الله منكم.</p>
            <button
              type="button"
              onClick={async () => {
                const text = `أكملنا ختمة القرآن كاملة اليوم في تطبيق إقرأ 🎉📖 انضم لختمة جماعية: ${location.origin}`;
                try {
                  if (navigator.share) await navigator.share({ title: "إقرأ", text });
                  else await navigator.clipboard.writeText(text);
                } catch {}
              }}
              className="mt-2 min-h-11 rounded-xl bg-primary px-6 font-semibold text-on-primary ripple-parent"
            >
              📤 شارك الفرحة
            </button>
          </section>
        )}

        {/* Day header card */}
        <section className="rounded-2xl border border-line bg-surface p-5 space-y-4">
          <div className="flex items-center justify-between">
            {/* Day + progress ring */}
            <div className="flex items-center gap-4">
              <ProgressRing done={progress.done} total={progress.total} />
              <div>
                <p className="text-xs text-muted">{k.dayNum}</p>
                <p className="text-2xl font-bold">{dayNumber}</p>
                <p className="text-xs text-muted">{progress.done}/{progress.total} {k.progressBar}</p>
              </div>
            </div>
            {/* Countdown */}
            <CountdownDisplay endsAt={endsAt} />
          </div>

          {/* Quick stats row */}
          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <div className="rounded-xl bg-primary/10 p-2">
              <p className="text-lg font-bold text-primary">{doneParts}</p>
              <p className="text-muted">مكتمل</p>
            </div>
            <div className="rounded-xl bg-dawn/10 p-2">
              <p className="text-lg font-bold text-dawn-text">{readingNow}</p>
              <p className="text-muted">يقرأ الآن</p>
            </div>
            <div className="rounded-xl bg-line p-2">
              <p className="text-lg font-bold">{pendingParts}</p>
              <p className="text-muted">لم يبدأ</p>
            </div>
          </div>

          {/* Progress bar */}
          <div className="h-2 overflow-hidden rounded-full bg-line">
            <div
              className="h-full bg-primary transition-all duration-500"
              style={{ width: `${progress.total ? (progress.done / progress.total) * 100 : 0}%` }}
            />
          </div>
        </section>

        {/* Filter tabs */}
        <div className="flex gap-2">
          {(["all", "done", "pending"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`flex-1 rounded-xl py-2 text-sm font-semibold transition-colors
                ${filter === f ? "bg-primary text-on-primary" : "border border-line"}`}
            >
              {f === "all" ? "الكل" : f === "done" ? "مكتمل" : "معلّق"}
            </button>
          ))}
        </div>
        </div>

        {/* Parts list */}
        <div>
        <ol className="space-y-2">
          {filtered.map((p) => <PartRow key={p.partNumber} p={p} />)}
          {filtered.length === 0 && (
            <p className="text-center text-muted py-6">لا توجد أجزاء في هذه الفئة</p>
          )}
        </ol>
        </div>
      </main>
    </PullToRefresh>
  );
}
