"use client";
import { useState } from "react";
import { messages } from "@/i18n/messages";
import { ui } from "@/i18n/ui";
import { Avatar } from "./Avatar";
import { stringifyAvatarConfig, AVATAR_PRESETS } from "@/lib/avataaars";
import { Logo } from "./Logo";
import { Btn } from "@/components/Btn";
import { PhoneInput } from "@/components/PhoneInput";

const t = messages.ar, u = ui.ar;
const field = "min-h-12 w-full rounded-xl border border-line bg-surface px-4 text-lg";

/** How many avatar thumbnails to show before the "show more" button. */
const INITIAL_AVATAR_COUNT = 6;

export function AuthForm({ mode }: { mode: "register" | "login" }) {
  const reg = mode === "register";
  const [gender, setGender]           = useState<"male" | "female">("male");
  const [avatarIndex, setAvatarIndex] = useState(0);
  const [showAllAvatars, setShowAllAvatars] = useState(false);
  const [phone, setPhone] = useState(""); // tracks E.164 from PhoneInput
  const [err, setErr]   = useState("");
  const [busy, setBusy] = useState(false);

  const presets    = AVATAR_PRESETS[gender];
  const visibleCount = showAllAvatars ? presets.length : INITIAL_AVATAR_COUNT;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr("");

    // Client-side phone validation before hitting the server
    if (phone.replace(/\D/g, "").length < 8) {
      setErr("أدخل رقم الهاتف كاملاً (8 أرقام على الأقل)");
      return;
    }

    setBusy(true);
    const f = new FormData(e.currentTarget);
    const avatarConfig = AVATAR_PRESETS[gender][avatarIndex];
    const avatarKey    = stringifyAvatarConfig({ ...avatarConfig, avatarStyle: "Circle" });
    const body = reg
      ? {
          firstName: f.get("firstName"),
          lastName:  f.get("lastName") || undefined,
          phone,
          pin:       f.get("pin"),
          gender,
          avatarKey,
        }
      : { phone, pin: f.get("pin") };
    try {
      const r = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (r.ok) { location.href = "/home"; return; }
      const j = await r.json().catch(() => ({}));
      setErr(
        j.error === "rateLimited"
          ? u.rate
          : (t.err as Record<string, string>)[j.error] ?? u.generic,
      );
    } catch {
      setErr(u.offline);
    }
    setBusy(false);
  }

  return (
    <main id="main" className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-6 py-10">
      <Logo size={48} href="/" />
      <form onSubmit={submit} className="flex flex-col gap-4">

        {reg && (
          <>
            <label className="grid gap-1">
              {u.firstName}
              <input name="firstName" required maxLength={30} autoComplete="given-name" className={field} />
            </label>
            <label className="grid gap-1">
              {u.lastName}
              <input name="lastName" maxLength={30} autoComplete="family-name" className={field} />
            </label>
          </>
        )}

        {/* Phone */}
        <div className="grid gap-1">
          <span className="text-sm">{u.phone}</span>
          <PhoneInput
            name="phone"
            required
            autoComplete="tel"
            onChange={setPhone}
            showValidation
          />
        </div>

        {/* PIN */}
        <label className="grid gap-1">
          {u.pin}
          <input
            name="pin"
            required
            type="password"
            dir="ltr"
            inputMode="numeric"
            pattern="\d{6}"
            maxLength={6}
            autoComplete={reg ? "new-password" : "current-password"}
            className={field}
          />
        </label>

        {reg && (
          <>
            {/* Gender */}
            <fieldset className="flex gap-3">
              <legend className="mb-1">{u.gender}</legend>
              {(["male", "female"] as const).map((g) => (
                <label
                  key={g}
                  className={`flex min-h-12 flex-1 cursor-pointer items-center justify-center rounded-xl border px-4 transition-colors
                    ${gender === g
                      ? "border-primary bg-primary/5 font-bold text-primary"
                      : "border-line hover:border-primary/50"}`}
                >
                  <input
                    type="radio"
                    name="gender"
                    className="sr-only"
                    checked={gender === g}
                    onChange={() => { setGender(g); setAvatarIndex(0); setShowAllAvatars(false); }}
                  />
                  {u[g]}
                </label>
              ))}
            </fieldset>

            {/* Avatar picker — lazy: show 6 first, expand on demand */}
            <fieldset>
              <legend className="mb-2">{u.avatar}</legend>
              <div className="flex flex-wrap gap-3">
                {presets.slice(0, visibleCount).map((config, idx) => {
                  const key = stringifyAvatarConfig({ ...config, avatarStyle: "Circle" });
                  return (
                    <label
                      key={idx}
                      className={`cursor-pointer rounded-full p-1 transition-all
                        ${avatarIndex === idx
                          ? "ring-2 ring-primary ring-offset-2 scale-110"
                          : "hover:ring-2 hover:ring-primary/30 hover:scale-105"}`}
                    >
                      <input
                        type="radio"
                        name="avatar"
                        className="sr-only"
                        checked={avatarIndex === idx}
                        onChange={() => setAvatarIndex(idx)}
                      />
                      <Avatar k={key} size={52} />
                    </label>
                  );
                })}
              </div>

              {/* Show more / less */}
              {presets.length > INITIAL_AVATAR_COUNT && (
                <button
                  type="button"
                  onClick={() => setShowAllAvatars((v) => !v)}
                  className="mt-3 text-sm text-primary underline"
                >
                  {showAllAvatars
                    ? "عرض أقل"
                    : `عرض المزيد (${presets.length - INITIAL_AVATAR_COUNT} أخرى)`}
                </button>
              )}
            </fieldset>
          </>
        )}

        {err && <p role="alert" className="text-danger">{err}</p>}

        <Btn
          busy={busy}
          className="min-h-12 rounded-xl bg-primary px-6 font-semibold text-on-primary disabled:opacity-60"
        >
          {reg ? u.register : u.login}
        </Btn>
      </form>

      <a href={reg ? "/login" : "/register"} className="text-center text-muted underline">
        {reg ? u.toLogin : u.toRegister}
      </a>
    </main>
  );
}
