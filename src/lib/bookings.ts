import { and, asc, desc, eq, gte, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  bookingEvents,
  bookings,
  closures,
  facilities,
  users,
} from "@/db/schema";
import { revalidatePath } from "next/cache";

export const BOOKING_STATUSES = [
  "submitted",
  "under_review",
  "approved",
  "rejected",
  "cancelled",
  "completed",
] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

// Facility bookingStatus values for which the THA has published (or clearly
// administers) a booking route. Other statuses must be enquired about offline.
export const BOOKABLE_FACILITY_STATUSES = new Set(["confirmed", "likely"]);

// Allowed transitions per role tier.
const STAFF_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  submitted: ["under_review", "approved", "rejected", "cancelled"],
  under_review: ["approved", "rejected", "cancelled"],
  approved: ["completed", "cancelled"],
  rejected: ["submitted", "cancelled"],
  cancelled: [],
  completed: [],
};
const USER_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  submitted: ["cancelled"],
  under_review: ["cancelled"],
  approved: ["cancelled"],
  rejected: [],
  cancelled: [],
  completed: [],
};

export function canTransition(
  from: BookingStatus,
  to: BookingStatus,
  role: "admin" | "staff" | "user"
): boolean {
  return role === "user"
    ? USER_TRANSITIONS[from]?.includes(to) ?? false
    : STAFF_TRANSITIONS[from]?.includes(to) ?? false;
}

export async function nextReference(): Promise<string> {
  const rows = await db
    .select({ reference: bookings.reference })
    .from(bookings)
    .orderBy(desc(bookings.reference))
    .limit(1);
  const last = rows[0]?.reference;
  const n = last ? parseInt(last.split("-").pop() ?? "0", 10) + 1 : 1;
  return `THA-BK-${String(n).padStart(6, "0")}`;
}

export type CreateBookingInput = {
  facilityId: string;
  userId: string;
  eventType: string;
  eventTitle: string;
  expectedAttendees?: number;
  startAt: Date;
  endAt: Date;
};

export class BookingError extends Error {}

export async function createBooking(
  input: CreateBookingInput
): Promise<{ bookingId: string; reference: string }> {
  const facility = await db
    .select()
    .from(facilities)
    .where(eq(facilities.id, input.facilityId))
    .limit(1)
    .then((r) => r[0]);

  if (!facility) throw new BookingError("Facility not found");
  if (!facility.active) throw new BookingError("Facility is not available for booking");
  if (
    facility.bookingStatus != null &&
    !BOOKABLE_FACILITY_STATUSES.has(facility.bookingStatus)
  ) {
    throw new BookingError(
      "This facility is not bookable online yet. Contact the booking authority to enquire."
    );
  }

  const start = new Date(input.startAt);
  const end = new Date(input.endAt);
  if (end <= start) throw new BookingError("End time must be after start time");
  if (start < new Date()) throw new BookingError("Cannot book a slot in the past");

  const today = new Date();
  const earliest = new Date(today);
  earliest.setDate(earliest.getDate() + (facility.bookingNoticeDays ?? 3));
  if (start < earliest) {
    throw new BookingError(
      `Booking must be at least ${facility.bookingNoticeDays ?? 3} day(s) in advance`
    );
  }

  const latest = new Date(today);
  latest.setDate(latest.getDate() + (facility.maxAdvanceDays ?? 90));
  if (start > latest) {
    throw new BookingError(
      `Bookings can be made at most ${facility.maxAdvanceDays ?? 90} days in advance`
    );
  }

  // Facility closure check.
  const closure = await db
    .select()
    .from(closures)
    .where(
      and(
        eq(closures.facilityId, facility.id),
        lt(closures.fromDate, end),
        gte(closures.toDate, start)
      )
    )
    .limit(1)
    .then((r) => r[0]);
  if (closure) {
    throw new BookingError(`Facility is closed during this period: ${closure.reason}`);
  }

  // Overlap check against existing approved/under-review bookings.
  const overlap = await db
    .select({ id: bookings.id })
    .from(bookings)
    .where(
      and(
        eq(bookings.facilityId, facility.id),
        sql`${bookings.status} IN ('submitted', 'under_review', 'approved')`,
        lt(bookings.startAt, end),
        gte(bookings.endAt, start)
      )
    )
    .limit(1)
    .then((r) => r[0]);
  if (overlap) {
    throw new BookingError(
      "This slot overlaps an existing booking for the facility. Pick another time."
    );
  }

  const reference = await nextReference();

  const bookingId = crypto.randomUUID();
  db.transaction((tx) => {
    tx.insert(bookings)
      .values({
        id: bookingId,
        reference,
        facilityId: facility.id,
        userId: input.userId,
        eventType: input.eventType,
        eventTitle: input.eventTitle,
        expectedAttendees: input.expectedAttendees,
        startAt: start,
        endAt: end,
        status: "submitted",
        feeAmount: computeFee(facility, start, end),
      })
      .run();
    tx.insert(bookingEvents)
      .values({
        id: crypto.randomUUID(),
        bookingId,
        toStatus: "submitted",
        note: "Booking submitted",
        actorId: input.userId,
      })
      .run();
  });

  revalidatePath("/facilities/[slug]");
  revalidatePath("/bookings");

  return { bookingId, reference };
}

export function computeFee(
  facility: {
    hourlyRate: number | null;
    halfDayRate: number | null;
    fullDayRate: number | null;
  },
  start: Date,
  end: Date
): number | null {
  const hours = (end.getTime() - start.getTime()) / 3_600_000;
  if (hours <= 0) return null;
  if (facility.fullDayRate && hours >= 8) return facility.fullDayRate;
  if (facility.halfDayRate && hours >= 4) return facility.halfDayRate;
  if (facility.hourlyRate) return Math.round(hours * facility.hourlyRate * 100) / 100;
  return null;
}

export async function transitionBooking(
  bookingId: string,
  to: BookingStatus,
  actorId: string,
  role: "admin" | "staff" | "user",
  note?: string
): Promise<void> {
  const booking = await db
    .select()
    .from(bookings)
    .where(eq(bookings.id, bookingId))
    .limit(1)
    .then((r) => r[0]);

  if (!booking) throw new BookingError("Booking not found");

  // Users can only act on their own bookings; staff/admin on any.
  if (role === "user" && booking.userId !== actorId) {
    throw new BookingError("Not authorized to modify this booking");
  }

  const from = booking.status as BookingStatus;
  if (!canTransition(from, to, role)) {
    throw new BookingError(`Cannot change booking from ${from} to ${to}`);
  }

  db.transaction((tx) => {
    const patch: Partial<typeof booking> = { status: to };
    if (to === "approved") {
      patch.reviewedById = actorId;
      patch.reviewedAt = new Date();
    }
    if (to === "rejected") {
      patch.reviewedById = actorId;
      patch.reviewedAt = new Date();
    }
    if (to === "cancelled") {
      patch.cancelledById = actorId;
      patch.cancelledAt = new Date();
      patch.cancellationReason = note ?? null;
    }
    if (to === "completed") {
      patch.completedAt = new Date();
    }
    tx.update(bookings).set(patch).where(eq(bookings.id, bookingId)).run();
    tx.insert(bookingEvents)
      .values({
        id: crypto.randomUUID(),
        bookingId,
        fromStatus: from,
        toStatus: to,
        note: note ?? null,
        actorId,
      })
      .run();
  });

  revalidatePath("/bookings");
  revalidatePath("/admin");
}

export async function getBookingWithDetails(bookingId: string) {
  const rows = await db
    .select({
      booking: bookings,
      facility: facilities,
      user: users,
      events: bookingEvents,
    })
    .from(bookings)
    .innerJoin(facilities, eq(bookings.facilityId, facilities.id))
    .innerJoin(users, eq(bookings.userId, users.id))
    .leftJoin(bookingEvents, eq(bookingEvents.bookingId, bookings.id))
    .where(eq(bookings.id, bookingId))
    .orderBy(asc(bookingEvents.createdAt));

  const first = rows[0];
  if (!first) return null;
  return {
    booking: first.booking,
    facility: first.facility,
    user: first.user,
    events: rows
      .map((r) => r.events)
      .filter((e): e is NonNullable<typeof e> => e != null),
  };
}
