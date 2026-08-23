import { and, asc, desc, eq, gte, gt, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  availabilityOverrides,
  bookingEvents,
  bookingSlots,
  bookings,
  closures,
  facilities,
  users,
} from "@/db/schema";
import { revalidatePath } from "next/cache";
import { notifyStaff, notifyUser } from "@/lib/notifications";

function formatMoney(amount: number | null | undefined): string {
  if (amount == null) return "";
  return `TT$${amount.toLocaleString("en-TT", {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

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

export type BookingSlotInput = { startAt: Date; endAt: Date };

export type CreateBookingInput = {
  facilityId: string;
  userId: string;
  eventType: string;
  eventTitle: string;
  expectedAttendees?: number;
  slots: BookingSlotInput[];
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

  if (!input.slots.length) {
    throw new BookingError("At least one day/time slot is required");
  }

  const slots = input.slots
    .map((s) => ({ start: new Date(s.startAt), end: new Date(s.endAt) }))
    .sort((a, b) => a.start.getTime() - b.start.getTime());

  const today = new Date();
  const earliest = new Date(today);
  earliest.setDate(earliest.getDate() + (facility.bookingNoticeDays ?? 3));
  const latest = new Date(today);
  latest.setDate(latest.getDate() + (facility.maxAdvanceDays ?? 90));

  for (const slot of slots) {
    if (slot.end <= slot.start) {
      throw new BookingError("End time must be after start time");
    }
    if (slot.start < new Date()) {
      throw new BookingError("Cannot book a slot in the past");
    }
    if (slot.start < earliest) {
      throw new BookingError(
        `Booking must be at least ${facility.bookingNoticeDays ?? 3} day(s) in advance`
      );
    }
    if (slot.start > latest) {
      throw new BookingError(
        `Bookings can be made at most ${facility.maxAdvanceDays ?? 90} days in advance`
      );
    }
  }

  // Duplicate slots for the same window are pointless — reject exact repeats.
  const seen = new Set<string>();
  for (const slot of slots) {
    const key = `${slot.start.getTime()}:${slot.end.getTime()}`;
    if (seen.has(key)) {
      throw new BookingError("Duplicate time slots are not allowed");
    }
    seen.add(key);
  }

  // Facility closure check (any slot must not fall inside a closure).
  const rangeStart = slots[0].start;
  const rangeEnd = slots[slots.length - 1].end;
  const closure = await db
    .select()
    .from(closures)
    .where(
      and(
        eq(closures.facilityId, facility.id),
        lt(closures.fromDate, rangeEnd),
        gte(closures.toDate, rangeStart)
      )
    )
    .limit(1)
    .then((r) => r[0]);
  if (closure) {
    throw new BookingError(`Facility is closed during this period: ${closure.reason}`);
  }

  // Admin-marked unavailable windows.
  const blockedOverride = await db
    .select({ id: availabilityOverrides.id })
    .from(availabilityOverrides)
    .where(
      and(
        eq(availabilityOverrides.facilityId, facility.id),
        lt(availabilityOverrides.startAt, rangeEnd),
        gt(availabilityOverrides.endAt, rangeStart)
      )
    )
    .limit(1)
    .then((r) => r[0]);
  if (blockedOverride) {
    throw new BookingError(
      "One of the selected slots has been marked unavailable by the facility. Pick another time."
    );
  }

  // Overlap check against existing approved/under-review booking slots.
  const overlap = await db
    .select({ id: bookingSlots.id })
    .from(bookingSlots)
    .innerJoin(bookings, eq(bookings.id, bookingSlots.bookingId))
    .where(
      and(
        eq(bookings.facilityId, facility.id),
        sql`${bookings.status} IN ('submitted', 'under_review', 'approved')`,
        lt(bookingSlots.startAt, rangeEnd),
        gt(bookingSlots.endAt, rangeStart)
      )
    )
    .limit(1)
    .then((r) => r[0]);
  if (overlap) {
    throw new BookingError(
      "One of the selected slots overlaps an existing booking for the facility. Pick another time."
    );
  }

  const reference = await nextReference();
  const bookingId = crypto.randomUUID();

  const fee = slots.reduce(
    (sum, slot) => sum + (computeFee(facility, slot.start, slot.end) ?? 0),
    0
  );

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
        startAt: rangeStart,
        endAt: rangeEnd,
        status: "submitted",
        feeAmount: fee > 0 ? fee : null,
      })
      .run();
    for (const slot of slots) {
      tx.insert(bookingSlots)
        .values({
          id: crypto.randomUUID(),
          bookingId,
          startAt: slot.start,
          endAt: slot.end,
        })
        .run();
    }
    tx.insert(bookingEvents)
      .values({
        id: crypto.randomUUID(),
        bookingId,
        toStatus: "submitted",
        note: input.slots.length > 1 ? `Booking submitted (${input.slots.length} slots)` : "Booking submitted",
        actorId: input.userId,
      })
      .run();
  });

  const applicant = await db
    .select({ name: users.name, email: users.email })
    .from(users)
    .where(eq(users.id, input.userId))
    .limit(1)
    .then((r) => r[0]);

  const dayCount = slots.length;
  const summary =
    dayCount > 1
      ? `${dayCount} day${dayCount > 1 ? "s" : ""}, from ${slots[0].start.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`
      : `${slots[0].start.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" })} at ${slots[0].start.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}`;

  await notifyUser({
    userId: input.userId,
    type: "booking_created",
    title: "Booking submitted",
    body: `Your booking of ${facility.name} (${reference}) has been submitted for review.`,
    bookingId,
    email: applicant
      ? {
          to: applicant.email,
          subject: `Booking request received — ${reference}`,
          text: [
            `Hi ${applicant.name},`,
            ``,
            `We've received your booking request for ${facility.name}.`,
            `Reference: ${reference}`,
            `When: ${summary}`,
            ``,
            `A THA officer will review it and you'll be notified of the decision.`,
            `You can track progress at any time from "My bookings".`,
          ].join("\n"),
        }
      : undefined,
  });

  await notifyStaff({
    type: "booking_created",
    title: "New booking request",
    body: `${applicant?.name ?? "A citizen"} booked ${facility.name} · ${reference}.`,
    bookingId,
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

  const [facility, applicant] = await Promise.all([
    db
      .select({ name: facilities.name, depositAmount: facilities.depositAmount })
      .from(facilities)
      .where(eq(facilities.id, booking.facilityId))
      .limit(1)
      .then((r) => r[0]),
    db
      .select({ name: users.name, email: users.email })
      .from(users)
      .where(eq(users.id, booking.userId))
      .limit(1)
      .then((r) => r[0]),
  ]);

  const facilityName = facility?.name ?? "the facility";
  const selfCancelled = role === "user" && booking.userId === actorId && to === "cancelled";

  // A user cancelling their own booking doesn't need to be told — but staff do,
  // so they know the slot is freed.
  if (selfCancelled) {
    await notifyStaff({
      type: "status_changed",
      title: "Booking cancelled",
      body: `${applicant?.name ?? "The applicant"} cancelled ${booking.reference} (${facilityName}).`,
      bookingId,
    });
  } else {
    const copy: Record<BookingStatus, { title: string; body: string }> = {
      submitted: { title: "Booking submitted", body: `Your booking ${booking.reference} is submitted for review.` },
      under_review: {
        title: "Booking under review",
        body: `Your booking ${booking.reference} for ${facilityName} is now under review by THA staff.`,
      },
      approved: {
        title: "Booking approved",
        body: `Good news — your booking ${booking.reference} for ${facilityName} has been approved.${
          facility?.depositAmount
            ? ` A deposit of ${formatMoney(facility.depositAmount)} is due at the Division of Community Development office.`
            : ""
        }`,
      },
      rejected: {
        title: "Booking not approved",
        body: `Your booking ${booking.reference} for ${facilityName} was not approved.${note ? ` Reason: ${note}` : ""}`,
      },
      cancelled: {
        title: "Booking cancelled",
        body: `Your booking ${booking.reference} for ${facilityName} has been cancelled.${note ? ` Reason: ${note}` : ""}`,
      },
      completed: {
        title: "Booking completed",
        body: `Your booking ${booking.reference} for ${facilityName} is marked completed. Thanks for using THA Venues.`,
      },
    };

    await notifyUser({
      userId: booking.userId,
      type: "status_changed",
      title: copy[to].title,
      body: copy[to].body,
      bookingId,
      email: applicant
        ? {
            to: applicant.email,
            subject: `${copy[to].title} — ${booking.reference}`,
            text: `Hi ${applicant.name},\n\n${copy[to].body}\n\nReference: ${booking.reference}\nTrack it anytime from "My bookings".`,
          }
        : undefined,
    });
  }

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

  const slots = await db
    .select()
    .from(bookingSlots)
    .where(eq(bookingSlots.bookingId, bookingId))
    .orderBy(asc(bookingSlots.startAt));

  return {
    booking: first.booking,
    facility: first.facility,
    user: first.user,
    slots,
    events: rows
      .map((r) => r.events)
      .filter((e): e is NonNullable<typeof e> => e != null),
  };
}
