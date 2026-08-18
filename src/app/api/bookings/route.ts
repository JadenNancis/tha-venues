import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { bookings, facilities } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { bookingSchema } from "@/lib/validation";
import { BookingError, createBooking } from "@/lib/bookings";

export async function POST(req: Request) {
  let session;
  try {
    session = await requireUser();
  } catch {
    return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = bookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_INPUT", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const result = await createBooking({
      facilityId: parsed.data.facilityId,
      userId: session.userId,
      eventType: parsed.data.eventType,
      eventTitle: parsed.data.eventTitle,
      expectedAttendees: parsed.data.expectedAttendees,
      startAt: parsed.data.startAt,
      endAt: parsed.data.endAt,
    });
    return NextResponse.json({ ok: true, ...result }, { status: 201 });
  } catch (err) {
    if (err instanceof BookingError) {
      return NextResponse.json(
        { error: "BOOKING_CONFLICT", message: err.message },
        { status: 409 }
      );
    }
    throw err;
  }
}

export async function GET(req: Request) {
  let session;
  try {
    session = await requireUser();
  } catch {
    return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const isAdmin =
    session.role === "admin" || session.role === "staff";
  const userId = isAdmin ? searchParams.get("userId") ?? undefined : session.userId;

  const rows = await db
    .select({
      booking: bookings,
      facility: facilities,
    })
    .from(bookings)
    .innerJoin(facilities, eq(bookings.facilityId, facilities.id))
    .where(userId ? eq(bookings.userId, userId) : undefined)
    .orderBy(desc(bookings.createdAt))
    .limit(200);

  return NextResponse.json({ bookings: rows });
}
