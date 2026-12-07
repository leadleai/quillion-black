import "server-only";
import { cookies } from "next/headers";
import { loadAttempt } from "./attempts";
import { readAttemptToken } from "./crypto";
import { COOKIE_TRIAL } from "./http";

/** The attempt this browser holds a valid token for, if any. */
export async function heldAttempt() {
  return loadAttempt(readAttemptToken((await cookies()).get(COOKIE_TRIAL)?.value));
}
