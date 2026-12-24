import { db } from "@/db";
import { dailyOverview, stats, isMissing } from "@/lib/admin";
import { khTime } from "@/lib/format";
import { ad } from "@/i18n/admin";

const card = "rounded-2xl border border-line bg-surface p-4";

export default async function Dashboard() {
  const [st, ov] = await Promise.all([stats(db), dailyOverview(db)]);
  const parts = ov.flatMap((g) => g.parts.map((p) => ({ ...p, group: g.name, endsAt: g.endsAt })));
  const missing = parts.filter((p) => isMissing(p.status));
  const done = ov.reduce((a, g) => a + g.done, 0);
  const total = parts.length;
  const risk = missing.filter((p) => p.streak > 0);
  const urgent = missing.filter((p) => p.endsAt.getTime() - Date.now() < 3 * 36e5);

  const pct = total ? Math.round((done / total) * 100) : 0;
  const pctColor = pct >= 80 ? "text-primary" : pct >= 50 ? "text-dawn-text" : "text-danger";

  const boxes = [
    { n: st.groups,     label: "مجموعات نشطة",   color: "border-primary/30 bg-primary/5",                                              text: "text-primary"    },
    { n: st.members,    label: "أعضاء",            color: "border-primary/20 bg-primary/5",                                              text: "text-primary"    },
    { n: st.unassigned, label: "بلا مجموعة",       color: st.unassigned > 0 ? "border-dawn/40 bg-dawn/5" : "border-line bg-surface",    text: st.unassigned > 0 ? "text-dawn-text" : "" },
    { n: total ? `${pct}%` : ad.none, label: "اكتمال اليوم", color: "border-line bg-surface", text: pctColor },
  ];

  return (
    <main className="grid gap-4 lg:grid-cols-2 lg:items-start">
      {/* Stats */}
      <div className="lg:col-span-2">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {boxes.map(({ n, label, color, text }) => (
            <div key={label} className={`${card} ${color}`}>
              <p className={`text-3xl font-bold ${text}`}>{n}</p>
              <p className="text-sm text-muted mt-1">{label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Urgent alert */}
      {urgent.length > 0 && (
        <section className={`${card} border-danger lg:col-span-2`}>
          <div className="flex items-center gap-3">
            <span className="relative flex size-3 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-danger opacity-75" />
              <span className="relative inline-flex size-3 rounded-full bg-danger" />
            </span>
            <h2 className="font-bold text-danger">
              تنبيه: أجزاء لم تُقرأ ويقترب الفجر ({urgent.length})
            </h2>
          </div>
          <div className="mt-2 grid gap-1">
            {urgent.slice(0, 5).map((p) => (
              <a key={p.id} href="/admin/daily" className="flex justify-between border-t border-line py-2 first:border-0 text-sm">
                <span>{p.group} · الجزء {p.part} · {p.name ?? "بلا قارئ"}</span>
                <span className="text-muted">{p.streak > 0 ? `🔥${p.streak}` : ""}</span>
              </a>
            ))}
          </div>
        </section>
      )}

      {/* Open khatmahs */}
      <section className={card}>
        <h2 className="mb-3 font-bold">الختمات المفتوحة</h2>
        {ov.length === 0 && <p className="text-muted">{ad.empty}</p>}
        {ov.map((g) => {
          const gpct = g.parts.length ? Math.round((g.done / g.parts.length) * 100) : 0;
          return (
            <a key={g.groupId} href="/admin/daily" className="block border-t border-line py-3 first:border-0">
              <div className="flex justify-between text-sm mb-1">
                <span className="font-semibold">{g.name} · يوم {g.day}</span>
                <span className="text-muted">{g.done}/{g.parts.length} · حتى {khTime(g.endsAt)}</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-line">
                <div className="h-full bg-primary transition-all" style={{ width: `${gpct}%` }} />
              </div>
            </a>
          );
        })}
      </section>

      {/* Missing parts */}
      <section className={card}>
        <h2 className="mb-3 font-bold">
          أجزاء لم تُقرأ ({missing.length}) · Streak في خطر ({risk.length})
        </h2>
        {missing.slice(0, 20).map((p) => (
          <a key={p.id} href="/admin/daily" className="flex justify-between border-t border-line py-2 first:border-0 text-sm">
            <span>{p.group} · الجزء {p.part} · {p.name ?? "بلا قارئ"}</span>
            <span className="text-muted">{p.streak > 0 ? `🔥${p.streak}` : ""} {p.backupName ? `(بديل: ${p.backupName})` : ""}</span>
          </a>
        ))}
      </section>
    </main>
  );
}
