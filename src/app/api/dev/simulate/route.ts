import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { fail, parse } from "@/lib/http";
import { simulateSuccess, simulated } from "@/lib/razorpay";
import { store } from "@/lib/store";

const Body = z.object({ orderId: z.string().startsWith("order_DEV") });

/**
 * DEVELOPMENT ONLY — exists only while `npm run dev` has no Razorpay keys.
 * Plays the part of Checkout.js: returns a payment id and a correctly
 * signed signature, which then goes through the real /api/payments/verify.
 */
export async function POST(req: NextRequest) {
  if (!simulated()) return new NextResponse(null, { status: 404 });
  const body = await parse(req, Body);
  if (!body || !(await store.getPaymentByOrder(body.orderId))) return fail("Unknown order.");
  return NextResponse.json({ ok: true, ...simulateSuccess(body.orderId) });
}
