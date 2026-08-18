import { NextResponse } from "next/server";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { bookings, facilities, users } from "@/db/schema";
import { requireRole } from "@/lib/auth";

export async function GET(req: Request) {
  let session;
  try {
    session = await requireRole("admin", "staff");
  } catch {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const q = searchParams.get("q");

  const rows = await db
    .select({
      booking: bookings,
      facility: facilities,
      user: users,
    })
    .from(bookings)
    .innerJoin(facilities, eq(bookings.facilityId, facilities.id))
    .innerJoin(users, eq(bookings.userId, users.id))
    .where(
      status
        ? eq(bookings.status, status as never)
        : sql`1=1`
    )
    .orderBy(desc(bookings.createdAt))
    .limit(500);

  let results = rows;
  if (q) {
    const needle = q.trim().toLowerCase();
    results = rows.filter(
      (r) =>
        r.booking.reference.toLowerCase().includes(needle) ||
        r.booking.eventTitle.toLowerCase().includes(needle) ||
        r.user.name.toLowerCase().includes(needle) ||
        r.facility.name.toLowerCase().includes(needle)
    );
  }

  return NextResponse.json({ bookings: results });
}
