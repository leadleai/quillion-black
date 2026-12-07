import "server-only";
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { env } from "./env";

export function hmacHex(secret: string, data: string): string {
  return createHmac("sha256", secret).update(data).digest("hex");
}

export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export function sha256(data: string): string {
  return createHash("sha256").update(data).digest("hex");
}

/**
 * Attempt token = attemptId + "." + HMAC(attemptId).
 * Deterministic, so the browser-verify path and the webhook path hand out
 * the same link; unforgeable without APP_SECRET; nothing secret is stored.
 */
export function attemptToken(attemptId: string): string {
  const sig = createHmac("sha256", env.appSecret).update(`attempt:${attemptId}`).digest("base64url").slice(0, 32);
  return `${attemptId}.${sig}`;
}

export function readAttemptToken(token: string | undefined | null): string | null {
  if (!token) return null;
  const [id, sig] = token.split(".");
  if (!id || !sig || !/^[0-9a-f-]{36}$/.test(id)) return null;
  return safeEqual(attemptToken(id), token) ? id : null;
}

const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const ROMAN: Array<[number, string]> = [
  [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"],
];

function roman(n: number): string {
  let out = "";
  for (const [v, s] of ROMAN) while (n >= v) { out += s; n -= v; }
  return out;
}

/** e.g. ◈-7K3Q-XVII */
export function participantId(): string {
  let core = "";
  for (let i = 0; i < 4; i++) core += CROCKFORD[randomInt(CROCKFORD.length)];
  return `◈-${core}-${roman(randomInt(1, 31))}`;
}

export function randomId(bytes = 12): string {
  return randomBytes(bytes).toString("hex");
}
