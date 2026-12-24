"use client";
/**
 * A small FIFO queue in IndexedDB for reading actions made while offline. Order matters (e.g. a finish must reach
 * the server before an undo of it), so the store uses an auto-incrementing key rather than the idempotency key —
 * two different actions on the same part must never overwrite each other locally (BR-O1..O3, Case 8).
 *
 * Also stores a snapshot of the home screen data so the app is usable when the device is fully offline.
 * The snapshot is written every time a successful /api/home response is received, and read on mount when
 * the network request fails (BR-11 extension).
 */
export type QueuedAction = { idempotencyKey: string; endpoint: string; body: Record<string, unknown> };

/** Shape returned by /api/home — mirrored here so both sides share one type. */
export type HomeSnapshot = {
  savedAt: string; // ISO — when this snapshot was written
  user: { firstName: string; avatarKey: string };
  today: {
    state: "open" | "no_group" | "not_started";
    groupName?: string;
    mine?: { id: string; part: number; status: string } | null;
    day?: { number: number; endsAt: string };
    progress?: { done: number; total: number };
    serverNow?: string;
    backups?: { id: string; part: number; groupName: string; day: number; endsAt: string; status: string; progress: { done: number; total: number } }[];
  };
  streak: { current: number; best: number; protections: number; toward: number };
  missed: { id: string; part: number; date: string }[];
};

const DB_VERSION = 2;
function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open("eqraa", DB_VERSION);
    r.onupgradeneeded = (e) => {
      const db = r.result;
      if (!db.objectStoreNames.contains("queue")) db.createObjectStore("queue", { autoIncrement: true });
      if (!db.objectStoreNames.contains("cache")) db.createObjectStore("cache");
      // migrate from v1: queue store already existed, cache is new
      void e;
    };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
export async function saveHomeSnapshot(data: HomeSnapshot) {
  const db = await open();
  await new Promise<void>((res, rej) => {
    const tx = db.transaction("cache", "readwrite");
    tx.objectStore("cache").put(data, "home");
    tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error);
  });
}

export async function loadHomeSnapshot(): Promise<HomeSnapshot | null> {
  const db = await open();
  return new Promise((res, rej) => {
    const tx = db.transaction("cache", "readonly");
    const req = tx.objectStore("cache").get("home");
    req.onsuccess = () => res((req.result as HomeSnapshot) ?? null);
    req.onerror = () => rej(req.error);
  });
}

/** Generic page cache — saves any JSON payload under a string key. */
export async function savePageCache<T>(key: string, data: T): Promise<void> {
  const db = await open();
  await new Promise<void>((res, rej) => {
    const tx = db.transaction("cache", "readwrite");
    tx.objectStore("cache").put(data, key);
    tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error);
  });
}

export async function loadPageCache<T>(key: string): Promise<T | null> {
  const db = await open();
  return new Promise((res, rej) => {
    const tx = db.transaction("cache", "readonly");
    const req = tx.objectStore("cache").get(key);
    req.onsuccess = () => res((req.result as T) ?? null);
    req.onerror = () => rej(req.error);
  });
}

export async function enqueue(a: QueuedAction) {
  const db = await open();
  await new Promise<void>((res, rej) => {
    const tx = db.transaction("queue", "readwrite");
    tx.objectStore("queue").add(a);
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
  });
  // Register a Background Sync so the browser can flush the queue even if the
  // tab is closed. Falls back silently on browsers without the API (iOS < 16.4,
  // Firefox) — the existing window.online handler in SyncManager covers them.
  try {
    if ("serviceWorker" in navigator && "SyncManager" in window) {
      const reg = await navigator.serviceWorker.ready;
      await reg.sync.register("eqraa-reading-sync");
    }
  } catch { /* non-critical — queue will flush on next app open */ }
}

/**
 * Removes every queued action whose assignmentId matches. Used when the user
 * undoes an offline action before it was ever sent — avoids replaying a
 * "start" or "finish" that was already cancelled locally.
 */
export async function removeFromQueue(assignmentId: string): Promise<void> {
  const items = await listQueue();
  const toDelete = items.filter((i) => i.value.body?.assignmentId === assignmentId);
  if (toDelete.length === 0) return;
  const db = await open();
  await Promise.all(
    toDelete.map(
      ({ key }) =>
        new Promise<void>((res, rej) => {
          const tx = db.transaction("queue", "readwrite");
          tx.objectStore("queue").delete(key);
          tx.oncomplete = () => res();
          tx.onerror = () => rej(tx.error);
        })
    )
  );
}

async function listQueue(): Promise<{ key: IDBValidKey; value: QueuedAction }[]> {
  const db = await open();
  return new Promise((res, rej) => {
    const tx = db.transaction("queue", "readonly");
    const items: { key: IDBValidKey; value: QueuedAction }[] = [];
    const req = tx.objectStore("queue").openCursor();
    req.onsuccess = () => {
      const c = req.result;
      if (c) { items.push({ key: c.key, value: c.value }); c.continue(); }
      else res(items);
    };
    req.onerror = () => rej(req.error);
  });
}

async function dequeue(key: IDBValidKey) {
  const db = await open();
  await new Promise<void>((res, rej) => {
    const tx = db.transaction("queue", "readwrite");
    tx.objectStore("queue").delete(key);
    tx.oncomplete = () => res();
    tx.onerror = () => rej(tx.error);
  });
}

export const queueCount = async () => (await listQueue()).length;
export const hasQueuedItems = async () => (await queueCount()) > 0;

/** Replays queued actions in order. Stops at the first one that still can't reach the server (still offline). A
 * rejection the server will never accept (e.g. the day closed) is dropped rather than retried forever. */
export async function flushQueue() {
  for (const { key, value } of await listQueue()) {
    try {
      const r = await fetch(value.endpoint, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(value.body) });
      if (r.ok || r.status === 409 || r.status === 404) await dequeue(key);
      else break; // unexpected error: leave queued, don't risk silently dropping a real reading
    } catch { break; } // still offline
  }
}
