import "server-only";
import { cookies } from "next/headers";
import { hmacHex, safeEqual, sha256 } from "./crypto";
import { env } from "./env";
import { COOKIE_ADMIN } from "./http";

const SESSION_MS = 12 * 60 * 60 * 1000;

export function checkPassword(given: string): boolean {
  if (!env.adminPassword) return false;
  return safeEqual(sha256(given), sha256(env.adminPassword));
}

export function adminSessionValue(): string {
  const exp = Date.now() + SESSION_MS;
  return `${exp}.${hmacHex(env.appSecret, `admin:${exp}`)}`;
}

export async function isAdmin(): Promise<boolean> {
  const v = (await cookies()).get(COOKIE_ADMIN)?.value;
  if (!v) return false;
  const [exp, sig] = v.split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  return safeEqual(hmacHex(env.appSecret, `admin:${exp}`), sig);
}

export const adminCookie = (value: string, maxAge = SESSION_MS / 1000) => ({
  name: COOKIE_ADMIN,
  value,
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "strict" as const,
  path: "/",
  maxAge,
});
