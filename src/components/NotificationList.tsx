"use client";
import { useEffect, useRef, useState } from "react";
import { Btn } from "@/components/Btn";
import { PullToRefresh } from "@/components/PullToRefresh";

type Item = { id: string; type: string; title: string; body: string; createdAt: string; read: boolean };

const fmt = (iso: string) =>
  new Date(iso).toLocaleString("ar", { timeZone: "Africa/Khartoum", dateStyle: "short", timeStyle: "short" });

export function NotificationList({ initial }: { initial: Item[] }) {
  const [items, setItems]                       = useState(initial);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const [refreshing, setRefreshing]             = useState(false);
  // Keep a stable ref to the initial list so the mark-as-read effect only runs once on mount.
  const initialRef = useRef(initial);

  // Mark ALL unread as read when the page opens (once on mount only).
  useEffect(() => {
    const unreadIds = initialRef.current.filter((x) => !x.read).map((x) => x.id);
    if (unreadIds.length === 0) return;
    setItems((l) => l.map((x) => ({ ...x, read: true })));
    fetch("/api/notifications/read", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ all: true }),
    }).catch(() => {});
  }, []); // intentionally runs once on mount

  async function refresh() {
    setRefreshing(true);
    try {
      const res = await fetch("/api/notifications");
      if (!res.ok) return;
      const rows: Array<{
        id: string; type: string; payload: { title: string; body: string }; createdAt: string; readAt: string | null;
      }> = await res.json();
      setItems(
        rows.map((r) => ({
          id:        r.id,
          type:      r.type,
          title:     r.payload.title,
          body:      r.payload.body,
          createdAt: r.createdAt,
          read:      !!r.readAt,
        }))
      );
    } catch { /* offline — keep current list */ }
    finally { setRefreshing(false); }
  }

  async function deleteOne(id: string) {
    setItems((l) => l.filter((x) => x.id !== id));
    await fetch("/api/notifications/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
  }

  async function deleteAll() {
    setItems([]);
    setConfirmDeleteAll(false);
    await fetch("/api/notifications/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ all: true }),
    });
  }

  return (
    <PullToRefresh onRefresh={refresh}>
      <section className="grid gap-2">
        {/* Toolbar */}
        {items.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Refresh indicator */}
            <span className={`text-xs text-muted transition-opacity ${refreshing ? "opacity-100" : "opacity-0"}`}>
              جارٍ التحديث…
            </span>

            {!confirmDeleteAll ? (
              <Btn onClick={() => setConfirmDeleteAll(true)} className="text-sm text-danger underline">
                حذف الكل
              </Btn>
            ) : (
              <span className="flex items-center gap-2 text-sm">
                <span className="text-muted">تأكيد الحذف؟</span>
                <Btn onClick={deleteAll} className="font-semibold text-danger underline">نعم</Btn>
                <Btn onClick={() => setConfirmDeleteAll(false)} className="text-muted underline">لا</Btn>
              </span>
            )}
          </div>
        )}

        {items.length === 0 && !refreshing && (
          <div className="mt-8 text-center space-y-2">
            <p className="text-4xl">🔔</p>
            <p className="text-muted">لا توجد إشعارات بعد</p>
          </div>
        )}

        {refreshing && items.length === 0 && (
          <div className="grid gap-2 animate-pulse">
            {[1, 2, 3].map((i) => <div key={i} className="h-20 rounded-2xl bg-line" />)}
          </div>
        )}

        {items.map((x) => (
          <div
            key={x.id}
            className={`grid gap-1 rounded-2xl border bg-surface p-4 transition-colors
              ${x.read ? "border-line" : "border-primary/40 bg-primary/5"}`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 grid gap-1">
                {!x.read && <span className="text-xs font-bold text-primary">جديد</span>}
                <b className="text-sm">{x.title}</b>
                <p className="text-sm text-muted">{x.body}</p>
                <p className="text-xs text-muted" dir="ltr">{fmt(x.createdAt)}</p>
              </div>
              <Btn
                onClick={() => deleteOne(x.id)}
                aria-label="حذف الإشعار"
                className="mt-0.5 shrink-0 size-7 flex items-center justify-center rounded-full text-muted hover:text-danger hover:bg-line transition-colors"
              >
                ✕
              </Btn>
            </div>
          </div>
        ))}
      </section>
    </PullToRefresh>
  );
}
