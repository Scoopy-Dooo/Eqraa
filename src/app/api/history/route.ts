import { currentUser } from "@/lib/session";
import { db } from "@/db";
import { historyView } from "@/lib/history";
import { missedFor } from "@/lib/reading";

export async function GET(req: Request) {
  const me = await currentUser();
  if (!me) return Response.json({ error: "unauthorized" }, { status: 401 });

  const q    = new URL(req.url).searchParams;
  const page = Math.max(1, parseInt(q.get("page") ?? "1", 10));

  const [{ days, total }, missed] = await Promise.all([
    historyView(db, me.id, page, 30),
    missedFor(db, me.id, 10),
  ]);

  return Response.json({ days, total, missed, page });
}
