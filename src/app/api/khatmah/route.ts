import { currentUser } from "@/lib/session";
import { db } from "@/db";
import { khatmahView } from "@/lib/khatmah";
import { rollover } from "@/lib/rollover";
import { aladhan } from "@/lib/prayer";
import { groupMembers, groups } from "@/db/schema";
import { and, eq, isNull } from "drizzle-orm";

export async function GET() {
  const me = await currentUser();
  if (!me) return Response.json({ error: "unauthorized" }, { status: 401 });

  let view = await khatmahView(db, me.id);

  // Lazy rollover if cron is late
  if (view.state === "not_started") {
    const [membership] = await db
      .select({ groupId: groups.id })
      .from(groupMembers)
      .innerJoin(groups, eq(groups.id, groupMembers.groupId))
      .where(and(eq(groupMembers.userId, me.id), isNull(groupMembers.leftAt)));
    if (membership) {
      await rollover(db, aladhan, new Date(), { groupId: membership.groupId });
      view = await khatmahView(db, me.id);
    }
  }

  return Response.json(view);
}
