import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { BookingError, transitionBooking } from "@/lib/bookings";
import { statusUpdateSchema } from "@/lib/validation";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  let session;
  try {
    session = await requireUser();
  } catch {
    return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  }

  const { id } = await params;
  const body = await req.json().catch(() => null);
  const parsed = statusUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_INPUT", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    await transitionBooking(
      id,
      parsed.data.status,
      session.userId,
      session.role,
      parsed.data.note
    );
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof BookingError) {
      return NextResponse.json(
        { error: "TRANSITION_FAILED", message: err.message },
        { status: 409 }
      );
    }
    throw err;
  }
}
