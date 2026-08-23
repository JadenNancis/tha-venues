import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

import { db } from "@/db";
import { closures } from "@/db/schema";
import { getAvailability, isSlotFree } from "@/lib/availability";
import { BookingError, createBooking, transitionBooking } from "@/lib/bookings";
import { markUnavailable } from "@/lib/overrides";
import { at, resetDb, seedFacility, seedUser } from "./helpers";

function slotsFor(day: { date: string; slots: { start: string; free: boolean }[] }) {
  return Object.fromEntries(day.slots.map((s) => [s.start, s.free]));
}

function oneSlot(startAt: Date, endAt: Date) {
  return { slots: [{ startAt, endAt }] };
}

describe("availability and booking conflicts", () => {
  let facilityId: string;
  let userId: string;

  beforeEach(() => {
    resetDb();
    facilityId = seedFacility({
      bookingNoticeDays: 0,
      maxAdvanceDays: 365,
    }).id;
    userId = seedUser().id;
  });

  afterEach(() => resetDb());

  it("lists hourly slots for open days, all free initially", async () => {
    const days = await getAvailability(facilityId, at(10, 0), at(11, 0));
    expect(days).toHaveLength(1);
    const slots = slotsFor(days[0]);
    expect(Object.keys(slots)).toHaveLength(10); // 08:00–17:00 starts
    expect(Object.values(slots).every(Boolean)).toBe(true);
  });

  it("blocks only the overlapping slot (half-open intervals)", async () => {
    await createBooking({
      facilityId,
      userId,
      eventType: "community",
      eventTitle: "Morning slot",
      ...oneSlot(at(10, 8), at(10, 9)),
    });

    const days = await getAvailability(facilityId, at(10, 0), at(11, 0));
    const slots = slotsFor(days[0]);
    expect(slots["08:00"]).toBe(false);
    // Regression: a booking ending at 09:00 must not block 09:00–10:00.
    expect(slots["09:00"]).toBe(true);
  });

  it("rejects a booking overlapping an existing one", async () => {
    await createBooking({
      facilityId,
      userId,
      eventType: "community",
      eventTitle: "First",
      ...oneSlot(at(10, 8), at(10, 9)),
    });

    const overlappingStart = at(10, 8);
    overlappingStart.setMinutes(30);

    await expect(
      createBooking({
        facilityId,
        userId,
        eventType: "community",
        eventTitle: "Overlap",
        ...oneSlot(overlappingStart, at(10, 10)),
      })
    ).rejects.toThrow(BookingError);
  });

  it("accepts a booking adjacent to an existing one", async () => {
    await createBooking({
      facilityId,
      userId,
      eventType: "community",
      eventTitle: "First",
      ...oneSlot(at(10, 8), at(10, 9)),
    });
    const second = await createBooking({
      facilityId,
      userId,
      eventType: "community",
      eventTitle: "Next hour",
      ...oneSlot(at(10, 9), at(10, 10)),
    });
    expect(second.bookingId).toBeTruthy();
  });

  it("frees the slot when a booking is cancelled", async () => {
    const { bookingId } = await createBooking({
      facilityId,
      userId,
      eventType: "community",
      eventTitle: "Cancelled later",
      ...oneSlot(at(10, 8), at(10, 9)),
    });
    await transitionBooking(bookingId, "cancelled", userId, "user");

    expect(await isSlotFree(facilityId, at(10, 8), at(10, 9))).toBe(true);
    const days = await getAvailability(facilityId, at(10, 0), at(11, 0));
    expect(slotsFor(days[0])["08:00"]).toBe(true);
  });

  it("keeps a cancelled booking cancelled (terminal state)", async () => {
    const { bookingId } = await createBooking({
      facilityId,
      userId,
      eventType: "community",
      eventTitle: "Retry",
      ...oneSlot(at(10, 8), at(10, 9)),
    });
    await transitionBooking(bookingId, "cancelled", userId, "user");
    await expect(
      transitionBooking(bookingId, "submitted", userId, "staff")
    ).rejects.toThrow(/Cannot change booking/);
    // The slot stays open for others.
    expect(await isSlotFree(facilityId, at(10, 8), at(10, 9))).toBe(true);
  });

  it("blocks a slot the admin marked unavailable", async () => {
    markUnavailable(facilityId, at(10, 10), at(10, 11), "Maintenance", null);

    expect(await isSlotFree(facilityId, at(10, 10), at(10, 11))).toBe(false);
    expect(await isSlotFree(facilityId, at(10, 11), at(10, 12))).toBe(true);

    await expect(
      createBooking({
        facilityId,
        userId,
        eventType: "community",
        eventTitle: "Blocked",
        ...oneSlot(at(10, 10), at(10, 11)),
      })
    ).rejects.toThrow(/marked unavailable/);
  });

  it("blocks a slot covered by a closure", async () => {
    db.insert(closures)
      .values({
        id: crypto.randomUUID(),
        facilityId,
        reason: "EBC production",
        fromDate: at(10, 0),
        toDate: at(12, 0),
      })
      .run();

    expect(await isSlotFree(facilityId, at(11, 8), at(11, 9))).toBe(false);
    const days = await getAvailability(facilityId, at(11, 0), at(12, 0));
    expect(Object.values(slotsFor(days[0])).every((free) => free === false)).toBe(true);
  });

  it("books several days in one booking with individual times", async () => {
    const { bookingId } = await createBooking({
      facilityId,
      userId,
      eventType: "training",
      eventTitle: "Weekly training",
      slots: [
        { startAt: at(10, 8), endAt: at(10, 10) },
        { startAt: at(12, 14), endAt: at(12, 16) },
        { startAt: at(14, 15), endAt: at(14, 17) },
      ],
    });
    expect(bookingId).toBeTruthy();

    // Each day is blocked only for its own window.
    const day10 = slotsFor((await getAvailability(facilityId, at(10, 0), at(11, 0)))[0]);
    expect(day10["08:00"]).toBe(false);
    expect(day10["09:00"]).toBe(false);
    expect(day10["10:00"]).toBe(true);

    const day12 = slotsFor((await getAvailability(facilityId, at(12, 0), at(13, 0)))[0]);
    expect(day12["14:00"]).toBe(false);
    expect(day12["15:00"]).toBe(false);
    expect(day12["16:00"]).toBe(true);

    const day14 = slotsFor((await getAvailability(facilityId, at(14, 0), at(15, 0)))[0]);
    expect(day14["15:00"]).toBe(false);
    expect(day14["16:00"]).toBe(false);
    expect(day14["17:00"]).toBe(true);
  });

  it("rejects a multi-day booking when one day conflicts", async () => {
    await createBooking({
      facilityId,
      userId,
      eventType: "community",
      eventTitle: "Existing",
      ...oneSlot(at(12, 14), at(12, 15)),
    });

    await expect(
      createBooking({
        facilityId,
        userId,
        eventType: "training",
        eventTitle: "Multi-day",
        slots: [
          { startAt: at(10, 8), endAt: at(10, 10) },
          { startAt: at(12, 14), endAt: at(12, 15) }, // conflicts on day 2
        ],
      })
    ).rejects.toThrow(/overlaps an existing booking/);
  });

  it("rejects duplicate and invalid slots", async () => {
    await expect(
      createBooking({
        facilityId,
        userId,
        eventType: "community",
        eventTitle: "Dup",
        slots: [
          { startAt: at(10, 8), endAt: at(10, 9) },
          { startAt: at(10, 8), endAt: at(10, 9) },
        ],
      })
    ).rejects.toThrow(/Duplicate/);

    await expect(
      createBooking({
        facilityId,
        userId,
        eventType: "community",
        eventTitle: "Bad range",
        ...oneSlot(at(10, 10), at(10, 9)),
      })
    ).rejects.toThrow(/End time must be after start/);
  });
});
