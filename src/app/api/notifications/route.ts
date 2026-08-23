import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { listNotifications, markRead } from "@/lib/notifications";

export async function GET() {
  let session;
  try {
    session = await requireUser();
  } catch {
    return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  }
  const notifications = await listNotifications(session.userId);
  return NextResponse.json({ notifications });
}

export async function PATCH(req: Request) {
  let session;
  try {
    session = await requireUser();
  } catch {
    return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  }
  const body = await req.json().catch(() => null);
  const ids: string[] | undefined =
    body && Array.isArray(body.ids) ? body.ids.map(String) : undefined;
  await markRead(session.userId, ids);
  return NextResponse.json({ ok: true });
}
