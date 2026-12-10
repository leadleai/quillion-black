import "server-only";
import { createHmac } from "node:crypto";
import { cookies } from "next/headers";
import { isAdmin } from "../admin";
import { safeEqual } from "../crypto";
import { env } from "../env";
import { store, type Registration } from "../store";

/**
 * The Riddle is for registered participants only. Their pass is an
 * HMAC-signed participant id in an httpOnly cookie, set when registration
 * is confirmed, or by the entry link in the registration email. Every
 * riddle request re-checks that the registration is still active, so a
 * refund closes the door.
 */
export const COOKIE_RIDDLE = "qb_riddle";

export function riddleToken(participantId: string): string {
  const id = Buffer.from(participantId).toString("base64url");
  const sig = createHmac("sha256", env.appSecret).update(`riddle:${participantId}`).digest("base64url").slice(0, 32);
  return `${id}.${sig}`;
}

export function readRiddleToken(token: string | undefined | null): string | null {
  if (!token || token.length > 200) return null;
  const [id] = token.split(".");
  if (!id) return null;
  const pid = Buffer.from(id, "base64url").toString();
  return safeEqual(riddleToken(pid), token) ? pid : null;
}

export const riddleCookie = (participantId: string) => ({
  name: COOKIE_RIDDLE,
  value: riddleToken(participantId),
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: 60 * 60 * 24 * 365,
});

export const riddleLink = (participantId: string) => `${env.siteUrl}/api/riddle/enter?k=${riddleToken(participantId)}`;

/**
 * TEMPORARY — owner preview. While signed in to /admin, the operator can walk
 * the whole riddle, ignoring opening times. Remove this, its uses, and the
 * "Open the Riddle" link in src/app/admin/page.tsx when it is no longer needed.
 */
export const OPERATOR_ID = "OPERATOR";
export async function isOperator(): Promise<boolean> {
  return isAdmin();
}

/** The visitor's active registration, or null. */
export async function riddleAccess(): Promise<Registration | null> {
  if (await isOperator()) {
    return { id: OPERATOR_ID, user_id: "", email: "", name: "Operator", attempt_id: "", payment_id: "", participant_id: OPERATOR_ID, status: "active", created_at: "" };
  }
  const pid = readRiddleToken((await cookies()).get(COOKIE_RIDDLE)?.value);
  if (!pid) return null;
  const reg = await store.getRegistrationByParticipant(pid);
  return reg && reg.status === "active" ? reg : null;
}
