import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { testEligibility } from "@/lib/attempts";
import { resendTrialLink } from "@/lib/fulfil";
import { fail, limit, parse } from "@/lib/http";
import { store } from "@/lib/store";

const Body = z.object({ email: z.string().trim().toLowerCase().email().max(200) });

/**
 * "I paid but lost my link." Always answers the same way, so it cannot be
 * used to learn who has paid; the link goes only to the inbox.
 */
export async function POST(req: NextRequest) {
  const limited = await limit(req, "resume", 5, 900);
  if (limited) return limited;
  const body = await parse(req, Body);
  if (!body) return fail("Enter the email address you paid with.");

  const user = await store.getUserByEmail(body.email);
  if (user && (await store.rateLimit(`resend:${user.email}`, 3, 3600))) {
    const elig = await testEligibility(user.id);
    if (elig.kind === "pending") await resendTrialLink(user, elig.attempt);
  }
  return NextResponse.json({ ok: true });
}
