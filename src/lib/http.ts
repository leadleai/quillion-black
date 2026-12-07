import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import type { z } from "zod";
import { store } from "./store";

export function clientIp(req: NextRequest | Request): string {
  const h = req.headers;
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
}

export function fail(message: string, status = 400, extra: Record<string, unknown> = {}) {
  return NextResponse.json({ ok: false, error: message, ...extra }, { status });
}

/** Per-IP fixed-window limit. Returns a 429 response when exceeded, else null. */
export async function limit(req: NextRequest | Request, bucket: string, max: number, windowSeconds: number) {
  const ok = await store.rateLimit(`${bucket}:${clientIp(req)}`, max, windowSeconds);
  return ok ? null : fail("Too many requests. Wait a little and try again.", 429);
}

/** Parse a JSON body with a Zod schema. */
export async function parse<T extends z.ZodType>(req: Request, schema: T): Promise<z.infer<T> | null> {
  // JSON only: a cross-site <form> cannot send application/json without CORS,
  // which closes the CSRF route for cookie-carrying requests.
  if (!req.headers.get("content-type")?.includes("application/json")) return null;
  try {
    const result = schema.safeParse(await req.json());
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

export const COOKIE_TRIAL = "qb_trial";
export const COOKIE_CURRENCY = "qb_cur";
export const COOKIE_ADMIN = "qb_admin";

export const trialCookie = (token: string) => ({
  name: COOKIE_TRIAL,
  value: token,
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: 60 * 60 * 24 * 31,
});
