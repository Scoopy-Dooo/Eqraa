"use client";
import { Suspense } from "react";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { hist } from "@/i18n/history";
import { kh } from "@/i18n/khatmah";

const h = hist.ar;
const k = kh.ar;

type HistoryDay = { dayId: string; date: string; groupName: string; done: number; total: number; completed: boolean };
type MissedPart = { id: string; part: number; date: string };
type PageData   = { days: HistoryDay[]; total: number; missed: MissedPart[]; page: number };

export default function HistoryPage() {
  return <Suspense fallback={<HistorySkeleton />}><HistoryInner /></Suspense>;
}

function HistorySkeleton() {
  return (
    <main className="mt-6 space-y-6 animate-pulse">
      <div className="h-8 w-24 rounded-xl bg-line" />
      <div className="h-20 rounded-2xl bg-line" />
      {[1,2,3,4,5].map(i=><div key={i} className="h-16 rounded-xl bg-line"/>)}
    </main>
  );
}

function HistoryInner() {
  const sp   = useSearchParams();
  const page = Math.max(1, parseInt(sp.get("page") ?? "1", 10));

  const [data,      setData]      = useState<PageData | null>(null);
  const [loading,   setLoading]   = useState(true);
  const [isOffline, setIsOffline] = useState(false);

  const cacheKey = `history-p${page}`;

  useEffect(() => {
    setLoading(true);
    fetch(`/api/history?page=${page}`)
      .then((r) => r.json())
      .then((d: PageData) => {
        setData(d); setIsOffline(false); setLoading(false);
        import("@/lib/offline-db").then(({ savePageCache }) =>
          savePageCache(cacheKey, d).catch(() => {}));
      })
      .catch(() => {
        import("@/lib/offline-db").then(({ loadPageCache }) =>
          loadPageCache<PageData>(cacheKey)
            .then((cached) => { setData(cached); setIsOffline(!!cached); setLoading(false); })
            .catch(() => setLoading(false))
        );
      });
  }, [page, cacheKey]);

  const totalPages = data ? Math.ceil(data.total / 30) : 0;

  return (
    <main className="mt-6 space-y-6 lg:max-w-3xl lg:mx-auto">
      <h1 className="text-2xl font-bold">{h.title}</h1>

      {isOffline && (
        <p role="status" className="rounded-xl border border-dawn bg-surface px-4 py-2 text-sm text-dawn-text">
          📵 وضع عدم الاتصال — تعرض آخر بيانات محفوظة
        </p>
      )}

      {/* Missed parts */}
      {!loading && data && data.missed.length > 0 && (
        <section className="rounded-2xl border border-dawn bg-dawn/5 p-6">
          <h2 className="text-xl font-bold text-dawn-text">{h.yourMissed}</h2>
          <p className="mt-2 text-sm text-muted">{h.yourMissedDesc}</p>
          <div className="mt-4 space-y-2">
            {data.missed.map((m) => (
              <div key={m.id} className="flex items-center justify-between rounded-xl border border-line bg-surface p-3">
                <div>
                  <span className="font-semibold me-2">{k.part} {m.part} - </span>
                  <span className="mr-2 text-sm text-muted">{m.date}</span>
                </div>
                <Link href="/home" className="rounded-lg bg-primary px-3 py-1 text-sm font-semibold text-on-primary">
                  {k.makeup}
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}

      {!loading && data && data.missed.length === 0 && (
        <section className="rounded-2xl border border-primary bg-primary/5 p-6">
          <p className="text-center text-primary">{h.noMissed}</p>
        </section>
      )}

      {/* Loading skeleton */}
      {loading && (
        <div className="space-y-3 animate-pulse">
          {[1,2,3,4,5].map((i) => <div key={i} className="h-16 rounded-xl bg-line" />)}
        </div>
      )}

      {/* Days list */}
      {!loading && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold">{h.closedDays}</h2>

          {(!data || data.days.length === 0) && (
            <div className="rounded-2xl border border-line bg-surface p-12 text-center text-muted">{h.empty}</div>
          )}

          <div className="space-y-3">
            {data?.days.map((d) => (
              <Link key={d.dayId} href={`/history/${d.dayId}`}
                className="block rounded-xl border border-line bg-surface p-4 transition-colors hover:border-primary">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <p className="font-semibold">{d.date}</p>
                    <p className="text-sm text-muted">{d.groupName}</p>
                  </div>
                  <div className="text-end">
                    <p className="text-sm font-semibold">{d.done}/{d.total}</p>
                    <p className={`text-xs ${d.completed ? "text-primary" : "text-muted"}`}>
                      {d.completed ? h.completed : h.incomplete}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4">
              {page > 1 && (
                <Link href={`/history?page=${page - 1}`} className="min-h-11 rounded-lg border border-line px-4 py-2 font-semibold">
                  {h.prev}
                </Link>
              )}
              <span className="px-4 text-sm text-muted">{h.page} {page} {h.of} {totalPages}</span>
              {page < totalPages && (
                <Link href={`/history?page=${page + 1}`} className="min-h-11 rounded-lg border border-line px-4 py-2 font-semibold">
                  {h.next}
                </Link>
              )}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
