import { NextResponse } from "next/server";
import { adminCookie } from "@/lib/admin";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(adminCookie("", 0));
  return res;
}
