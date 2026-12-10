import "server-only";
import { createHmac } from "node:crypto";
import { cookies } from "next/headers";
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

/** The visitor's active registration, or null. */
export async function riddleAccess(): Promise<Registration | null> {
  const pid = readRiddleToken((await cookies()).get(COOKIE_RIDDLE)?.value);
  if (!pid) return null;
  const reg = await store.getRegistrationByParticipant(pid);
  return reg && reg.status === "active" ? reg : null;
}
