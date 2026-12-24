"use client";
import { useState } from "react";
import { ui } from "@/i18n/ui";
import { Btn } from "@/components/Btn";

export function LogoutButton() {
  const [confirm, setConfirm] = useState(false);
  const [busy,    setBusy]    = useState(false);

  if (!confirm) {
    return (
      <Btn
        className="min-h-11 w-full rounded-xl border border-line px-4 text-sm font-semibold text-danger"
        onClick={() => setConfirm(true)}
      >
        {ui.ar.logout}
      </Btn>
    );
  }

  return (
    <div className="flex gap-3 rounded-xl border border-danger/40 bg-danger/5 p-3 items-center">
      <p className="flex-1 text-sm font-semibold text-danger">تأكيد تسجيل الخروج؟</p>
      <Btn
        busy={busy}
        className="min-h-10 rounded-xl bg-danger px-4 text-sm font-semibold text-on-primary"
        onClick={async () => {
          setBusy(true);
          await fetch("/api/auth/logout", { method: "POST" });
          location.href = "/";
        }}
      >
        خروج
      </Btn>
      <Btn
        className="min-h-10 rounded-xl border border-line px-4 text-sm font-semibold"
        onClick={() => setConfirm(false)}
      >
        إلغاء
      </Btn>
    </div>
  );
}
