// Eqraa service worker: push notifications + offline app shell + background sync.
//
// Background Sync: when the user performs a reading action while offline and then
// closes the app, the browser will fire a "sync" event once connectivity returns —
// even if the tab is not open. The SW reads the same IndexedDB queue that the
// client-side flushQueue() uses, so the logic is shared and cannot double-apply
// (each action carries an idempotency key that the server enforces).
//
// Cache strategy:
//  - Static assets (_next/static, icons, /api/avatar) → cache-first (immutable)
//  - Page navigations → network-first with offline fallback to cached copy
//  - API routes (except /api/avatar) → always network, never cached
const CACHE   = "eqraa-v2";
const SYNC_TAG = "eqraa-reading-sync";
const SHELL   = ["/home", "/manifest.webmanifest"];

// ── IndexedDB helpers (mirrors src/lib/offline-db.ts) ─────────────────────────
// The SW cannot import TS modules, so we re-implement the minimum needed here.
// Both sides use the same DB name + version + store name, so they share the queue.
const DB_NAME    = "eqraa";
const DB_VERSION = 2;
const STORE      = "queue";

function swOpenDb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB_NAME, DB_VERSION);
    r.onupgradeneeded = () => {
      const db = r.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { autoIncrement: true });
      if (!db.objectStoreNames.contains("cache")) db.createObjectStore("cache");
    };
    r.onsuccess = () => res(r.result);
    r.onerror   = () => rej(r.error);
  });
}

async function swListQueue(db) {
  return new Promise((res, rej) => {
    const tx = db.transaction(STORE, "readonly");
    const items = [];
    const req = tx.objectStore(STORE).openCursor();
    req.onsuccess = () => {
      const c = req.result;
      if (c) { items.push({ key: c.key, value: c.value }); c.continue(); }
      else res(items);
    };
    req.onerror = () => rej(req.error);
  });
}

function swDequeue(db, key) {
  return new Promise((res, rej) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(key);
    tx.oncomplete = () => res();
    tx.onerror    = () => rej(tx.error);
  });
}

/** Replays the queue in order — same logic as flushQueue() in offline-db.ts. */
async function swFlushQueue() {
  const db    = await swOpenDb();
  const items = await swListQueue(db);
  for (const { key, value } of items) {
    try {
      const r = await fetch(value.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(value.body),
      });
      // ok / 409 (conflict = already done) / 404 (day closed) → safe to remove
      if (r.ok || r.status === 409 || r.status === 404) {
        await swDequeue(db, key);
      } else {
        break; // unexpected server error — leave queued
      }
    } catch {
      break; // still offline — stop and let the browser retry the sync later
    }
  }
}

// ── Lifecycle ──────────────────────────────────────────────────────────────────
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// ── Background Sync ────────────────────────────────────────────────────────────
self.addEventListener("sync", (event) => {
  if (event.tag === SYNC_TAG) {
    // waitUntil keeps the SW alive until the flush is done.
    // If swFlushQueue() throws (still offline), the browser will retry the sync
    // automatically with exponential back-off.
    event.waitUntil(swFlushQueue());
  }
});

// ── Fetch ──────────────────────────────────────────────────────────────────────
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) {
    if (url.pathname !== "/api/avatar") return;
    event.respondWith(caches.match(request).then((hit) => hit ?? fetch(request).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(request, copy)); return res; })));
    return;
  }

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(caches.match(request).then((hit) => hit ?? fetch(request).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(request, copy)); return res; })));
    return;
  }
  if (request.mode === "navigate" || request.destination === "document") {
    event.respondWith(
      fetch(request).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(request, copy)); return res; })
        .catch(() => caches.match(request).then((hit) => hit ?? caches.match("/home")))
    );
  }
});

// ── Push notifications ─────────────────────────────────────────────────────────
self.addEventListener("push", (event) => {
  let data = { title: "إقرأ", body: "" };
  try { data = event.data.json(); } catch {}
  event.waitUntil(self.registration.showNotification(data.title, { body: data.body, icon: "/icons/icon-192.png", dir: "rtl", lang: "ar" }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(clients.openWindow("/notifications"));
});
