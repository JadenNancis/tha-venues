import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { notifications, users } from "@/db/schema";
import { sendEmail } from "@/lib/email";

export type NotificationType = "booking_created" | "status_changed";

type NotifyInput = {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  bookingId?: string;
  email?: { to: string; subject: string; text: string };
};

/**
 * Write an in-app notification for one user and (optionally) dispatch an email.
 * The DB row is the source of truth; email is best-effort on top.
 */
export async function notifyUser(input: NotifyInput): Promise<void> {
  await db
    .insert(notifications)
    .values({
      id: crypto.randomUUID(),
      userId: input.userId,
      type: input.type,
      title: input.title,
      body: input.body,
      bookingId: input.bookingId,
    })
    .run();
  if (input.email) {
    await sendEmail(input.email);
  }
}

/** Notify every admin/staff account — used for "new booking in the queue". */
export async function notifyStaff(input: Omit<NotifyInput, "userId">): Promise<void> {
  const staff = await db
    .select({ id: users.id })
    .from(users)
    .where(sql`${users.role} IN ('admin', 'staff')`);
  for (const s of staff) {
    await notifyUser({ userId: s.id, ...input });
  }
}

export async function listNotifications(userId: string, limit = 50) {
  return db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, userId))
    .orderBy(desc(notifications.createdAt))
    .limit(limit);
}

export async function unreadCount(userId: string): Promise<number> {
  const rows = await db
    .select({ count: sql<number>`count(*)` })
    .from(notifications)
    .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
  return Number(rows[0]?.count ?? 0);
}

export async function markRead(userId: string, ids?: string[]): Promise<void> {
  if (ids && ids.length > 0) {
    await db
      .update(notifications)
      .set({ readAt: new Date() })
      .where(and(eq(notifications.userId, userId), sql`${notifications.id} IN (${sql.join(ids.map((i) => sql`${i}`), sql`, `)})`))
      .run();
  } else {
    await db
      .update(notifications)
      .set({ readAt: new Date() })
      .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)))
      .run();
  }
}
