"use client";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Avatar } from "@/components/Avatar";
import { PullToRefresh } from "@/components/PullToRefresh";
import { rk } from "@/i18n/rank";

const r = rk.ar;
const periods = ["weekly", "monthly", "all"] as const;
const scopes  = ["group", "everyone"]       as const;
type Period = typeof periods[number];
type Scope  = typeof scopes[number];

type Row = {
  userId: string; rank: number; name: string;
  avatarKey: string; partsRead: number; commitment: number; streak: number;
};

/** Medal + colour for top 3 */
const MEDAL: Record<number, { icon: string; ring: string; bg: string; size: number }> = {
  1: { icon: "🥇", ring: "ring-2 ring-yellow-400",  bg: "bg-yellow-50  dark:bg-yellow-900/20", size: 52 },
  2: { icon: "🥈", ring: "ring-2 ring-slate-400",   bg: "bg-slate-50   dark:bg-slate-900/20",  size: 44 },
  3: { icon: "🥉", ring: "ring-2 ring-amber-600",   bg: "bg-amber-50   dark:bg-amber-900/20",  size: 40 },
};

function RankRow({ x, isMe }: { x: Row; isMe: boolean }) {
  const medal = MEDAL[x.rank];
  return (
    <li
      className={`flex items-center gap-3 rounded-2xl border p-3 transition-all
        ${isMe ? "border-primary shadow-sm" : "border-line"}
        ${medal ? medal.bg : "bg-surface"}`}
    >
      {/* Rank */}
      <div className="w-9 text-center shrink-0">
        {medal
          ? <span className="text-2xl leading-none">{medal.icon}</span>
          : <span className="text-sm font-bold text-muted">{x.rank}</span>}
      </div>

      {/* Avatar */}
      <div className={`shrink-0 rounded-full ${medal ? medal.ring : ""}`}>
        <Avatar k={x.avatarKey} size={medal?.size ?? 36} />
      </div>

      {/* Name */}
      <div className="flex-1 min-w-0">
        <p className={`truncate font-semibold ${isMe ? "text-primary" : ""}`}>{x.name}</p>
        {isMe && <p className="text-xs text-primary/70">أنت</p>}
      </div>

      {/* Stats */}
      <div className="text-end shrink-0">
        <p className="text-sm font-bold">{x.partsRead} <span className="font-normal text-muted">{r.parts}</span></p>
        <p className="text-xs text-muted">🔥{x.streak} · {x.commitment}%</p>
      </div>
    </li>
  );
}

export default function Ranking() {
  return <Suspense fallback={<RankingSkeleton />}><RankingInner /></Suspense>;
}

function RankingSkeleton() {
  return (
    <main className="mt-4 grid gap-4 animate-pulse">
      <div className="h-8 w-24 rounded-xl bg-line" />
      <div className="flex gap-2">{[1,2].map(i => <div key={i} className="h-11 flex-1 rounded-xl bg-line" />)}</div>
      <div className="flex gap-2">{[1,2,3].map(i => <div key={i} className="h-11 flex-1 rounded-xl bg-line" />)}</div>
      {[1,2,3,4,5].map(i => <div key={i} className="h-16 rounded-2xl bg-line" />)}
    </main>
  );
}

function RankingInner() {
  const sp     = useSearchParams();
  const period = (periods.find((p) => p === sp.get("period")) ?? "weekly") as Period;
  const scope  = (sp.get("scope") === "everyone" ? "everyone" : "group")   as Scope;

  const [rows,      setRows]      = useState<Row[]>([]);
  const [myId,      setMyId]      = useState<string>("");
  const [loading,   setLoading]   = useState(true);
  const [isOffline, setIsOffline] = useState(false);

  const cacheKey = `ranking-${period}-${scope}`;

  const fetchData = useCallback(async () => {
    const url = `/api/leaderboard?period=${period}&scope=${scope === "everyone" ? "all" : "group"}`;
    try {
      const res = await fetch(url);
      const { rows: ro, myId: id } = await res.json();
      setRows(ro ?? []); setMyId(id ?? ""); setIsOffline(false);
      import("@/lib/offline-db").then(({ savePageCache }) =>
        savePageCache(cacheKey, { rows: ro, myId: id }).catch(() => {}));
    } catch {
      import("@/lib/offline-db").then(({ loadPageCache }) =>
        loadPageCache<{ rows: Row[]; myId: string }>(cacheKey)
          .then((cached) => {
            if (cached) { setRows(cached.rows ?? []); setMyId(cached.myId ?? ""); setIsOffline(true); }
          }).catch(() => {})
      );
    } finally {
      setLoading(false);
    }
  }, [period, scope, cacheKey]);

  useEffect(() => { setLoading(true); fetchData(); }, [fetchData]);

  const tab = (href: string, on: boolean, label: string) => (
    <a key={href} href={href} aria-current={on ? "page" : undefined}
      className={`min-h-11 flex-1 rounded-xl px-3 py-2 text-center text-sm transition-colors
        ${on ? "bg-primary font-bold text-on-primary" : "border border-line"}`}>
      {label}
    </a>
  );

  /* My position banner */
  const me = rows.find((x) => x.userId === myId);

  return (
    <PullToRefresh onRefresh={fetchData}>
      <main className="mt-4 grid gap-4 lg:max-w-3xl lg:mx-auto">
        <h1 className="text-2xl font-bold">{r.title}</h1>

        {isOffline && (
          <p role="status" className="rounded-xl border border-dawn bg-surface px-4 py-2 text-sm text-dawn-text">
            📵 وضع عدم الاتصال — تعرض آخر بيانات محفوظة
          </p>
        )}

        {/* Filters */}
        <div className="flex gap-2">{scopes.map((x)  => tab(`/ranking?period=${period}&scope=${x}`,  x === scope,  r[x]))}</div>
        <div className="flex gap-2">{periods.map((x) => tab(`/ranking?period=${x}&scope=${scope}`, x === period, r[x]))}</div>

        {/* My position sticky pill */}
        {!loading && me && me.rank > 3 && (
          <div className="sticky top-14 z-10 flex items-center justify-between rounded-xl bg-primary/10 border border-primary/30 px-4 py-2 text-sm backdrop-blur">
            <span className="font-semibold text-primary">مرتبتك: #{me.rank}</span>
            <span className="text-muted">{me.partsRead} {r.parts} · 🔥{me.streak}</span>
          </div>
        )}

        {loading && (
          <div className="grid gap-2 animate-pulse">
            {[1,2,3,4,5].map((i) => <div key={i} className="h-16 rounded-2xl bg-line" />)}
          </div>
        )}

        {!loading && rows.length === 0 && (
          <div className="mt-8 text-center space-y-2">
            <p className="text-4xl">🏆</p>
            <p className="text-muted">{r.empty}</p>
          </div>
        )}

        {!loading && (
          <ol className="grid gap-2">
            {rows.map((x) => (
              <RankRow key={x.userId} x={x} isMe={x.userId === myId} />
            ))}
          </ol>
        )}
      </main>
    </PullToRefresh>
  );
}
