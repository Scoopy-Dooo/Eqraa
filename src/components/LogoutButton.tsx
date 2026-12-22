"use client";
import { useState } from "react";
import { ui } from "@/i18n/ui";
import { Btn } from "@/components/Btn";

export function LogoutButton() {
  const [busy, setBusy] = useState(false);
  return (
    <Btn
      busy={busy}
      className="min-h-11 rounded-xl border border-line px-4 text-sm"
      onClick={async () => {
        setBusy(true);
        await fetch("/api/auth/logout", { method: "POST" });
        location.href = "/";
      }}
    >
      {ui.ar.logout}
    </Btn>
  );
}
