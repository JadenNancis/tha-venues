import { NextResponse } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { facilities } from "@/db/schema";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type");
  const community = searchParams.get("community");

  const conditions = [eq(facilities.active, true)];
  if (type) conditions.push(eq(facilities.type, type as never));
  if (community) conditions.push(eq(facilities.community, community));

  const rows = await db
    .select()
    .from(facilities)
    .where(and(...conditions))
    .orderBy(asc(facilities.name));

  return NextResponse.json({ facilities: rows });
}
