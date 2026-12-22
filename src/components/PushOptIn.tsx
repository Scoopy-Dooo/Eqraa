"use client";
import { useEffect, useState } from "react";
import { subscribeToPush } from "@/lib/push-client";
import { Btn } from "@/components/Btn";

const MSG: Record<string, string> = {
  subscribed: "تم تفعيل الإشعارات",
  unsupported: "المتصفح لا يدعم الإشعارات هنا. على الآيفون: أضف التطبيق للشاشة الرئيسية أولًا",
  denied: "تم رفض إذن الإشعارات من إعدادات المتصفح",
  "no-key": "الإشعارات غير مُهيَّأة على الخادم بعد",
};

export function PushOptIn() {
  const [ready, setReady] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setReady(true), 4000);
    return () => clearTimeout(id);
  }, []);

  if (!ready) return null;

  return (
    <div className="grid gap-2">
      <Btn
        busy={busy}
        onClick={async () => {
          setBusy(true);
          const result = await subscribeToPush();
          setMsg(MSG[result] ?? result);
          setBusy(false);
        }}
        className="min-h-11 rounded-xl border border-line px-4 text-start font-semibold"
      >
        🔔 تفعيل إشعارات الهاتف
      </Btn>
      {msg && <p className="text-sm text-muted">{msg}</p>}
    </div>
  );
}
