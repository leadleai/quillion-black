import { NextResponse, type NextRequest } from "next/server";
import { startAttempt } from "@/lib/attempts";
import { fail, limit } from "@/lib/http";
import { heldAttempt } from "@/lib/trialAuth";

export async function POST(req: NextRequest) {
  const limited = await limit(req, "attempt", 120, 60);
  if (limited) return limited;
  if (!req.headers.get("content-type")?.includes("application/json")) return fail("Bad request.");
  const attempt = await heldAttempt();
  if (!attempt) return fail("No attempt is waiting for you.", 403);
  const state = await startAttempt(attempt);
  if (!state) return fail("This attempt can no longer be started.", 409, { next: `/verdict/${attempt.id}` });
  return NextResponse.json({ ok: true, ...state });
}
