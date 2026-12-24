/**
 * GET /api/profile — Get user profile data
 * PATCH /api/profile — Update user profile (name, gender, avatar)
 */
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import { users, groupMembers, groups } from "@/db/schema";
import { eq, isNull, and, isNotNull, sql } from "drizzle-orm";
import { currentUser } from "@/lib/session";
import { assertValidAvatarKey } from "@/lib/avataaars";
import { getStreak } from "@/lib/streak";
import { todayFor } from "@/lib/reading";
import * as s from "@/db/schema";
import { periodRange, startInstant } from "@/domain/periods";
import { khartoumDate } from "@/lib/prayer";

const UpdateProfileSchema = z.object({
  firstName: z.string().trim().min(1).max(30).optional(),
  lastName: z.string().trim().min(1).max(30).optional(),
  gender: z.enum(["male", "female"]).optional(),
  avatar: z.string().min(1).max(2000).optional(), // JSON string of AvatarConfig
});

/**
 * Personal stats for the profile screen computed in ONE round-trip per table
 * (parts counts over three period ranges) instead of running the full
 * leaderboard pipeline three times. Scope is "all" (same rows the profile
 * screen showed before) but only the current user's numbers are needed.
 */
async function myStats(db: typeof import("@/db").db, userId: string) {
  const now = new Date();
  const weekly  = periodRange("weekly",  khartoumDate(now))!;
  const monthly = periodRange("monthly", khartoumDate(now))!;
  // startInstant returns a Date — convert to ISO string for Drizzle sql template
  const wFrom = startInstant(weekly.from).toISOString();
  const wTo   = startInstant(weekly.to).toISOString();
  const mFrom = startInstant(monthly.from).toISOString();
  const mTo   = startInstant(monthly.to).toISOString();
  const parts = await db.select({
    weekly:  sql<number>`(count(*) filter (where ${s.readingSessions.finishedAt} >= ${wFrom}::timestamptz  and ${s.readingSessions.finishedAt} < ${wTo}::timestamptz))::int`,
    monthly: sql<number>`(count(*) filter (where ${s.readingSessions.finishedAt} >= ${mFrom}::timestamptz and ${s.readingSessions.finishedAt} < ${mTo}::timestamptz))::int`,
    allTime: sql<number>`count(*)::int`,
  }).from(s.readingSessions)
    .where(and(eq(s.readingSessions.userId, userId), isNotNull(s.readingSessions.finishedAt), isNull(s.readingSessions.undoneAt)));
  // commitment over ALL closed assigned days
  const days = await db.select({
    assigned: sql<number>`count(*)::int`,
    done: sql<number>`(count(*) filter (where ${s.partAssignments.status} = 'completed'))::int`,
  }).from(s.partAssignments)
    .innerJoin(s.khatmahDays, eq(s.khatmahDays.id, s.partAssignments.khatmahDayId))
    .where(and(eq(s.partAssignments.primaryUserId, userId), eq(s.khatmahDays.status, "closed")));
  const p = parts[0] ?? { weekly: 0, monthly: 0, allTime: 0 };
  const d = days[0]  ?? { assigned: 0, done: 0 };
  return {
    weeklyParts: p.weekly, monthlyParts: p.monthly, allTimeParts: p.allTime,
    commitment: d.assigned ? Math.round((d.done / d.assigned) * 100) : 0,
  };
}

export async function GET() {
  const actor = await currentUser();
  if (!actor) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  try {
  // Get full user data
  const [user] = await db.select().from(users).where(eq(users.id, actor.id));
  if (!user) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }

  // Get current group and slot
  const [membership] = await db
    .select({
      groupName: groups.name,
      slot: groupMembers.slot,
    })
    .from(groupMembers)
    .innerJoin(groups, eq(groups.id, groupMembers.groupId))
    .where(and(eq(groupMembers.userId, actor.id), isNull(groupMembers.leftAt)));

  // Get today's assignment
  let currentPart: number | null = null;
  if (membership) {
    const today = await todayFor(db, actor.id);
    currentPart = today.state === "open" && today.mine ? today.mine.part : null;
  }

  // Get streak
  const streak = await getStreak(db, actor.id);

  // Personal stats — single round-trip per table (was: full leaderboard x3)
  const stats = await myStats(db, actor.id);

  return NextResponse.json({
    user: {
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      phoneE164: user.phoneE164,
      gender: user.gender,
      avatarKey: user.avatarKey,
    },
    membership: membership
      ? {
          groupName: membership.groupName,
          slot: membership.slot,
          currentPart,
        }
      : null,
    streak: {
      current: streak.current,
      protections: streak.protections,
    },
    stats: {
      weeklyParts: stats.weeklyParts,
      monthlyParts: stats.monthlyParts,
      allTimeParts: stats.allTimeParts,
      commitment: stats.commitment,
    },
  });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[api/profile GET]", msg);
    return NextResponse.json({ error: "server_error", detail: msg }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const actor = await currentUser();
  if (!actor) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = UpdateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  }

  const data = parsed.data;
  const updates: Partial<typeof users.$inferInsert> = {};

  if (data.firstName !== undefined) updates.firstName = data.firstName;
  if (data.lastName !== undefined) updates.lastName = data.lastName;
  if (data.gender !== undefined) updates.gender = data.gender;
  if (data.avatar !== undefined) {
    // Strict validation — reject malformed JSON / unknown enum values at the door
    try {
      assertValidAvatarKey(data.avatar);
      updates.avatarKey = data.avatar;
    } catch {
      return NextResponse.json({ error: "invalid_avatar" }, { status: 400 });
    }
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ ok: true });
  }

  await db.update(users).set(updates).where(eq(users.id, actor.id));

  return NextResponse.json({ ok: true });
}
