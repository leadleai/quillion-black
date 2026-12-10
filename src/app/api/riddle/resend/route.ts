import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { riddleEntryEmail, sendMail } from "@/lib/email";
import { fail, limit, parse } from "@/lib/http";
import { riddleLink } from "@/lib/riddle/access";
import { store } from "@/lib/store";

const Body = z.object({ email: z.string().trim().toLowerCase().email().max(200) });

/** "Let me in on this device." Always answers the same way; the link goes only to the inbox. */
export async function POST(req: NextRequest) {
  const limited = await limit(req, "riddle-resend", 5, 900);
  if (limited) return limited;
  const body = await parse(req, Body);
  if (!body) return fail("Enter the email address you registered with.");

  const reg = await store.getRegistrationByEmail(body.email);
  if (reg?.status === "active" && (await store.rateLimit(`riddle-resend:${reg.email}`, 3, 3600))) {
    await sendMail(riddleEntryEmail({ to: reg.email, name: reg.name, participantId: reg.participant_id, link: riddleLink(reg.participant_id) }));
  }
  return NextResponse.json({ ok: true });
}
