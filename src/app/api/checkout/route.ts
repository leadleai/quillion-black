import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { attemptToken, readAttemptToken } from "@/lib/crypto";
import { loadAttempt, testEligibility } from "@/lib/attempts";
import { receiptEmail, sendMail, testLinkBlock } from "@/lib/email";
import { trialLink } from "@/lib/fulfil";
import { visitorCountry, visitorCurrency } from "@/lib/geo";
import { COOKIE_TRIAL, fail, limit, parse } from "@/lib/http";
import { quote } from "@/lib/money";
import { PASS_MARK } from "@/lib/questions/engine";
import { createOrder, publicKeyId, simulated } from "@/lib/razorpay";
import { store } from "@/lib/store";

const name = z.string().trim().min(1).max(80);
const email = z.string().trim().toLowerCase().email().max(200);

const Body = z.discriminatedUnion("purpose", [
  z.object({ purpose: z.literal("test"), name, email, agree: z.literal(true), adult: z.literal(true) }),
  z.object({ purpose: z.literal("registration"), attemptId: z.string().uuid(), name, email }),
]);

/**
 * Creates a Razorpay order — the only place orders are made. The price is
 * computed here by the same function that rendered it on the page.
 */
export async function POST(req: NextRequest) {
  const limited = await limit(req, "checkout", 12, 600);
  if (limited) return limited;
  const body = await parse(req, Body);
  if (!body) return fail("Please check the details and try again.");

  const currency = await visitorCurrency();

  if (body.purpose === "test") {
    const user = await store.upsertUser(body.email, body.name, await visitorCountry());
    const elig = await testEligibility(user.id);

    if (elig.kind === "pending") {
      // Never hand an existing attempt to whoever typed an email: re-send it to the inbox instead.
      if (await store.rateLimit(`resend:${user.email}`, 3, 3600)) {
        const pay = await store.getPayment(elig.attempt.payment_id);
        const block = testLinkBlock(trialLink(attemptToken(elig.attempt.id)), elig.attempt.expires_at);
        if (pay)
          await sendMail(
            receiptEmail({
              to: user.email,
              name: user.name,
              item: "Reasoning test — one attempt (link re-sent)",
              amount: pay.display_price,
              paymentId: pay.razorpay_payment_id ?? "—",
              orderId: pay.razorpay_order_id,
              paidAt: pay.verified_at ?? pay.created_at,
              extraHtml: block.html,
              extraText: block.text,
            }),
          );
      }
      return fail("You already hold an unused attempt. Its link has been sent to your email again.", 409, { code: "pending" });
    }
    if (elig.kind === "wait") {
      return fail("Not yet. A new attempt opens 24 hours after your last.", 409, { code: "wait", until: elig.until.toISOString() });
    }

    const q = await quote("test", currency);
    const order = await createOrder({
      amountMinor: q.chargeMinor,
      currency: q.chargeCurrency,
      receipt: `test_${user.id.slice(0, 8)}_${Date.now()}`,
      notes: { purpose: "test", user_id: user.id },
    });
    await store.createPayment({
      user_id: user.id,
      purpose: "test",
      razorpay_order_id: order.id,
      amount_minor: q.chargeMinor,
      currency: q.chargeCurrency,
      inr_amount: q.inr,
      fx_rate: q.fxRate,
      display_price: q.approximate ? `${q.display} (charged ${q.chargeDisplay})` : q.chargeDisplay,
      attempt_id: null,
      reg_name: null,
      reg_email: null,
    });
    return NextResponse.json({
      ok: true,
      simulated: simulated(),
      keyId: publicKeyId(),
      orderId: order.id,
      amount: q.chargeMinor,
      currency: q.chargeCurrency,
      chargeDisplay: q.chargeDisplay,
      description: "Reasoning test — one attempt",
      prefill: { name: user.name, email: user.email },
    });
  }

  // Registration: only for the holder of a server-verified attempt scoring 90+.
  const attemptId = readAttemptToken((await cookies()).get(COOKIE_TRIAL)?.value);
  if (attemptId !== body.attemptId) return fail("This registration is not yours to make.", 403);
  const attempt = await loadAttempt(attemptId);
  if (!attempt || attempt.status !== "submitted" || (attempt.iq_score ?? 0) < PASS_MARK) {
    return fail("Registration opens only after a score of 90 or above.", 403);
  }
  if ((await store.getRegistrationByUser(attempt.user_id)) || (await store.getRegistrationByEmail(body.email))) {
    return fail("This person or email is already registered. One registration each.", 409, { code: "registered" });
  }

  const q = await quote("registration", currency);
  const order = await createOrder({
    amountMinor: q.chargeMinor,
    currency: q.chargeCurrency,
    receipt: `reg_${attempt.user_id.slice(0, 8)}_${Date.now()}`,
    notes: { purpose: "registration", user_id: attempt.user_id, attempt_id: attempt.id },
  });
  await store.createPayment({
    user_id: attempt.user_id,
    purpose: "registration",
    razorpay_order_id: order.id,
    amount_minor: q.chargeMinor,
    currency: q.chargeCurrency,
    inr_amount: q.inr,
    fx_rate: q.fxRate,
    display_price: q.approximate ? `${q.display} (charged ${q.chargeDisplay})` : q.chargeDisplay,
    attempt_id: attempt.id,
    reg_name: body.name,
    reg_email: body.email,
  });
  return NextResponse.json({
    ok: true,
    simulated: simulated(),
    keyId: publicKeyId(),
    orderId: order.id,
    amount: q.chargeMinor,
    currency: q.chargeCurrency,
    chargeDisplay: q.chargeDisplay,
    description: "The Riddle — registration",
    prefill: { name: body.name, email: body.email },
  });
}
