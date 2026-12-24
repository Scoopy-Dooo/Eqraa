"use client";
import { useEffect } from "react";
import { Logo } from "@/components/Logo";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
      <Logo size={48} />
      <div className="space-y-2">
        <p className="text-5xl">⚠️</p>
        <h1 className="text-2xl font-bold">حدث خطأ غير متوقع</h1>
        <p className="text-muted">نعتذر عن هذا الخلل. يمكنك المحاولة مرة أخرى.</p>
        {error.digest && <p className="text-xs text-muted" dir="ltr">ref: {error.digest}</p>}
      </div>
      <div className="flex gap-3">
        <button onClick={reset} className="min-h-11 rounded-xl bg-primary px-6 font-semibold text-on-primary">
          حاول مجدداً
        </button>
        <a href="/home" className="min-h-11 rounded-xl border border-line px-6 py-2.5 font-semibold">
          الرئيسية
        </a>
      </div>
    </main>
  );
}
