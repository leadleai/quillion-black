import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { answer } from "@/lib/attempts";
import { fail, limit, parse } from "@/lib/http";
import { heldAttempt } from "@/lib/trialAuth";

const Body = z.object({
  position: z.number().int().min(0).max(50),
  choice: z.enum(["a", "b", "c", "d", "e", "f"]).nullable(),
});

export async function POST(req: NextRequest) {
  const limited = await limit(req, "attempt", 120, 60);
  if (limited) return limited;
  const body = await parse(req, Body);
  if (!body) return fail("Bad request.");
  const attempt = await heldAttempt();
  if (!attempt) return fail("No attempt is in progress.", 403);
  return NextResponse.json({ ok: true, ...(await answer(attempt, body.position, body.choice)) });
}
