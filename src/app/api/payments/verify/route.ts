import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { fulfil } from "@/lib/fulfil";
import { fail, limit, parse, trialCookie } from "@/lib/http";
import { riddleCookie } from "@/lib/riddle/access";
import { confirmPayment, verifyCheckoutSignature } from "@/lib/razorpay";
import { store } from "@/lib/store";

const Body = z.object({
  orderId: z.string().min(6).max(64),
  paymentId: z.string().min(6).max(64),
  signature: z.string().regex(/^[0-9a-f]{64}$/),
});

/**
 * Checkout.js hands back order id, payment id and signature. Nothing is
 * unlocked until (1) the HMAC signature matches and (2) Razorpay itself
 * confirms the payment is captured, for this order, for this amount.
 */
export async function POST(req: NextRequest) {
  const limited = await limit(req, "verify", 30, 600);
  if (limited) return limited;
  const body = await parse(req, Body);
  if (!body) return fail("Invalid payment response.", 400, { next: "/payment/failed" });

  const payment = await store.getPaymentByOrder(body.orderId);
  if (!payment || !verifyCheckoutSignature(body.orderId, body.paymentId, body.signature)) {
    return fail("The payment could not be verified.", 400, { next: "/payment/failed" });
  }

  try {
    const ok = await confirmPayment(body.paymentId, body.orderId, payment.amount_minor, payment.currency);
    if (!ok) return fail("The payment is not complete.", 400, { next: "/payment/failed" });

    const result = await fulfil(payment, body.paymentId);
    if (result.kind === "test") {
      const res = NextResponse.json({ ok: true, next: "/paid" });
      res.cookies.set(trialCookie(result.token));
      return res;
    }
    if (result.kind === "registration") {
      const res = NextResponse.json({ ok: true, next: `/sealed/${encodeURIComponent(result.registration.participant_id)}` });
      if (result.registration.status === "active") res.cookies.set(riddleCookie(result.registration.participant_id));
      return res;
    }
    return fail("Already registered — this payment is being refunded in full.", 409, {
      next: "/payment/failed?reason=duplicate",
    });
  } catch (e) {
    console.error("verify failed", e);
    return fail("We could not confirm the payment just now.", 502, { next: "/payment/failed" });
  }
}
