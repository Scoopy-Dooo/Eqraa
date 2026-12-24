"use client";
import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FocusTrap } from "@/components/FocusTrap";
import { Avatar } from "@/components/Avatar";
import { AvatarBuilder } from "@/components/AvatarBuilder";
import { LogoutButton } from "@/components/LogoutButton";
import { PhoneInput } from "@/components/PhoneInput";
import { prof } from "@/i18n/profile";
import { parseAvatarKey, getDefaultAvatarConfig } from "@/lib/avataaars";
import Link from "next/link";

const p = prof.ar;

type ProfileData = {
  user: {
    id: number;
    firstName: string;
    lastName: string | null;
    phoneE164: string;
    gender: "male" | "female";
    avatarKey: string;
  };
  membership: { groupName: string; slot: number; currentPart: number | null } | null;
  streak: { current: number; protections: number };
  stats: { weeklyParts: number; monthlyParts: number; allTimeParts: number; commitment: number };
};

type ModalType = "avatar" | "name" | "phone" | "pin" | null;

// ── Reusable Modal shell ───────────────────────────────────────────────────────
function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const titleId = useId();
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <FocusTrap>
        <div
          className="w-full max-w-md rounded-2xl border border-line bg-surface p-6 space-y-4
            animate-[slide-up_.25s_ease]"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between">
            <h2 id={titleId} className="text-xl font-bold">{title}</h2>
            <button
              onClick={onClose}
              aria-label="إغلاق"
              className="size-8 flex items-center justify-center rounded-full text-muted hover:bg-line transition-colors"
            >
              ✕
            </button>
          </div>
          {children}
        </div>
      </FocusTrap>
      <style>{`@keyframes slide-up { from { transform: translateY(2rem); opacity: 0; } to { transform: translateY(0); opacity: 1; } }`}</style>
    </div>
  );
}

// ── Avatar Modal ───────────────────────────────────────────────────────────────
function AvatarModal({ onClose, avatarConfig, gender, onSave, saving, error }: {
  onClose: () => void;
  avatarConfig: ReturnType<typeof import("@/lib/avataaars").parseAvatarKey>;
  gender: "male" | "female";
  onSave: (key: string) => Promise<void>;
  saving: boolean;
  error: string;
}) {
  const titleId = useId();
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <FocusTrap>
        <div
          className="w-full max-w-lg max-h-[90vh] overflow-auto rounded-2xl border border-line bg-surface p-6"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between mb-4">
            <h2 id={titleId} className="text-xl font-bold">خصّص صورتك</h2>
            <button onClick={onClose} aria-label="إغلاق" className="size-8 flex items-center justify-center rounded-full text-muted hover:bg-line">✕</button>
          </div>
          <AvatarBuilder
            initialConfig={avatarConfig}
            gender={gender}
            onSave={onSave}
            onCancel={onClose}
            saving={saving}
            error={error}
          />
        </div>
      </FocusTrap>
    </div>
  );
}

// ── Commitment bar ─────────────────────────────────────────────────────────────
function CommitmentBar({ value }: { value: number }) {
  const color = value >= 80 ? "bg-primary" : value >= 50 ? "bg-dawn" : "bg-danger";
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-sm">
        <span className="text-muted">{p.commitment}</span>
        <span className="font-bold">{value}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-line">
        <div
          className={`h-full ${color} transition-all duration-700`}
          style={{ width: `${value}%` }}
        />
      </div>
    </div>
  );
}

// ── Main page ──────────────────────────────────────────────────────────────────
export default function ProfilePage() {
  useRouter(); // keep for future navigation
  const [data,      setData]      = useState<ProfileData | null>(null);
  const [loading,   setLoading]   = useState(true);
  const [isOffline, setIsOffline] = useState(false);
  const [modal,     setModal]     = useState<ModalType>(null);
  const [saving,    setSaving]    = useState(false);
  const [error,     setError]     = useState("");
  const [success,   setSuccess]   = useState("");
  const [editName,  setEditName]  = useState({ firstName: "", lastName: "" });
  const [editPhone, setEditPhone] = useState("");
  const [editPin,   setEditPin]   = useState({ current: "", new: "", confirm: "" });
  const successTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    fetch("/api/profile")
      .then((r) => r.json())
      .then((d: ProfileData) => {
        setData(d);
        setLoading(false);
        import("@/lib/offline-db")
          .then(({ savePageCache }) => savePageCache("profile", d).catch(() => {}));
      })
      .catch(() => {
        import("@/lib/offline-db")
          .then(({ loadPageCache }) =>
            loadPageCache<ProfileData>("profile").then((cached) => {
              setData(cached);
              setIsOffline(!!cached);
              setLoading(false);
            }).catch(() => setLoading(false))
          );
      });
  }, []);

  function showSuccess(msg: string) {
    setSuccess(msg);
    if (successTimer.current) clearTimeout(successTimer.current);
    successTimer.current = setTimeout(() => setSuccess(""), 3000);
  }

  const closeModal = () => { setModal(null); setError(""); setSaving(false); };

  /* ── Loading skeleton ─────────────────────────────────────────────────────── */
  if (loading) {
    return (
      <main className="mt-6 space-y-4 animate-pulse">
        <div className="h-8 w-32 rounded-xl bg-line" />
        <div className="h-28 rounded-2xl bg-line" />
        <div className="h-48 rounded-2xl bg-line" />
      </main>
    );
  }

  /* ── No data (never visited online) ──────────────────────────────────────── */
  if (!data) {
    return (
      <main className="mt-6 text-center space-y-3">
        <p className="text-4xl">📵</p>
        <p className="font-semibold">لا يوجد اتصال بالإنترنت</p>
        <p className="text-sm text-muted">افتح الصفحة مرة أولى وأنت متصل لحفظ بياناتك محليًا</p>
      </main>
    );
  }

  const { user, membership, streak, stats } = data;

  let avatarConfig;
  try { avatarConfig = parseAvatarKey(user.avatarKey); }
  catch { avatarConfig = getDefaultAvatarConfig(); }

  const inputCls    = "w-full min-h-11 rounded-xl border border-line bg-surface px-4";
  const btnPrimary  = "flex-1 min-h-11 rounded-xl bg-primary text-on-primary font-semibold disabled:opacity-50";
  const btnSecondary = "flex-1 min-h-11 rounded-xl border border-line font-semibold";

  /* ── Handlers ─────────────────────────────────────────────────────────────── */
  const handleSaveAvatar = async (avatarKey: string) => {
    setSaving(true); setError("");
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatar: avatarKey }),
      });
      if (!res.ok) throw new Error();
      setData((prev) => prev ? { ...prev, user: { ...prev.user, avatarKey } } : null);
      closeModal();
      showSuccess("تم تحديث الصورة ✓");
    } catch { setError(p.edit.error); }
    finally { setSaving(false); }
  };

  const handleSaveName = async () => {
    if (!editName.firstName.trim()) { setError("الاسم الأول مطلوب"); return; }
    setSaving(true); setError("");
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: editName.firstName.trim(),
          lastName:  editName.lastName.trim() || null,
        }),
      });
      if (!res.ok) throw new Error();
      setData((prev) => prev
        ? { ...prev, user: { ...prev.user, firstName: editName.firstName.trim(), lastName: editName.lastName.trim() || null } }
        : null
      );
      closeModal();
      showSuccess("تم تحديث الاسم ✓");
    } catch { setError(p.edit.error); }
    finally { setSaving(false); }
  };

  const handleSavePhone = async () => {
    if (!editPhone.startsWith("+") || editPhone.length < 7) {
      setError("اختر الدولة وأدخل رقمك كاملاً");
      return;
    }
    setSaving(true); setError("");
    try {
      const res = await fetch("/api/profile/phone", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newPhone: editPhone }),
      });
      const json = await res.json();
      if (!res.ok) {
        const msgs: Record<string, string> = {
          phone_taken:   "الرقم مُستخدَم مسبقًا",
          phoneTaken:    "الرقم مُستخدَم مسبقًا",
          invalid_phone: "الرقم غير صحيح — تأكد من المفتاح الدولي",
          invalidPhone:  "الرقم غير صحيح — تأكد من المفتاح الدولي",
          rate_limited:  "محاولات كثيرة، حاول لاحقًا",
          rateLimited:   "محاولات كثيرة، حاول لاحقًا",
        };
        setError(msgs[json.error] ?? p.phoneChange.error);
        return;
      }
      window.location.href = "/login";
    } catch { setError(p.phoneChange.error); }
    finally { setSaving(false); }
  };

  const handleSavePin = async () => {
    if (!editPin.current || !editPin.new || !editPin.confirm) { setError("كل الحقول مطلوبة"); return; }
    if (editPin.new !== editPin.confirm) { setError(p.pin.mismatch); return; }
    if (!/^\d{6}$/.test(editPin.new)) { setError(p.pin.weak); return; }
    setSaving(true); setError("");
    try {
      const res = await fetch("/api/profile/pin", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPin: editPin.current, newPin: editPin.new }),
      });
      const json = await res.json();
      if (!res.ok) {
        const msgs: Record<string, string> = {
          wrong_current_pin: p.pin.wrong,
          weak_pin:          p.pin.weak,
          rate_limited:      "محاولات كثيرة، حاول لاحقًا",
        };
        setError(msgs[json.error] ?? p.pin.error);
        return;
      }
      window.location.href = "/login";
    } catch { setError(p.pin.error); }
    finally { setSaving(false); }
  };

  /* ── Render ───────────────────────────────────────────────────────────────── */
  return (
    <main className="mt-6 space-y-6 lg:grid lg:grid-cols-[1fr_320px] lg:gap-8 lg:space-y-0 lg:items-start">
      <h1 className="text-2xl font-bold lg:col-span-2">{p.title}</h1>

      {/* Offline notice */}
      {isOffline && (
        <p role="status" className="rounded-xl border border-dawn bg-surface px-4 py-2 text-sm text-dawn-text lg:col-span-2">
          📵 وضع عدم الاتصال — تعرض آخر بيانات محفوظة
        </p>
      )}

      {/* Success toast */}
      {success && (
        <p role="status" className="rounded-xl border border-primary/40 bg-primary/5 px-4 py-2 text-sm font-semibold text-primary lg:col-span-2">
          {success}
        </p>
      )}

      {/* Left column: personal info card + action links */}
      <div className="space-y-6">
        {/* ── Personal info card ────────────────────────────────────────────── */}
        <section className="rounded-2xl border border-line bg-surface p-6 space-y-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => { if (!isOffline) setModal("avatar"); }}
              className="focus:outline-none focus:ring-2 focus:ring-primary rounded-full relative group"
              disabled={isOffline}
              aria-label="تغيير الصورة"
            >
              <Avatar k={user.avatarKey} size={72} />
              {!isOffline && (
                <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity text-white text-xs">
                  تغيير
                </span>
              )}
            </button>
            <div className="flex-1 min-w-0">
              <h2 className="text-xl font-bold truncate">{user.firstName} {user.lastName ?? ""}</h2>
              <p className="text-sm text-muted">{user.phoneE164}</p>
              <p className="text-xs text-muted mt-0.5">{user.gender === "male" ? p.male : p.female}</p>
            </div>
          </div>

          {/* Membership info */}
          {membership && (
            <div className="grid gap-2 border-t border-line pt-4 text-sm">
              <div className="flex justify-between">
                <span className="text-muted">{p.currentGroup}</span>
                <span className="font-semibold">{membership.groupName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">{p.slot}</span>
                <span className="font-semibold">{membership.slot}</span>
              </div>
              {membership.currentPart && (
                <div className="flex justify-between">
                  <span className="text-muted">{p.currentPart}</span>
                  <span className="font-semibold text-primary">الجزء {membership.currentPart}</span>
                </div>
              )}
            </div>
          )}
          {!membership && <p className="text-sm text-center text-muted border-t border-line pt-4">{p.noGroup}</p>}

          {/* Edit buttons */}
          {!isOffline && (
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-line">
              <button
                onClick={() => { setEditName({ firstName: user.firstName, lastName: user.lastName || "" }); setModal("name"); setError(""); }}
                className="min-h-10 rounded-xl border border-line px-3 py-2 text-sm font-semibold flex items-center justify-center gap-1.5"
              >
                ✏️ تعديل الاسم
              </button>
              <button
                onClick={() => { setEditPhone(""); setModal("phone"); setError(""); }}
                className="min-h-10 rounded-xl border border-line px-3 py-2 text-sm font-semibold flex items-center justify-center gap-1.5"
              >
                📱 تغيير الهاتف
              </button>
              <button
                onClick={() => { setEditPin({ current: "", new: "", confirm: "" }); setModal("pin"); setError(""); }}
                className="col-span-2 min-h-10 rounded-xl border border-line px-3 py-2 text-sm font-semibold flex items-center justify-center gap-1.5"
              >
                🔒 {p.changePin}
              </button>
            </div>
          )}
        </section>

        {/* ── Action links ──────────────────────────────────────────────────── */}
        <div className="space-y-3">
          <Link href="/notifications" className="flex items-center gap-3 min-h-11 rounded-xl border border-line bg-surface px-4 py-3 font-semibold">
            🔔 <span>{p.notificationSettings}</span>
          </Link>
          <Link href="/history" className="flex items-center gap-3 min-h-11 rounded-xl border border-line bg-surface px-4 py-3 font-semibold">
            📋 <span>{p.history}</span>
          </Link>
          <LogoutButton />
        </div>
      </div>

      {/* Right column: stats card (sticky on lg) */}
      <div className="lg:sticky lg:top-20 space-y-6">
        {/* ── Stats card ──────────────────────────────────────────────────── */}
        <section className="rounded-2xl border border-line bg-surface p-6 space-y-5">
          <h2 className="text-lg font-bold">{p.stats}</h2>

          {/* Streak + protections */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-primary/5 border border-primary/20 p-4 text-center">
              <p className="text-3xl font-bold text-primary">{streak.current}</p>
              <p className="text-xs text-muted mt-1">🔥 {p.streak}</p>
            </div>
            <div className="rounded-xl bg-dawn/10 border border-dawn/20 p-4 text-center">
              <p className="text-3xl font-bold text-dawn-text">{streak.protections}</p>
              <p className="text-xs text-muted mt-1">🛡 {p.protections}</p>
            </div>
          </div>

          {/* Parts read */}
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-muted">{p.partsRead}</h3>
            <div className="grid grid-cols-3 gap-2 text-center">
              {[
                { label: p.weekly,  value: stats.weeklyParts  },
                { label: p.monthly, value: stats.monthlyParts },
                { label: p.allTime, value: stats.allTimeParts },
              ].map(({ label, value }) => (
                <div key={label} className="rounded-xl border border-line bg-surface p-3">
                  <p className="text-2xl font-bold">{value}</p>
                  <p className="text-xs text-muted mt-0.5">{label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Commitment bar */}
          <CommitmentBar value={stats.commitment} />
        </section>
      </div>

      {/* ══ Modals ══════════════════════════════════════════════════════════════ */}

      {/* Avatar — full-width bottom sheet on mobile */}
      {modal === "avatar" && (
        <AvatarModal
          onClose={closeModal}
          avatarConfig={avatarConfig}
          gender={user.gender}
          onSave={handleSaveAvatar}
          saving={saving}
          error={error}
        />
      )}

      {/* Name */}
      {modal === "name" && (
        <Modal title={p.edit.title} onClose={closeModal}>
          <div className="space-y-3">
            <label className="grid gap-1 text-sm">
              {p.edit.firstName}
              <input
                type="text"
                value={editName.firstName}
                onChange={(e) => setEditName((x) => ({ ...x, firstName: e.target.value }))}
                className={inputCls}
                maxLength={30}
                autoFocus
              />
            </label>
            <label className="grid gap-1 text-sm">
              {p.edit.lastName}
              <input
                type="text"
                value={editName.lastName}
                onChange={(e) => setEditName((x) => ({ ...x, lastName: e.target.value }))}
                className={inputCls}
                maxLength={30}
              />
            </label>
          </div>
          {error && <p className="text-sm text-danger">{error}</p>}
          <div className="flex gap-3">
            <button onClick={handleSaveName} disabled={saving} className={btnPrimary}>
              {saving ? "جارٍ الحفظ…" : p.edit.save}
            </button>
            <button onClick={closeModal} className={btnSecondary}>{p.edit.cancel}</button>
          </div>
        </Modal>
      )}

      {/* Phone */}
      {modal === "phone" && (
        <Modal title={p.phoneChange.title} onClose={closeModal}>
          <div className="grid gap-1 text-sm">
            <span>{p.phoneChange.newPhone}</span>
            <PhoneInput name="_phone_ui" onChange={(e164) => setEditPhone(e164)} showValidation />
            <p className="text-xs text-muted mt-1">
              الرقم الحالي: <span dir="ltr">{user.phoneE164}</span>
            </p>
          </div>
          {error && <p className="text-sm text-danger">{error}</p>}
          <p className="text-xs text-muted rounded-xl bg-dawn/10 px-3 py-2 border border-dawn/20">
            ⚠️ تغيير الهاتف سيُنهي جلستك الحالية وكل الجلسات الأخرى.
          </p>
          <div className="flex gap-3">
            <button onClick={handleSavePhone} disabled={saving} className={btnPrimary}>
              {saving ? "جارٍ الحفظ…" : p.phoneChange.save}
            </button>
            <button onClick={closeModal} className={btnSecondary}>{p.phoneChange.cancel}</button>
          </div>
        </Modal>
      )}

      {/* PIN */}
      {modal === "pin" && (
        <Modal title={p.pin.title} onClose={closeModal}>
          <div className="space-y-3">
            {[
              { label: p.pin.currentPin, key: "current" as const, autocomplete: "current-password" },
              { label: p.pin.newPin,     key: "new"     as const, autocomplete: "new-password"     },
              { label: p.pin.confirmPin, key: "confirm" as const, autocomplete: "new-password"     },
            ].map(({ label, key, autocomplete }) => (
              <label key={key} className="grid gap-1 text-sm">
                {label}
                <input
                  type="password"
                  inputMode="numeric"
                  value={editPin[key]}
                  onChange={(e) => setEditPin((x) => ({ ...x, [key]: e.target.value }))}
                  maxLength={6}
                  autoComplete={autocomplete}
                  className={inputCls}
                  dir="ltr"
                />
              </label>
            ))}
          </div>
          {error && <p className="text-sm text-danger">{error}</p>}
          <div className="flex gap-3">
            <button onClick={handleSavePin} disabled={saving} className={btnPrimary}>
              {saving ? "جارٍ الحفظ…" : p.pin.save}
            </button>
            <button onClick={closeModal} className={btnSecondary}>{p.pin.cancel}</button>
          </div>
        </Modal>
      )}
    </main>
  );
}
