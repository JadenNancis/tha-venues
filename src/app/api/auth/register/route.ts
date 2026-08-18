import { NextResponse } from "next/server";
import { hash } from "bcryptjs";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { registerSchema } from "@/lib/validation";
import { createSession, setSessionCookie } from "@/lib/auth";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_INPUT", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { name, email, password, phone } = parsed.data;

  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email))
    .limit(1)
    .then((r) => r[0]);

  if (existing) {
    return NextResponse.json(
      { error: "EMAIL_IN_USE", message: "An account with that email already exists." },
      { status: 409 }
    );
  }

  const userId = crypto.randomUUID();
  const passwordHash = await hash(password, 10);

  await db.insert(users).values({
    id: userId,
    name,
    email,
    passwordHash,
    phone: phone ?? null,
    role: "user",
    identityProvider: "local",
  });

  const token = await createSession({
    userId,
    email,
    name,
    role: "user",
    identityProvider: "local",
  });
  await setSessionCookie(token);

  return NextResponse.json(
    { ok: true, user: { id: userId, name, email, role: "user" } },
    { status: 201 }
  );
}
