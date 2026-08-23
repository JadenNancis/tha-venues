import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { closures, facilities } from "@/db/schema";
import { requireRole } from "@/lib/auth";
import { closureSchema } from "@/lib/validation";

function parseDay(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export async function GET(req: Request) {
  try {
    await requireRole("admin", "staff");
  } catch {
    return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  }

  const facilityId = new URL(req.url).searchParams.get("facilityId");
  if (!facilityId) {
    return NextResponse.json(
      { error: "MISSING_PARAMS", message: "facilityId is required" },
      { status: 400 }
    );
  }

  const rows = db
    .select()
    .from(closures)
    .where(eq(closures.facilityId, facilityId))
    .orderBy(desc(closures.fromDate))
    .limit(200)
    .all();
  return NextResponse.json({ closures: rows });
}

export async function POST(req: Request) {
  try {
    await requireRole("admin", "staff");
  } catch {
    return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = closureSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_INPUT", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { facilityId, fromDate, toDate, reason } = parsed.data;

  // Store an inclusive date range as [start of first day, start of day after
  // the last day) so every slot within the range is covered.
  const start = parseDay(fromDate);
  const end = parseDay(toDate);
  end.setDate(end.getDate() + 1);
  if (end <= start) {
    return NextResponse.json(
      { error: "INVALID_RANGE", message: "toDate must be on or after fromDate" },
      { status: 400 }
    );
  }

  const facility = await db
    .select({ id: facilities.id })
    .from(facilities)
    .where(eq(facilities.id, facilityId))
    .limit(1)
    .then((r) => r[0]);
  if (!facility) {
    return NextResponse.json({ error: "NOT_FOUND", message: "Facility not found" }, { status: 404 });
  }

  db.insert(closures)
    .values({
      id: crypto.randomUUID(),
      facilityId,
      reason,
      fromDate: start,
      toDate: end,
    })
    .run();

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  try {
    await requireRole("admin", "staff");
  } catch {
    return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  }

  const id = new URL(req.url).searchParams.get("id");
  if (!id) {
    return NextResponse.json(
      { error: "MISSING_PARAMS", message: "id is required" },
      { status: 400 }
    );
  }

  const existing = db
    .select({ id: closures.id })
    .from(closures)
    .where(eq(closures.id, id))
    .limit(1)
    .get();
  if (!existing) {
    return NextResponse.json({ error: "NOT_FOUND", message: "Closure not found" }, { status: 404 });
  }
  db.delete(closures).where(eq(closures.id, id)).run();
  return NextResponse.json({ ok: true });
}
