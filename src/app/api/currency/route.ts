import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { COOKIE_CURRENCY, fail, parse } from "@/lib/http";
import { CURRENCIES } from "@/lib/money";

const Body = z.object({ currency: z.string().refine((c) => c in CURRENCIES) });

export async function POST(req: NextRequest) {
  const body = await parse(req, Body);
  if (!body) return fail("Unknown currency.");
  const res = NextResponse.json({ ok: true });
  res.cookies.set({ name: COOKIE_CURRENCY, value: body.currency, path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 365 });
  return res;
}
