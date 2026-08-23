import { and, desc, eq, gt, lt } from "drizzle-orm";
import { db } from "@/db";
import { availabilityOverrides } from "@/db/schema";

// Admin-driven availability controls. An override stores a half-open
// [startAt, endAt) window in which the facility is unavailable (maintenance,
// private hire, offline bookings). "Opening" a window removes/contracts any
// overlapping unavailable markers — it never unblocks a real booking.

export class OverrideError extends Error {}

export function listOverrides(facilityId: string) {
  return db
    .select()
    .from(availabilityOverrides)
    .where(eq(availabilityOverrides.facilityId, facilityId))
    .orderBy(desc(availabilityOverrides.startAt))
    .limit(200)
    .all();
}

export function getOverride(id: string) {
  return db
    .select()
    .from(availabilityOverrides)
    .where(eq(availabilityOverrides.id, id))
    .limit(1)
    .then((r) => r[0]);
}

export function deleteOverride(id: string): void {
  db.delete(availabilityOverrides).where(eq(availabilityOverrides.id, id)).run();
}

function insertOverride(
  facilityId: string,
  start: Date,
  end: Date,
  reason: string | null,
  actorId: string | null
) {
  db.insert(availabilityOverrides)
    .values({
      id: crypto.randomUUID(),
      facilityId,
      startAt: start,
      endAt: end,
      reason,
      createdById: actorId,
    })
    .run();
}

/** Mark [start, end) as unavailable for the facility. */
export function markUnavailable(
  facilityId: string,
  start: Date,
  end: Date,
  reason: string | null,
  actorId: string | null
): void {
  insertOverride(facilityId, start, end, reason, actorId);
}

/**
 * Re-open [start, end) by removing the covered portion of every overlapping
 * unavailable marker. Overlapping markers are split around the opened window
 * so the untouched parts stay unavailable.
 */
export function markAvailable(
  facilityId: string,
  start: Date,
  end: Date
): void {
  const overlapping = db
    .select()
    .from(availabilityOverrides)
    .where(
      and(
        eq(availabilityOverrides.facilityId, facilityId),
        lt(availabilityOverrides.startAt, end),
        gt(availabilityOverrides.endAt, start)
      )
    );

  db.transaction((tx) => {
    const rows = overlapping.all();
    for (const o of rows) {
      tx.delete(availabilityOverrides).where(eq(availabilityOverrides.id, o.id)).run();
      if (o.startAt < start) {
        tx.insert(availabilityOverrides)
          .values({
            id: crypto.randomUUID(),
            facilityId,
            startAt: o.startAt,
            endAt: start,
            reason: o.reason,
            createdById: o.createdById,
          })
          .run();
      }
      if (o.endAt > end) {
        tx.insert(availabilityOverrides)
          .values({
            id: crypto.randomUUID(),
            facilityId,
            startAt: end,
            endAt: o.endAt,
            reason: o.reason,
            createdById: o.createdById,
          })
          .run();
      }
    }
  });
}
