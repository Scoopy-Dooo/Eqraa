"use client";
import { useEffect, useState } from "react";
import { Btn } from "@/components/Btn";
import { PullToRefresh } from "@/components/PullToRefresh";

type Item = { id: string; type: string; title: string; body: string; createdAt: string; read: boolean };

const fmt = (iso: string) =>
  new Date(iso).toLocaleString("ar", { timeZone: "Africa/Khartoum", dateStyle: "short", timeStyle: "short" });

export function NotificationList({ initial }: { initial: Item[] }) {
  const [items, setItems]                   = useState(initial);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);

  // ── Mark ALL unread as read automatically when the page opens ──────
  useEffect(() => {
    const unreadIds = initial.filter((x) => !x.read).map((x) => x.id);
    if (unreadIds.length === 0) return;
    // Optimistic local update
    setItems((l) => l.map((x) => ({ ...x, read: true })));
    // Fire-and-forget to server
    fetch("/api/notifications/read", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ all: true }),
    }).catch(() => {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // only on mount

  async function refresh() {
    const res = await fetch("/api/notifications").catch(() => null);
    if (!res?.ok) return;
    const rows = await res.json();
    setItems(
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      rows.map((r: any) => ({
        id: r.id,
        type: r.type,
        title: (r.payload as { title: string }).title,
        body: (r.payload as { body: string }).body,
        createdAt: r.createdAt,
        read: !!r.readAt,
      }))
    );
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
          <div className="flex flex-wrap items-center justify-end gap-3">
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

        {items.length === 0 && (
          <div className="mt-8 text-center space-y-2">
            <p className="text-4xl">🔔</p>
            <p className="text-muted">لا توجد إشعارات بعد</p>
          </div>
        )}

        {items.map((x) => (
          <div
            key={x.id}
            className="grid gap-1 rounded-2xl border border-line bg-surface p-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1 grid gap-1">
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
