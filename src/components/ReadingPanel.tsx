"use client";
import { useEffect, useRef, useState } from "react";
import { kh } from "@/i18n/khatmah";
import { enqueue, removeFromQueue, saveHomeSnapshot, loadHomeSnapshot } from "@/lib/offline-db";
import { Btn } from "@/components/Btn";
import { Confetti } from "@/components/Confetti";
const k = kh.ar;
/** Haptic feedback on supported mobile devices; silently ignored elsewhere. */
function buzz(pattern: number | number[]) { try { navigator.vibrate?.(pattern); } catch {} }
type Props = { role?: string; assignmentId: string; part: number; initial: string; endsAt: string; serverNow: string; done: number; total: number; day: number };
const fmt = (ms: number) => { const s = Math.max(0, Math.floor(ms / 1000)); return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, "0")).join(":"); };

export function ReadingPanel(p: Props) {
  const [status, setStatus] = useState(p.initial);
  const [done, setDone]     = useState(p.done);
  const [ask, setAsk]       = useState(false);
  const [busy, setBusy]     = useState(false);
  const [err, setErr]       = useState("");
  const [queued, setQueued] = useState(false);
  const [left, setLeft]     = useState<number | null>(null);
  const [celebrate, setCelebrate] = useState(false);

  // Each action gets its own idempotency key so "start" and "finish" sent
  // while offline are never treated as duplicates of each other by the server.
  const startKey  = useRef(crypto.randomUUID());
  const finishKey = useRef(crypto.randomUUID());

  useEffect(() => { // countdown uses the server's clock offset, not the device clock (BR-T1)
    const off = Date.parse(p.serverNow) - Date.now(), end = Date.parse(p.endsAt);
    const tick = () => setLeft(end - (Date.now() + off)); tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [p.serverNow, p.endsAt]);

  useEffect(() => { // when the day ends while the page is open, reload once to pick up the new day (BR-T5)
    const ms = Date.parse(p.endsAt) - Date.now();
    if (ms <= 0) return;
    const id = setTimeout(() => location.reload(), ms + 2000);
    return () => clearTimeout(id);
  }, [p.endsAt]);

  /** Patches the IndexedDB home snapshot so the offline view reflects the
   *  latest status immediately after a successful (or optimistically-queued) action. */
  async function patchSnapshot(newStatus: string, doneDelta: number) {
    try {
      const snap = await loadHomeSnapshot();
      if (!snap) return;
      // Update the assignment that matches this panel
      if (snap.today.mine?.id === p.assignmentId) {
        snap.today.mine.status = newStatus;
        if (snap.today.progress) snap.today.progress.done = Math.max(0, snap.today.progress.done + doneDelta);
      }
      if (snap.today.backups) {
        snap.today.backups = snap.today.backups.map((b) =>
          b.id === p.assignmentId ? { ...b, status: newStatus, progress: { ...b.progress, done: Math.max(0, b.progress.done + doneDelta) } } : b
        );
      }
      await saveHomeSnapshot(snap);
    } catch { /* non-critical */ }
  }

  async function act(action: "start" | "finish" | "undo") {
    setBusy(true); setErr("");
    buzz(action === "finish" ? [30, 40, 80] : 15);

    // Undo while still queued — remove from IndexedDB queue before sending anything.
    if (action === "undo" && queued) {
      await removeFromQueue(p.assignmentId).catch(() => {});
      setStatus("assigned");
      setDone((d) => d - 1);
      startKey.current  = crypto.randomUUID();
      finishKey.current = crypto.randomUUID();
      setQueued(false);
      setBusy(false);
      await patchSnapshot("assigned", -1);
      return;
    }

    const iKey     = action === "start" ? startKey.current : action === "finish" ? finishKey.current : startKey.current;
    const endpoint = `/api/reading/${action}`;
    const body     = { assignmentId: p.assignmentId, idempotencyKey: iKey, clientTime: new Date().toISOString() };

    let isOffline = false;
    try {
      const r = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      if (!r.ok) { setErr(k.err); setBusy(false); return; }
    } catch { isOffline = true; }

    if (isOffline) {
      await enqueue({ idempotencyKey: iKey, endpoint, body });
      setQueued(true);
    }

    // Apply optimistic UI
    if (action === "start") {
      setStatus("reading");
      await patchSnapshot("reading", 0);
    } else if (action === "finish") {
      setStatus("completed");
      setDone((d) => d + 1);
      setAsk(false);
      setCelebrate(true);
      // Rotate finish key so a future undo+redo gets a fresh key
      finishKey.current = crypto.randomUUID();
      await patchSnapshot("completed", 1);
    } else {
      // Online undo
      setStatus("assigned");
      setDone((d) => d - 1);
      startKey.current  = crypto.randomUUID();
      finishKey.current = crypto.randomUUID();
      setQueued(false);
      await patchSnapshot("assigned", -1);
    }
    setBusy(false);
  }

  const btn = "min-h-14 w-full rounded-2xl px-6 text-lg font-semibold disabled:opacity-60";
  return (
    <section className="grid gap-5">
      <div className="relative rounded-3xl border border-line bg-surface p-8 text-center overflow-hidden">
        {celebrate && <Confetti onDone={() => setCelebrate(false)} />}
        <p className="text-muted">{k.day} {p.day}</p>
        {p.role === "backup" && <p className="font-semibold text-dawn-text">{k.backupFor}</p>}
        <p className="text-6xl font-bold text-primary">{k.part} {p.part}</p>
        <p className="mt-2 text-muted">{k.mine}</p>
        <p className={`mt-3 font-semibold transition-all duration-300 ${status === "completed" ? "text-primary text-lg" : ""}`}>
          {(k as Record<string, string>)[status] ?? status}
        </p>
        {queued && <p className="mt-1 text-sm text-dawn-text">{k.queued}</p>}
      </div>
      {status === "assigned" && <Btn busy={busy} onClick={() => act("start")} className={`${btn} bg-primary text-on-primary`}>{k.start}</Btn>}
      {status === "reading" && !ask && <Btn busy={busy} onClick={() => setAsk(true)} className={`${btn} bg-primary text-on-primary`}>{k.finish}</Btn>}
      {status === "reading" && ask && (
        <div className="grid gap-3 rounded-2xl border border-line p-4">
          <p>{k.confirmQ}</p>
          <div className="flex gap-3">
            <Btn busy={busy} onClick={() => act("finish")} className={`${btn} bg-primary text-on-primary`}>{k.yes}</Btn>
            <Btn onClick={() => setAsk(false)} className={`${btn} border border-line`}>{k.back}</Btn>
          </div>
        </div>
      )}
      {status === "completed" && <Btn busy={busy} onClick={() => act("undo")} className="min-h-11 text-muted underline">{k.undo}</Btn>}
      {err && <p role="alert" className="text-danger">{err}</p>}
      <div className="rounded-2xl border border-line bg-surface p-4">
        <p className="text-sm text-muted">{k.left}</p>
        <p dir="ltr" className="text-3xl font-bold tabular-nums">{left === null ? "--:--:--" : fmt(left)}</p>
        <p className="mt-3 text-sm text-muted">{k.progress}: {done}/{p.total}</p>
        <div className="mt-1 h-2 overflow-hidden rounded-full bg-line">
          <div className="h-full bg-primary transition-all duration-500" style={{ width: `${p.total ? (done / p.total) * 100 : 0}%` }} />
        </div>
      </div>
    </section>
  );
}
