import Link from "next/link";
import { Logo } from "@/components/Logo";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 px-6 text-center">
      <Logo size={48} />
      <div className="space-y-2">
        <p className="text-6xl font-bold text-primary">٤٠٤</p>
        <h1 className="text-2xl font-bold">الصفحة غير موجودة</h1>
        <p className="text-muted">ربما تم نقل هذه الصفحة أو حذفها.</p>
      </div>
      <Link href="/home" className="min-h-11 rounded-xl bg-primary px-6 py-2.5 font-semibold text-on-primary">
        العودة للرئيسية
      </Link>
    </main>
  );
}
