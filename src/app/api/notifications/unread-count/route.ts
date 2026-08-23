import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { unreadCount } from "@/lib/notifications";

export async function GET() {
  let session;
  try {
    session = await requireUser();
  } catch {
    return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  }
  const count = await unreadCount(session.userId);
  return NextResponse.json({ count });
}
