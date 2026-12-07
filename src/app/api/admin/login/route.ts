import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { adminCookie, adminSessionValue, checkPassword } from "@/lib/admin";
import { fail, limit, parse } from "@/lib/http";

const Body = z.object({ password: z.string().min(1).max(200) });

export async function POST(req: NextRequest) {
  const limited = await limit(req, "admin-login", 6, 900);
  if (limited) return limited;
  const body = await parse(req, Body);
  if (!body || !checkPassword(body.password)) return fail("Incorrect password.", 401);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(adminCookie(adminSessionValue()));
  return res;
}
