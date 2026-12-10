import "server-only";
import { PASS_MARK } from "./questions/engine";
import { TOKEN_LIFETIME_MS } from "./attempts";
import { attemptToken, participantId } from "./crypto";
import { riddleLink } from "./riddle/access";
import { receiptEmail, registrationEmail, sendMail, testLinkBlock } from "./email";
import { env } from "./env";
import { formatMoney, CURRENCIES } from "./money";
import { refundPayment } from "./razorpay";
import { ConflictError, store, type Attempt, type Payment, type Registration } from "./store";

export type Fulfilment =
  | { kind: "test"; attempt: Attempt; token: string }
  | { kind: "registration"; registration: Registration }
  | { kind: "duplicate-refunded" };

const charged = (p: Payment) => formatMoney(p.amount_minor / 10 ** CURRENCIES[p.currency].exponent, p.currency);

export function trialLink(token: string) {
  return `${env.siteUrl}/api/trial/enter?t=${encodeURIComponent(token)}`;
}

/**
 * Called after a payment is confirmed — from the browser verify call OR the
 * webhook, whichever arrives first. Idempotent: the second caller gets the
 * same result and no second email.
 */
export async function fulfil(payment: Payment, razorpayPaymentId: string): Promise<Fulfilment> {
  const changed = await store.markPaid(payment.id, razorpayPaymentId);
  const p = changed ?? (await store.getPayment(payment.id))!;
  if (p.status !== "paid") throw new Error(`Payment ${p.id} is ${p.status}`);
  const user = (await store.getUser(p.user_id))!;
  const firstTime = !!changed;

  if (p.purpose === "test") {
    const attempt = await store.createAttempt({
      user_id: p.user_id,
      payment_id: p.id,
      expires_at: new Date(Date.now() + TOKEN_LIFETIME_MS).toISOString(),
    });
    const token = attemptToken(attempt.id);
    if (firstTime) {
      const block = testLinkBlock(trialLink(token), attempt.expires_at);
      await sendMail(
        receiptEmail({
          to: user.email,
          name: user.name,
          item: "Reasoning test — one attempt",
          amount: charged(p),
          paymentId: razorpayPaymentId,
          orderId: p.razorpay_order_id,
          paidAt: p.verified_at ?? new Date().toISOString(),
          extraHtml: block.html,
          extraText: block.text,
        }),
      );
    }
    return { kind: "test", attempt, token };
  }

  // Registration: re-check everything the checkout checked; money already moved,
  // so anything that no longer holds is refunded rather than silently kept.
  const existing = await store.getRegistrationByPayment(p.id);
  if (existing) return { kind: "registration", registration: existing };

  const attempt = p.attempt_id ? await store.getAttempt(p.attempt_id) : null;
  const email = (p.reg_email ?? user.email).toLowerCase();
  const name = p.reg_name ?? user.name;
  const qualified = attempt && attempt.user_id === p.user_id && attempt.status === "submitted" && (attempt.iq_score ?? 0) >= PASS_MARK;

  if (qualified) {
    for (let tries = 0; tries < 5; tries++) {
      try {
        const registration = await store.createRegistration({
          user_id: p.user_id,
          email,
          name,
          attempt_id: attempt.id,
          payment_id: p.id,
          participant_id: participantId(),
        });
        if (firstTime) {
          await sendMail(
            receiptEmail({
              to: email,
              name,
              item: "The Riddle — registration",
              amount: charged(p),
              paymentId: razorpayPaymentId,
              orderId: p.razorpay_order_id,
              paidAt: p.verified_at ?? new Date().toISOString(),
            }),
          );
          await sendMail(
            registrationEmail({ to: email, name, participantId: registration.participant_id, link: riddleLink(registration.participant_id) }),
          );
        }
        return { kind: "registration", registration };
      } catch (e) {
        if (!(e instanceof ConflictError)) throw e;
        // The verify call and the webhook raced: the other one already registered this payment.
        const mine = await store.getRegistrationByPayment(p.id);
        if (mine) return { kind: "registration", registration: mine };
        // A participant-id collision retries; an existing registration for this
        // person or email (from another payment) means this payment is a duplicate.
        const dup = (await store.getRegistrationByEmail(email)) ?? (await store.getRegistrationByUser(p.user_id));
        if (dup) break;
      }
    }
  }

  // Duplicate or no longer eligible: refund in full, automatically.
  const refund = await refundPayment(razorpayPaymentId, p.amount_minor, { reason: "duplicate or ineligible registration" });
  await store.createRefund({
    payment_id: p.id,
    razorpay_refund_id: refund.id,
    amount_minor: p.amount_minor,
    status: refund.status === "processed" ? "processed" : "pending",
    reason: "Automatic: duplicate or ineligible registration",
    initiated_by: "system",
  });
  if (refund.status === "processed") await store.markRefunded(p.id);
  return { kind: "duplicate-refunded" };
}

/**
 * Re-send the link to an attempt that is paid for but not finished. Used when
 * someone pays again by mistake, or asks at /resume. The link only ever goes
 * to the inbox, never to whoever typed the address.
 */
export async function resendTrialLink(user: { email: string; name: string }, attempt: Attempt): Promise<void> {
  const pay = await store.getPayment(attempt.payment_id);
  if (!pay) return;
  const block = testLinkBlock(trialLink(attemptToken(attempt.id)), attempt.expires_at);
  await sendMail(
    receiptEmail({
      to: user.email,
      name: user.name,
      item: "Reasoning test — one attempt (link re-sent)",
      amount: charged(pay),
      paymentId: pay.razorpay_payment_id ?? "—",
      orderId: pay.razorpay_order_id,
      paidAt: pay.verified_at ?? pay.created_at,
      extraHtml: block.html,
      extraText: block.text,
    }),
  );
}
