import { NextResponse, type NextRequest } from "next/server";
import { fulfil } from "@/lib/fulfil";
import { verifyWebhookSignature } from "@/lib/razorpay";
import { applyRefundEffects } from "@/lib/refunds";
import { store } from "@/lib/store";

type Entity = { id: string; order_id?: string; payment_id?: string; amount: number; currency?: string; status: string };
type Event = { event: string; payload: { payment?: { entity: Entity }; refund?: { entity: Entity } } };

/**
 * Razorpay webhooks — the backstop when a browser closes before verifying.
 * Configure in the Razorpay dashboard with events:
 *   payment.captured, payment.failed, refund.processed
 * Every request is signature-checked with RAZORPAY_WEBHOOK_SECRET. Handling
 * is idempotent (Razorpay may deliver an event more than once), and each
 * event id is logged once it has been handled.
 */
export async function POST(req: NextRequest) {
  const raw = await req.text();
  if (!verifyWebhookSignature(raw, req.headers.get("x-razorpay-signature"))) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  let evt: Event;
  try {
    evt = JSON.parse(raw) as Event;
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  try {
    const pay = evt.payload.payment?.entity;
    if (evt.event === "payment.captured" && pay?.order_id) {
      const p = await store.getPaymentByOrder(pay.order_id);
      if (p && pay.amount === p.amount_minor && pay.currency === p.currency) await fulfil(p, pay.id);
    }

    if (evt.event === "payment.failed" && pay?.order_id) {
      const p = await store.getPaymentByOrder(pay.order_id);
      if (p) await store.markFailed(p.id, pay.id);
    }

    const ref = evt.payload.refund?.entity;
    if (evt.event === "refund.processed" && ref?.payment_id) {
      const p = await store.getPaymentByRazorpayId(ref.payment_id);
      if (p) {
        await store.upsertRefundByRazorpayId({
          payment_id: p.id,
          razorpay_refund_id: ref.id,
          amount_minor: ref.amount,
          status: "processed",
          reason: null,
          initiated_by: "webhook",
          processed_at: new Date().toISOString(),
        });
        if (ref.amount >= p.amount_minor) await applyRefundEffects(p);
      }
    }
  } catch (e) {
    console.error("webhook handling failed", evt.event, e);
    return NextResponse.json({ ok: false }, { status: 500 }); // Razorpay will retry
  }

  const eventId = req.headers.get("x-razorpay-event-id");
  if (eventId) await store.rememberEvent(eventId, evt.event);
  return NextResponse.json({ ok: true });
}
