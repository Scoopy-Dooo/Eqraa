"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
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
  membership: {
    groupName: string;
    slot: number;
    currentPart: number | null;
  } | null;
  streak: { current: number; protections: number };
  stats: {
    weeklyParts: number;
    monthlyParts: number;
    allTimeParts: number;
    commitment: number;
  };
};

type ModalType = "avatar" | "name" | "phone" | "pin" | null;

export default function ProfilePage() {
  const router   = useRouter();
  const [data, setData]       = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(false);
  const [modal, setModal]     = useState<ModalType>(null);
  const [saving, setSaving]   = useState(false);
  const [error, setError]     = useState("");
  const [editName, setEditName]   = useState({ firstName: "", lastName: "" });
  const [editPhone, setEditPhone] = useState("");
  const [editPin, setEditPin]     = useState({ current: "", new: "", confirm: "" });

  useEffect(() => {
    fetch("/api/profile")
      .then((r) => r.json())
      .then((d: ProfileData) => {
        setData(d);
        setLoading(false);
        // cache for next offline visit
        import("@/lib/offline-db")
          .then(({ savePageCache }) => savePageCache("profile", d).catch(() => {}));
      })
      .catch(() => {
        import("@/lib/offline-db")
          .then(({ loadPageCache }) =>
            loadPageCache<ProfileData>("profile")
              .then((cached) => {
                setData(cached);
                setIsOffline(!!cached);
                setLoading(false);
              })
              .catch(() => setLoading(false))
          );
      });
  }, []);

  /* ── Loading skeleton ───────────────────────────────────────────── */
  if (loading) {
    return (
      <main className="mt-6 space-y-4 animate-pulse">
        <div className="h-8 w-32 rounded-xl bg-line" />
        <div className="h-28 rounded-2xl bg-line" />
        <div className="h-48 rounded-2xl bg-line" />
      </main>
    );
  }

  /* ── No data at all (never visited online) ──────────────────────── */
  if (!data) {
    return (
      <main className="mt-6 text-center space-y-3">
        <p className="text-4xl">📵</p>
        <p className="font-semibold">لا يوجد اتصال بالإنترنت</p>
        <p className="text-sm text-muted">افتح الصفحة مرة أولى وأنت متصل لحفظ بياناتك محليًا</p>
      </main>
    );
  }

  /* ── Helpers ────────────────────────────────────────────────────── */
  const closeModal = () => { setModal(null); setError(""); setSaving(false); };

  const openAvatarModal = () => { setModal("avatar"); setError(""); };
  const openNameModal   = () => { setEditName({ firstName: data.user.firstName, lastName: data.user.lastName || "" }); setModal("name"); setError(""); };
  const openPhoneModal  = () => { setEditPhone(""); setModal("phone"); setError(""); };
  const openPinModal    = () => { setEditPin({ current: "", new: "", confirm: "" }); setModal("pin"); setError(""); };

  const handleSaveAvatar = async (avatarKey: string) => {
    setSaving(true); setError("");
    try {
      const res = await fetch("/api/profile", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ avatar: avatarKey }) });
      if (!res.ok) throw new Error();
      setData((prev) => prev ? { ...prev, user: { ...prev.user, avatarKey } } : null);
      closeModal();
    } catch { setError(p.edit.error); }
    finally { setSaving(false); }
  };

  const handleSaveName = async () => {
    if (!editName.firstName.trim()) { setError("الاسم الأول مطلوب"); return; }
    setSaving(true); setError("");
    try {
      const res = await fetch("/api/profile", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ firstName: editName.firstName.trim(), lastName: editName.lastName.trim() || null }) });
      if (!res.ok) throw new Error();
      setData((prev) => prev ? { ...prev, user: { ...prev.user, firstName: editName.firstName.trim(), lastName: editName.lastName.trim() || null } } : null);
      closeModal();
    } catch { setError(p.edit.error); }
    finally { setSaving(false); }
  };

  const handleSavePhone = async () => {
    // editPhone now contains a full E.164 value from PhoneInput
    if (!editPhone.startsWith("+")) { setError("اختر الدولة وأدخل رقمك"); return; }
    setSaving(true); setError("");
    try {
      const res = await fetch("/api/profile/phone", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ newPhone: editPhone }) });
      const json = await res.json();
      if (!res.ok) {
        const msgs: Record<string, string> = { phone_taken: "الرقم مُستخدَم مسبقًا", invalid_phone: "الرقم غير صحيح", rate_limited: "محاولات كثيرة، حاول لاحقًا" };
        setError(msgs[json.error] ?? p.phoneChange.error); return;
      }
      // phone change revokes every session — go back to login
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
      const res = await fetch("/api/profile/pin", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ currentPin: editPin.current, newPin: editPin.new }) });
      const json = await res.json();
      if (!res.ok) {
        const msgs: Record<string, string> = { wrong_current_pin: p.pin.wrong, weak_pin: p.pin.weak, rate_limited: "محاولات كثيرة، حاول لاحقًا" };
        setError(msgs[json.error] ?? p.pin.error); return;
      }
      window.location.href = "/login";
    } catch { setError(p.pin.error); }
    finally { setSaving(false); }
  };

  const { user, membership, streak, stats } = data;
  let avatarConfig;
  try { avatarConfig = parseAvatarKey(user.avatarKey); }
  catch { avatarConfig = getDefaultAvatarConfig(); }

  const inputCls = "w-full min-h-11 rounded-xl border border-line bg-surface px-4";
  const btnPrimary = "flex-1 min-h-11 rounded-xl bg-primary text-on-primary font-semibold disabled:opacity-50";
  const btnSecondary = "flex-1 min-h-11 rounded-xl border border-line font-semibold";

  return (
    <main className="mt-6 space-y-6">
      <h1 className="text-2xl font-bold">{p.title}</h1>

      {/* Offline notice */}
      {isOffline && (
        <p role="status" className="rounded-xl border border-dawn bg-surface px-4 py-2 text-sm text-dawn-text">
          📵 وضع عدم الاتصال — تعرض آخر بيانات محفوظة
        </p>
      )}

      {/* Personal Info */}
      <section className="rounded-2xl border border-line bg-surface p-6 space-y-4">
        <div className="flex items-center gap-4">
          <button onClick={openAvatarModal} className="focus:outline-none focus:ring-2 focus:ring-primary rounded-full" disabled={isOffline}>
            <Avatar k={user.avatarKey} size={64} />
          </button>
          <div className="flex-1">
            <h2 className="text-xl font-bold">{user.firstName} {user.lastName || ""}</h2>
            <p className="text-sm text-muted">{user.phoneE164}</p>
          </div>
        </div>

        <div className="grid gap-3 border-t border-line pt-4">
          <div className="flex justify-between">
            <span className="text-muted">{p.gender}</span>
            <span className="font-semibold">{user.gender === "male" ? p.male : p.female}</span>
          </div>
          {membership && (
            <>
              <div className="flex justify-between"><span className="text-muted">{p.currentGroup}</span><span className="font-semibold">{membership.groupName}</span></div>
              <div className="flex justify-between"><span className="text-muted">{p.slot}</span><span className="font-semibold">{membership.slot}</span></div>
              {membership.currentPart && <div className="flex justify-between"><span className="text-muted">{p.currentPart}</span><span className="font-semibold">{membership.currentPart}</span></div>}
            </>
          )}
          {!membership && <div className="text-center text-muted">{p.noGroup}</div>}
        </div>

        {/* Edit buttons — hidden offline (can't save) */}
        {!isOffline && (
          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-line">
            <button onClick={openNameModal} className="min-h-11 rounded-xl border border-line px-4 py-2 text-sm font-semibold">تعديل الاسم</button>
            <button onClick={openPhoneModal} className="min-h-11 rounded-xl border border-line px-4 py-2 text-sm font-semibold">تغيير الهاتف</button>
            <button onClick={openPinModal} className="col-span-2 min-h-11 rounded-xl border border-line px-4 py-2 text-sm font-semibold">{p.changePin}</button>
          </div>
        )}
      </section>

      {/* Stats */}
      <section className="rounded-2xl border border-line bg-surface p-6 space-y-4">
        <h2 className="text-lg font-bold">{p.stats}</h2>
        <div className="grid grid-cols-2 gap-4">
          <div className="text-center"><p className="text-3xl font-bold text-primary">{streak.current}</p><p className="text-sm text-muted">{p.streak}</p></div>
          <div className="text-center"><p className="text-3xl font-bold text-dawn-text">{streak.protections}</p><p className="text-sm text-muted">{p.protections}</p></div>
        </div>
        <div className="border-t border-line pt-4 space-y-3">
          <h3 className="font-semibold">{p.partsRead}</h3>
          <div className="flex justify-between"><span className="text-muted">{p.weekly}</span><span className="font-semibold">{stats.weeklyParts}</span></div>
          <div className="flex justify-between"><span className="text-muted">{p.monthly}</span><span className="font-semibold">{stats.monthlyParts}</span></div>
          <div className="flex justify-between"><span className="text-muted">{p.allTime}</span><span className="font-semibold">{stats.allTimeParts}</span></div>
          <div className="flex justify-between"><span className="text-muted">{p.commitment}</span><span className="font-semibold">{stats.commitment}%</span></div>
        </div>
      </section>

      {/* Actions */}
      <div className="space-y-3">
        <Link href="/notifications" className="block min-h-11 rounded-xl border border-line bg-surface px-4 py-3 text-center font-semibold">{p.notificationSettings}</Link>
        <Link href="/history" className="block min-h-11 rounded-xl border border-line bg-surface px-4 py-3 text-center font-semibold">{p.history}</Link>
        <LogoutButton />
      </div>

      {/* ── Modals ──────────────────────────────────────────────────── */}

      {modal === "avatar" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={closeModal}>
          <div className="max-w-2xl w-full max-h-[90vh] overflow-auto rounded-2xl border border-line bg-surface p-6" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-xl font-bold mb-4">خصّص صورتك</h2>
            <AvatarBuilder initialConfig={avatarConfig} gender={user.gender} onSave={handleSaveAvatar} onCancel={closeModal} saving={saving} error={error} />
          </div>
        </div>
      )}

      {modal === "name" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={closeModal}>
          <div className="max-w-md w-full rounded-2xl border border-line bg-surface p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-xl font-bold">{p.edit.title}</h2>
            <div className="space-y-3">
              <label className="grid gap-1 text-sm">{p.edit.firstName}<input type="text" value={editName.firstName} onChange={(e) => setEditName((x) => ({ ...x, firstName: e.target.value }))} className={inputCls} maxLength={30} /></label>
              <label className="grid gap-1 text-sm">{p.edit.lastName}<input type="text" value={editName.lastName} onChange={(e) => setEditName((x) => ({ ...x, lastName: e.target.value }))} className={inputCls} maxLength={30} /></label>
            </div>
            {error && <p className="text-sm text-danger">{error}</p>}
            <div className="flex gap-3">
              <button onClick={handleSaveName} disabled={saving} className={btnPrimary}>{saving ? "جاري الحفظ…" : p.edit.save}</button>
              <button onClick={closeModal} className={btnSecondary}>{p.edit.cancel}</button>
            </div>
          </div>
        </div>
      )}

      {modal === "phone" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={closeModal}>
          <div className="max-w-md w-full rounded-2xl border border-line bg-surface p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-xl font-bold">{p.phoneChange.title}</h2>
            <div className="grid gap-1 text-sm">
              <span>{p.phoneChange.newPhone}</span>
              <PhoneInput name="_phone_ui" onChange={(e164) => setEditPhone(e164)} />
            </div>
            {error && <p className="text-sm text-danger">{error}</p>}
            <div className="flex gap-3">
              <button onClick={handleSavePhone} disabled={saving} className={btnPrimary}>{saving ? "جاري الحفظ…" : p.phoneChange.save}</button>
              <button onClick={closeModal} className={btnSecondary}>{p.phoneChange.cancel}</button>
            </div>
          </div>
        </div>
      )}

      {modal === "pin" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={closeModal}>
          <div className="max-w-md w-full rounded-2xl border border-line bg-surface p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-xl font-bold">{p.pin.title}</h2>
            <div className="space-y-3">
              <label className="grid gap-1 text-sm">{p.pin.currentPin}<input type="password" inputMode="numeric" value={editPin.current} onChange={(e) => setEditPin((x) => ({ ...x, current: e.target.value }))} maxLength={6} className={inputCls} dir="ltr" /></label>
              <label className="grid gap-1 text-sm">{p.pin.newPin}<input type="password" inputMode="numeric" value={editPin.new} onChange={(e) => setEditPin((x) => ({ ...x, new: e.target.value }))} maxLength={6} className={inputCls} dir="ltr" /></label>
              <label className="grid gap-1 text-sm">{p.pin.confirmPin}<input type="password" inputMode="numeric" value={editPin.confirm} onChange={(e) => setEditPin((x) => ({ ...x, confirm: e.target.value }))} maxLength={6} className={inputCls} dir="ltr" /></label>
            </div>
            {error && <p className="text-sm text-danger">{error}</p>}
            <div className="flex gap-3">
              <button onClick={handleSavePin} disabled={saving} className={btnPrimary}>{saving ? "جاري الحفظ…" : p.pin.save}</button>
              <button onClick={closeModal} className={btnSecondary}>{p.pin.cancel}</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
