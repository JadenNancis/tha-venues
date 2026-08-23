import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { facilities } from "@/db/schema";
import { requireRole } from "@/lib/auth";
import { OverrideError, deleteOverride, getOverride, listOverrides, markAvailable, markUnavailable } from "@/lib/overrides";
import { availabilityActionSchema } from "@/lib/validation";

function requireStaff() {
  return requireRole("admin", "staff");
}

export async function GET(req: Request) {
  try {
    await requireStaff();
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
  const rows = await listOverrides(facilityId);
  return NextResponse.json({ overrides: rows });
}

export async function POST(req: Request) {
  let session;
  try {
    session = await requireStaff();
  } catch {
    return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const parsed = availabilityActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_INPUT", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { facilityId, action, startAt, endAt, reason } = parsed.data;
  if (endAt <= startAt) {
    return NextResponse.json(
      { error: "INVALID_RANGE", message: "End must be after start" },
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

  try {
    if (action === "unavailable") {
      markUnavailable(facilityId, startAt, endAt, reason ?? null, session.userId);
    } else {
      markAvailable(facilityId, startAt, endAt);
    }
    return NextResponse.json({ ok: true, action });
  } catch (err) {
    if (err instanceof OverrideError) {
      return NextResponse.json({ error: "OVERRIDE_FAILED", message: err.message }, { status: 409 });
    }
    throw err;
  }
}

export async function DELETE(req: Request) {
  try {
    await requireStaff();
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

  const existing = await getOverride(id);
  if (!existing) {
    return NextResponse.json({ error: "NOT_FOUND", message: "Override not found" }, { status: 404 });
  }
  deleteOverride(id);
  return NextResponse.json({ ok: true });
}
