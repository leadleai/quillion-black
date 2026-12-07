import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isAdmin } from "@/lib/admin";
import { fail, limit, parse } from "@/lib/http";
import { refundPayment } from "@/lib/razorpay";
import { applyRefundEffects } from "@/lib/refunds";
import { store } from "@/lib/store";

const Body = z.object({ paymentId: z.string().uuid(), reason: z.string().trim().max(200).optional() });

/** Full refund of one payment through Razorpay. Admin only. */
export async function POST(req: NextRequest) {
  if (!(await isAdmin())) return fail("Not signed in.", 401);
  const limited = await limit(req, "admin-refund", 30, 600);
  if (limited) return limited;
  const body = await parse(req, Body);
  if (!body) return fail("Bad request.");

  const p = await store.getPayment(body.paymentId);
  if (!p || p.status !== "paid" || !p.razorpay_payment_id) return fail("Only a paid payment can be refunded.", 409);

  try {
    const r = await refundPayment(p.razorpay_payment_id, p.amount_minor, { reason: body.reason ?? "admin refund" });
    await store.createRefund({
      payment_id: p.id,
      razorpay_refund_id: r.id,
      amount_minor: p.amount_minor,
      status: r.status === "processed" ? "processed" : "pending",
      reason: body.reason ?? null,
      initiated_by: "admin",
    });
    // Razorpay usually reports "pending" first; refund.processed (webhook) completes it.
    if (r.status === "processed") await applyRefundEffects(p);
    return NextResponse.json({ ok: true, status: r.status, refundId: r.id });
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Refund failed.", 502);
  }
}
