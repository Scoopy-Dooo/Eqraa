import { currentUser } from "@/lib/session";
import { db } from "@/db";
import { todayFor, missedFor } from "@/lib/reading";
import { getStreak } from "@/lib/streak";

/** Snapshot endpoint for the home screen — used by the offline cache (HomeDataProvider).
 *  Returns everything the home page needs in one round-trip so it can be stored in IndexedDB
 *  and shown when the device is fully offline (BR-11 extension). */
export async function GET() {
  const me = await currentUser();
  if (!me) return Response.json({ error: "unauthorized" }, { status: 401 });

  const [today, missed, streak] = await Promise.all([
    todayFor(db, me.id),
    missedFor(db, me.id),
    getStreak(db, me.id),
  ]);

  return Response.json({
    savedAt: new Date().toISOString(),
    user: { firstName: me.firstName, avatarKey: me.avatarKey },
    today,
    streak,
    missed,
  });
}
