"use client";
import { useEffect, useState } from "react";
import { OPTIONAL_TYPES, TYPE_LABELS } from "@/i18n/templates";

type SaveState = "idle" | "saving" | "saved" | "error";

export function PreferencesForm() {
  const [prefs,     setPrefs]     = useState<Record<string, boolean> | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [loading,   setLoading]   = useState(true);

  useEffect(() => {
    fetch("/api/notifications/preferences")
      .then((r) => r.json())
      .then((d) => { setPrefs(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  async function toggle(type: string) {
    if (!prefs) return;
    const prev = prefs[type];
    const next = !prev;
    // Optimistic update
    setPrefs((p) => ({ ...p!, [type]: next }));
    setSaveState("saving");
    try {
      const res = await fetch("/api/notifications/preferences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, enabled: next }),
      });
      if (!res.ok) throw new Error();
      setSaveState("saved");
      // Clear "saved" badge after 2s
      setTimeout(() => setSaveState("idle"), 2000);
    } catch {
      // Rollback on failure
      setPrefs((p) => ({ ...p!, [type]: prev }));
      setSaveState("error");
      setTimeout(() => setSaveState("idle"), 3000);
    }
  }

  if (loading) {
    return (
      <section className="grid gap-2 rounded-2xl border border-line bg-surface p-4 animate-pulse">
        <div className="h-5 w-32 rounded bg-line" />
        {[1, 2, 3].map((i) => <div key={i} className="h-9 rounded-xl bg-line" />)}
      </section>
    );
  }

  if (!prefs) return null;

  return (
    <section className="grid gap-3 rounded-2xl border border-line bg-surface p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-bold">تخصيص الإشعارات</h2>
        {saveState === "saving" && <span className="text-xs text-muted">جارٍ الحفظ…</span>}
        {saveState === "saved"  && <span className="text-xs text-primary">✓ تم الحفظ</span>}
        {saveState === "error"  && <span className="text-xs text-danger">تعذّر الحفظ — حاول مجدداً</span>}
      </div>

      <p className="text-sm text-muted">
        الإشعارات المهمة (جزء فائت، انقطاع الـStreak، تنبيه الفجر) لا يمكن إيقافها.
      </p>

      <div className="grid gap-1 divide-y divide-line">
        {OPTIONAL_TYPES.map((t) => (
          <label
            key={t}
            className="flex cursor-pointer items-center justify-between py-2.5 select-none"
          >
            <span className="text-sm">{TYPE_LABELS[t]}</span>
            <span
              role="switch"
              aria-checked={prefs[t]}
              onClick={() => toggle(t)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent
                transition-colors duration-200 focus:outline-none
                ${prefs[t] ? "bg-primary" : "bg-line"}`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow
                  transition duration-200
                  ${prefs[t] ? "translate-x-5" : "translate-x-0"}`}
              />
            </span>
          </label>
        ))}
      </div>
    </section>
  );
}
