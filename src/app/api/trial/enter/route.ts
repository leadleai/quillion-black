import { NextResponse, type NextRequest } from "next/server";
import { readAttemptToken } from "@/lib/crypto";
import { trialCookie } from "@/lib/http";

/** The emailed link: swaps the token in the URL for an httpOnly cookie, then drops it from the address bar. */
export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("t");
  const res = NextResponse.redirect(new URL("/trial", req.url));
  if (token && readAttemptToken(token)) res.cookies.set(trialCookie(token));
  return res;
}
