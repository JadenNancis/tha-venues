import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

import { eq } from "drizzle-orm";
import { db } from "@/db";
import { notifications } from "@/db/schema";
import { createBooking, transitionBooking } from "@/lib/bookings";
import { at, resetDb, seedFacility, seedUser } from "./helpers";

async function rowsFor(userId: string) {
  return db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, userId))
    .orderBy(notifications.createdAt);
}

describe("notifications", () => {
  let facilityId: string;
  let applicantId: string;
  let staffId: string;

  beforeEach(() => {
    resetDb();
    facilityId = seedFacility({ bookingNoticeDays: 0, maxAdvanceDays: 365 }).id;
    applicantId = seedUser({ name: "April Applicant" }).id;
    staffId = seedUser({ role: "staff", name: "Sam Staff" }).id;
  });

  afterEach(() => resetDb());

  it("confirms submission to the applicant and alerts staff", async () => {
    const { bookingId } = await createBooking({
      facilityId,
      userId: applicantId,
      eventType: "community",
      eventTitle: "Community day",
      slots: [{ startAt: at(10, 9), endAt: at(10, 10) }],
    });

    const mine = await rowsFor(applicantId);
    expect(mine).toHaveLength(1);
    expect(mine[0].type).toBe("booking_created");
    expect(mine[0].title).toBe("Booking submitted");
    expect(mine[0].bookingId).toBe(bookingId);
    expect(mine[0].readAt).toBeNull();

    const staff = await rowsFor(staffId);
    expect(staff).toHaveLength(1);
    expect(staff[0].title).toBe("New booking request");
    expect(staff[0].body).toContain("April Applicant");
  });

  it("notifies the applicant when staff approve a booking", async () => {
    const { bookingId } = await createBooking({
      facilityId,
      userId: applicantId,
      eventType: "community",
      eventTitle: "Community day",
      slots: [{ startAt: at(10, 9), endAt: at(10, 10) }],
    });

    await transitionBooking(bookingId, "approved", staffId, "staff");

    const mine = await rowsFor(applicantId);
    const last = mine[mine.length - 1];
    expect(last.type).toBe("status_changed");
    expect(last.title).toBe("Booking approved");
    expect(last.body).toContain("approved");
  });

  it("does not notify the applicant of their own cancellation, but alerts staff", async () => {
    const { bookingId } = await createBooking({
      facilityId,
      userId: applicantId,
      eventType: "community",
      eventTitle: "Community day",
      slots: [{ startAt: at(10, 9), endAt: at(10, 10) }],
    });

    await transitionBooking(bookingId, "cancelled", applicantId, "user");

    const mine = await rowsFor(applicantId);
    expect(mine).toHaveLength(1); // only the submission confirmation

    const staff = await rowsFor(staffId);
    const last = staff[staff.length - 1];
    expect(last.title).toBe("Booking cancelled");
    expect(last.body).toContain("cancelled");
  });
});
