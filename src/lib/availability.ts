import { and, eq, gt, lt, gte, sql } from "drizzle-orm";
import { db } from "@/db";
import { availabilityOverrides, bookingSlots, bookings, closures, facilities } from "@/db/schema";

// Returns whether a given [start, end) window is free for the facility.
// Conservative: treats submitted + under_review + approved as blocking.
export async function isSlotFree(
  facilityId: string,
  start: Date,
  end: Date,
  excludeBookingId?: string
): Promise<boolean> {
  const overlap = await db
    .select({ id: bookingSlots.id })
    .from(bookingSlots)
    .innerJoin(bookings, eq(bookings.id, bookingSlots.bookingId))
    .where(
      and(
        eq(bookings.facilityId, facilityId),
        sql`${bookings.status} IN ('submitted', 'under_review', 'approved')`,
        lt(bookingSlots.startAt, end),
        gt(bookingSlots.endAt, start),
        ...(excludeBookingId ? [sql`${bookingSlots.bookingId} != ${excludeBookingId}`] : [])
      )
    )
    .limit(1)
    .then((r) => r[0]);

  if (overlap) return false;

  const closure = await db
    .select({ id: closures.id })
    .from(closures)
    .where(
      and(
        eq(closures.facilityId, facilityId),
        lt(closures.fromDate, end),
        gte(closures.toDate, start)
      )
    )
    .limit(1)
    .then((r) => r[0]);

  if (closure) return false;

  const blockedOverride = await db
    .select({ id: availabilityOverrides.id })
    .from(availabilityOverrides)
    .where(
      and(
        eq(availabilityOverrides.facilityId, facilityId),
        lt(availabilityOverrides.startAt, end),
        gt(availabilityOverrides.endAt, start)
      )
    )
    .limit(1)
    .then((r) => r[0]);

  return !blockedOverride;
}

export type DaySlots = {
  date: string; // yyyy-mm-dd
  slots: { start: string; end: string; free: boolean }[];
};

// Generate 1-hour slots between a facility's open/close for one day.
function daySlots(facility: typeof facilities.$inferSelect, day: Date): DaySlots | null {
  const dow = day.getDay();
  const hours = (facility.openingHours as { dow: number; open: string; close: string }[] | null)?.find(
    (h) => h.dow === dow
  );
  if (!hours) return null;

  const [openH, openM] = hours.open.split(":").map(Number);
  const [closeH, closeM] = hours.close.split(":").map(Number);
  const slots: DaySlots["slots"] = [];
  let start = openH * 60 + openM;
  const close = closeH * 60 + closeM;
  while (start + 60 <= close) {
    const sH = String(Math.floor(start / 60)).padStart(2, "0");
    const sM = String(start % 60).padStart(2, "0");
    const e = start + 60;
    const eH = String(Math.floor(e / 60)).padStart(2, "0");
    const eM = String(e % 60).padStart(2, "0");
    slots.push({ start: `${sH}:${sM}`, end: `${eH}:${eM}`, free: true });
    start = e;
  }
  return { date: day.toISOString().slice(0, 10), slots };
}

// Returns free/occupied slots across the requested date range.
export async function getAvailability(
  facilityId: string,
  from: Date,
  to: Date
): Promise<DaySlots[]> {
  const facility = await db
    .select()
    .from(facilities)
    .where(eq(facilities.id, facilityId))
    .limit(1)
    .then((r) => r[0]);
  if (!facility) return [];

  const existing = await db
    .select({ startAt: bookingSlots.startAt, endAt: bookingSlots.endAt })
    .from(bookingSlots)
    .innerJoin(bookings, eq(bookings.id, bookingSlots.bookingId))
    .where(
      and(
        eq(bookings.facilityId, facilityId),
        sql`${bookings.status} IN ('submitted', 'under_review', 'approved')`,
        lt(bookingSlots.startAt, to),
        gte(bookingSlots.endAt, from)
      )
    );

  const activeClosures = await db
    .select({ fromDate: closures.fromDate, toDate: closures.toDate })
    .from(closures)
    .where(
      and(
        eq(closures.facilityId, facilityId),
        lt(closures.fromDate, to),
        gte(closures.toDate, from)
      )
    );

  const activeOverrides = await db
    .select({ startAt: availabilityOverrides.startAt, endAt: availabilityOverrides.endAt })
    .from(availabilityOverrides)
    .where(
      and(
        eq(availabilityOverrides.facilityId, facilityId),
        lt(availabilityOverrides.startAt, to),
        gt(availabilityOverrides.endAt, from)
      )
    );

  const results: DaySlots[] = [];
  const day = new Date(from);
  const last = new Date(to);
  while (day < last) {
    const slots = daySlots(facility, day);
    if (slots) {
      for (const s of slots.slots) {
        const sStart = new Date(day);
        sStart.setHours(Number(s.start.split(":")[0]), Number(s.start.split(":")[1]), 0, 0);
        const sEnd = new Date(sStart);
        sEnd.setHours(Number(s.end.split(":")[0]), Number(s.end.split(":")[1]), 0, 0);
        const blockedByBooking = existing.some(
          (b) => b.startAt < sEnd && b.endAt > sStart
        );
        const blockedByClosure = activeClosures.some(
          (c) => c.fromDate < sEnd && c.toDate > sStart
        );
        const blockedByOverride = activeOverrides.some(
          (o) => o.startAt < sEnd && o.endAt > sStart
        );
        s.free = !blockedByBooking && !blockedByClosure && !blockedByOverride;
      }
      results.push(slots);
    }
    day.setDate(day.getDate() + 1);
  }
  return results;
}
