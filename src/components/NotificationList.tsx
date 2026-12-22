"use client";
import { useState } from "react";
import { Btn } from "@/components/Btn";

type Item = { id: string; type: string; title: string; body: string; createdAt: string; read: boolean };

const fmt = (iso: string) =>
  new Date(iso).toLocaleString("ar", { timeZone: "Africa/Khartoum", dateStyle: "short", timeStyle: "short" });

export function NotificationList({ initial }: { initial: Item[] }) {
  const [items, setItems] = useState(initial);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const unread = items.some((x) => !x.read);

  async function markAll() {
    setItems((l) => l.map((x) => ({ ...x, read: true })));
    await fetch("/api/notifications/read", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ all: true }) });
  }

  async function markOne(id: string) {
    setItems((l) => l.map((x) => (x.id === id ? { ...x, read: true } : x)));
    await fetch("/api/notifications/read", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
  }

  async function deleteOne(id: string) {
    setItems((l) => l.filter((x) => x.id !== id));
    await fetch("/api/notifications/delete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
  }

  async function deleteAll() {
    setItems([]);
    setConfirmDeleteAll(false);
    await fetch("/api/notifications/delete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ all: true }) });
  }

  return (
    <section className="grid gap-2">
      {/* Toolbar */}
      {items.length > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          {unread && (
            <Btn onClick={markAll} className="text-sm text-primary underline">
              تحديد الكل كمقروء
            </Btn>
          )}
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

      {items.length === 0 && <p className="text-muted">لا توجد إشعارات بعد</p>}

      {items.map((x) => (
        <div
          key={x.id}
          className={`grid gap-1 rounded-2xl border p-4 ${x.read ? "border-line bg-surface" : "border-primary bg-surface"}`}
        >
          <div className="flex items-start justify-between gap-2">
            <button
              onClick={() => !x.read && markOne(x.id)}
              className="flex-1 grid gap-1 text-start ripple-parent"
            >
              <div className="flex items-center gap-2">
                <b>{x.title}</b>
                {!x.read && <span className="size-2 shrink-0 rounded-full bg-primary" />}
              </div>
              <p className="text-muted">{x.body}</p>
              <p className="text-xs text-muted" dir="ltr">{fmt(x.createdAt)}</p>
            </button>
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
  );
}
