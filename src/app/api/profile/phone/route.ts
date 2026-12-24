/**
 * PATCH /api/profile/phone — Change user phone number
 */
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { users, sessions, auditLogs } from "@/db/schema";
import { eq, and, isNull } from "drizzle-orm";
import { currentUser } from "@/lib/session";
import { rateLimit } from "@/lib/rate-limit";

const ChangePhoneSchema = z.object({
  newPhone: z.string().min(8).max(15),
});

export async function PATCH(req: Request) {
  const actor = await currentUser();
  if (!actor) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const allowed = rateLimit(`change-phone:${actor.id}`, 10, 3600_000);
  if (!allowed) return NextResponse.json({ error: "rate_limited" }, { status: 429 });

  const body = await req.json();
  const parsed = ChangePhoneSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "invalid_input" }, { status: 400 });

  const phone = parsed.data.newPhone.trim();

  // Check if phone is already taken
  const existing = await db.query.users.findFirst({ where: eq(users.phoneE164, phone) });
  if (existing) return NextResponse.json({ error: "phone_taken" }, { status: 409 });

  const currentUserData = await db.query.users.findFirst({ where: eq(users.id, actor.id), columns: { phoneE164: true } });

  await db.update(users).set({ phoneE164: phone }).where(eq(users.id, actor.id));

  await db.insert(auditLogs).values({
    actorId: actor.id, action: "user.phone_changed", targetType: "user", targetId: actor.id,
    before: currentUserData ? { phone: currentUserData.phoneE164 } : null,
    after: { phone },
  });

  await db.update(sessions).set({ revokedAt: new Date() })
    .where(and(eq(sessions.userId, actor.id), isNull(sessions.revokedAt)));

  return NextResponse.json({ ok: true });
}
