import { NextResponse, type NextRequest } from "next/server";
import { submit } from "@/lib/attempts";
import { fail, limit } from "@/lib/http";
import { heldAttempt } from "@/lib/trialAuth";

/** Called when the visible clock reaches zero. The server's own clock decides regardless. */
export async function POST(req: NextRequest) {
  const limited = await limit(req, "attempt", 120, 60);
  if (limited) return limited;
  if (!req.headers.get("content-type")?.includes("application/json")) return fail("Bad request.");
  const attempt = await heldAttempt();
  if (!attempt) return fail("No attempt is in progress.", 403);
  if (attempt.status === "in_progress" && attempt.deadline_at && Date.now() < new Date(attempt.deadline_at).getTime() - 1500) {
    // The clock has not run out on the server: keep going rather than end early.
    return fail("Time remains.", 409);
  }
  const done = await submit(attempt);
  return NextResponse.json({ ok: true, phase: "done", attemptId: done.id });
}
