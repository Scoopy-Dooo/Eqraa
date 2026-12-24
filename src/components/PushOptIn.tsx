"use client";
import { useEffect, useState } from "react";
import { subscribeToPush, unsubscribeFromPush, getExistingSubscription } from "@/lib/push-client";
import { Btn } from "@/components/Btn";

type State = "loading" | "unsupported" | "subscribed" | "unsubscribed" | "denied" | "no_key";

const STATUS_LABEL: Record<State, string> = {
  loading:      "",
  unsupported:  "المتصفح لا يدعم الإشعارات. على الآيفون: أضف التطبيق للشاشة الرئيسية أولًا.",
  subscribed:   "الإشعارات مفعّلة على هذا الجهاز ✅",
  unsubscribed: "",
  denied:       "تم رفض إذن الإشعارات — افتح إعدادات المتصفح لإعادة التفعيل.",
  no_key:       "الإشعارات غير مُهيَّأة على الخادم بعد.",
};

/** vapidPublicKey is passed from the server so we avoid an extra HTTP round-trip. */
export function PushOptIn({ vapidPublicKey }: { vapidPublicKey: string | null }) {
  const [state, setState] = useState<State>("loading");
  const [busy,  setBusy]  = useState(false);

  useEffect(() => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      setState("unsupported");
      return;
    }
    if (!vapidPublicKey) {
      setState("no_key");
      return;
    }
    getExistingSubscription().then((sub) =>
      setState(sub ? "subscribed" : "unsubscribed")
    );
  }, [vapidPublicKey]);

  async function handleSubscribe() {
    if (!vapidPublicKey) return;
    setBusy(true);
    const result = await subscribeToPush(vapidPublicKey);
    if (result === "subscribed" || result === "already_subscribed") setState("subscribed");
    else if (result === "denied")      setState("denied");
    else if (result === "unsupported") setState("unsupported");
    setBusy(false);
  }

  async function handleUnsubscribe() {
    setBusy(true);
    await unsubscribeFromPush();
    setState("unsubscribed");
    setBusy(false);
  }

  if (state === "loading")     return null;
  if (state === "unsupported") return <p className="rounded-xl border border-line bg-surface px-4 py-3 text-sm text-muted">{STATUS_LABEL.unsupported}</p>;
  if (state === "no_key")      return null; // server not configured — hide silently

  return (
    <div className="grid gap-2">
      {state === "unsubscribed" && (
        <Btn
          busy={busy}
          onClick={handleSubscribe}
          className="min-h-11 rounded-xl border border-line bg-surface px-4 text-start font-semibold"
        >
          🔔 تفعيل إشعارات الهاتف
        </Btn>
      )}

      {state === "subscribed" && (
        <div className="flex items-center justify-between gap-4 rounded-xl border border-primary/30 bg-primary/5 px-4 py-3">
          <p className="text-sm font-semibold text-primary">{STATUS_LABEL.subscribed}</p>
          <Btn
            busy={busy}
            onClick={handleUnsubscribe}
            className="shrink-0 text-sm text-muted underline"
          >
            إيقاف
          </Btn>
        </div>
      )}

      {state === "denied" && (
        <p className="rounded-xl border border-dawn bg-surface px-4 py-3 text-sm text-dawn-text">
          {STATUS_LABEL.denied}
        </p>
      )}
    </div>
  );
}
