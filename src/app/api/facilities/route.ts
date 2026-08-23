import { NextResponse } from "next/server";
import { and, asc, eq, like, or } from "drizzle-orm";
import { db } from "@/db";
import { facilities } from "@/db/schema";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type");
  const community = searchParams.get("community");
  const q = searchParams.get("q")?.trim();

  const conditions = [eq(facilities.active, true)];
  if (type) conditions.push(eq(facilities.type, type as never));
  if (community) conditions.push(eq(facilities.community, community));
  if (q) {
    const pattern = `%${q}%`;
    conditions.push(
      or(
        like(facilities.name, pattern),
        like(facilities.community, pattern),
        like(facilities.address, pattern),
        like(facilities.description, pattern)
      )!
    );
  }

  const rows = await db
    .select()
    .from(facilities)
    .where(and(...conditions))
    .orderBy(asc(facilities.name));

  return NextResponse.json({ facilities: rows });
}
