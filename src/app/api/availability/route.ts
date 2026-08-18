import { NextResponse } from "next/server";
import { getAvailability } from "@/lib/availability";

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

  const fromDate = new Date(from);
  const toDate = new Date(to);
  if (Number.isNaN(fromDate.getTime()) || Number.isNaN(toDate.getTime())) {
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
