import { NextResponse } from "next/server";
import { getAvailability } from "@/lib/availability";

/** Parse a yyyy-mm-dd query param as a LOCAL midnight, not UTC. */
function parseDay(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const facilityId = searchParams.get("facilityId");
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  if (!facilityId || !from || !to) {
    return NextResponse.json(
      { error: "MISSING_PARAMS", message: "facilityId, from and to are required" },
      { status: 400 }
    );
  }

  const fromDate = parseDay(from);
  const toDate = parseDay(to);
  if (
    Number.isNaN(fromDate.getTime()) ||
    Number.isNaN(toDate.getTime())
  ) {
    return NextResponse.json(
      { error: "INVALID_DATE", message: "from/to must be valid dates" },
      { status: 400 }
    );
  }
  if (toDate <= fromDate) {
    return NextResponse.json(
      { error: "INVALID_RANGE", message: "to must be after from" },
      { status: 400 }
    );
  }

  const slots = await getAvailability(facilityId, fromDate, toDate);
  return NextResponse.json({ slots });
}
