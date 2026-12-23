import { currentUser } from "@/lib/session";
import { db } from "@/db";
import { dayDetail } from "@/lib/history";
import { hist } from "@/i18n/history";
import { kh } from "@/i18n/khatmah";
import { notFound } from "next/navigation";
import Link from "next/link";

const h = hist.ar;
const k = kh.ar;

function statusText(status: string): string {
  const map: Record<string, string> = {
    completed: h.statusCompleted,
    completed_by_backup: h.statusCompletedByBackup,
    missed: h.statusMissed,
    assigned: "لم يُقرأ",
    reading: "لم يُُقرأ",
    backup_assigned: "لم يُقرأ",
  };
  return map[status] || status;
}

function statusBadge(status: string) {
  if (["completed", "completed_by_backup"].includes(status))
    return "bg-primary/10 text-primary";
  if (status === "missed") return "bg-danger/10 text-danger";
  return "bg-line text-muted";
}

function ProgressRing({ done, total }: { done: number; total: number }) {
  const pct = total > 0 ? done / total : 0;
  const r = 26, circ = 2 * Math.PI * r;
  return (
    <div className="relative flex items-center justify-center">
      <svg width="72" height="72" viewBox="0 0 72 72" className="-rotate-90">
        <circle cx="36" cy="36" r={r} fill="none" stroke="var(--line)" strokeWidth="6" />
        <circle cx="36" cy="36" r={r} fill="none" stroke="var(--primary)" strokeWidth="6"
          strokeDasharray={circ} strokeDashoffset={circ * (1 - pct)} strokeLinecap="round" />
      </svg>
      <span className="absolute text-sm font-bold">{Math.round(pct * 100)}%</span>
    </div>
  );
}

export default async function DayDetailPage({
  params,
}: {
  params: Promise<{ dayId: string }>;
}) {
  const me = (await currentUser())!;
  const { dayId } = await params;

  const detail = await dayDetail(db, me.id, dayId);

  if (!detail) {
    notFound();
  }

  const doneCount = detail.parts.filter((p) => ["completed", "completed_by_backup"].includes(p.status)).length;
  const missedParts = detail.parts.filter((p) => p.status === "missed");
  const byBackup    = detail.parts.filter((p) => p.status === "completed_by_backup").length;

  return (
    <main className="mt-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/history" className="flex size-10 items-center justify-center rounded-full border border-line ripple-parent" aria-label="رجوع">
          →
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{detail.date}</h1>
          <p className="text-muted text-sm">{detail.groupName} · {k.day} {detail.dayNumber}</p>
        </div>
      </div>

      {/* Summary card */}
      <section className="rounded-2xl border border-line bg-surface p-5">
        <div className="flex items-center justify-around gap-4">
          <ProgressRing done={doneCount} total={detail.parts.length} />
          <div className="grid grid-cols-3 gap-3 text-center">
            <div>
              <p className="text-2xl font-bold text-primary">{doneCount}</p>
              <p className="text-xs text-muted">مكتمل</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-dawn-text">{byBackup}</p>
              <p className="text-xs text-muted">بواسطة بديل</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-danger">{missedParts.length}</p>
              <p className="text-xs text-muted">فائت</p>
            </div>
          </div>
        </div>
      </section>

      {/* All parts */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold">{k.khatmahTitle} — الأجزاء</h2>
        <div className="grid gap-2">
          {detail.parts.map((p) => (
            <div key={p.partNumber}
              className={`flex items-center gap-3 rounded-xl border p-3
                ${["completed", "completed_by_backup"].includes(p.status) ? "border-primary/30 bg-primary/5" : p.status === "missed" ? "border-danger/40 bg-danger/5" : "border-line bg-surface"}`}>
              <span className={`flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-bold
                ${["completed", "completed_by_backup"].includes(p.status) ? "bg-primary text-on-primary" : p.status === "missed" ? "bg-danger text-on-primary" : "bg-line text-muted"}`}>
                {p.partNumber}
              </span>
              <div className="flex-1 min-w-0">
                <p className="truncate text-sm font-semibold">{p.readerName}</p>
                {p.backupName && <p className="truncate text-xs text-muted">بديل: {p.backupName}</p>}
              </div>
              <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${statusBadge(p.status)}`}>
                {statusText(p.status)}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Makeup readings */}
      {detail.makeups.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold">{h.makeupReadings}</h2>
          {detail.makeups.map((m, idx) => (
            <div key={idx} className="rounded-xl border border-primary bg-primary/5 p-4">
              <p className="font-semibold">{k.part} {m.partNumber}</p>
              <p className="text-sm text-muted">{h.madeUpBy}: {m.madeUpBy}</p>
              <p className="text-xs text-muted">
                {new Date(m.madeUpAt).toLocaleString("ar-SD", { dateStyle: "short", timeStyle: "short" })}
              </p>
            </div>
          ))}
        </section>
      )}
    </main>
  );
}
