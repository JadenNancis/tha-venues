import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/auth";

export async function POST(req: Request) {
  await clearSessionCookie();
  // The header signs out via a plain HTML form POST — redirect so the user
  // lands back on the site instead of staring at a raw JSON response. 303
  // (not the 307 default) converts the POST to a GET so the browser follows.
  return NextResponse.redirect(new URL("/", req.url), 303);
}
