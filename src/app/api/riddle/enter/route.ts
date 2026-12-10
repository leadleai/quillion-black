import { NextResponse, type NextRequest } from "next/server";
import { readRiddleToken, riddleCookie } from "@/lib/riddle/access";
import { store } from "@/lib/store";

/** The entry link from the registration email: remembers this device, then opens the poster. */
export async function GET(req: NextRequest) {
  const pid = readRiddleToken(req.nextUrl.searchParams.get("k"));
  const res = NextResponse.redirect(new URL("/riddle", req.url));
  if (pid) {
    const reg = await store.getRegistrationByParticipant(pid);
    if (reg?.status === "active") res.cookies.set(riddleCookie(pid));
  }
  res.headers.set("Referrer-Policy", "no-referrer");
  return res;
}
