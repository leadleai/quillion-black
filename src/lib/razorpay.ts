import "server-only";
import { devFallback, env } from "./env";
import { hmacHex, randomId, safeEqual } from "./crypto";

/**
 * Razorpay over its REST API (Orders, Payments, Refunds) — no SDK needed.
 * Orders are only ever created here, on the server.
 *
 * Without keys in `next dev`, orders are simulated (ids start with
 * `order_DEV`) and the browser is sent to /dev/checkout instead of
 * Checkout.js. The signature check below runs either way.
 */
const API = "https://api.razorpay.com/v1";
const DEV_SECRET = "dev-razorpay-secret";
const secret = () => (devFallback.payments ? DEV_SECRET : env.razorpay.keySecret);

async function call<T>(method: "GET" | "POST", path: string, body?: unknown): Promise<T> {
  const auth = Buffer.from(`${env.razorpay.keyId}:${env.razorpay.keySecret}`).toString("base64");
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const json = (await res.json().catch(() => ({}))) as T & { error?: { description?: string } };
  if (!res.ok) throw new Error(`Razorpay ${path}: ${json.error?.description ?? res.status}`);
  return json;
}

export type RzpOrder = { id: string; amount: number; currency: string };
export type RzpPayment = { id: string; order_id: string; amount: number; currency: string; status: string };
export type RzpRefund = { id: string; payment_id: string; amount: number; status: string };

export const simulated = () => devFallback.payments;
export const publicKeyId = () => (devFallback.payments ? "rzp_dev_simulated" : env.razorpay.keyId);

export async function createOrder(input: {
  amountMinor: number;
  currency: string;
  receipt: string;
  notes: Record<string, string>;
}): Promise<RzpOrder> {
  if (devFallback.payments) return { id: `order_DEV${randomId(7)}`, amount: input.amountMinor, currency: input.currency };
  return call<RzpOrder>("POST", "/orders", {
    amount: input.amountMinor,
    currency: input.currency,
    receipt: input.receipt.slice(0, 40),
    notes: input.notes,
  });
}

/** HMAC-SHA256 of "order_id|payment_id" with the key secret, compared in constant time. */
export function verifyCheckoutSignature(orderId: string, paymentId: string, signature: string): boolean {
  return safeEqual(hmacHex(secret(), `${orderId}|${paymentId}`), signature);
}

/** Webhook body signature, with the webhook secret. */
export function verifyWebhookSignature(rawBody: string, signature: string | null): boolean {
  if (!signature || !env.razorpay.webhookSecret) return false;
  return safeEqual(hmacHex(env.razorpay.webhookSecret, rawBody), signature);
}

/**
 * Confirm with Razorpay that the payment really is for this order, for this
 * amount, and captured (capturing it now if it is only authorised).
 */
export async function confirmPayment(paymentId: string, orderId: string, amountMinor: number, currency: string): Promise<boolean> {
  if (devFallback.payments) return paymentId.startsWith("pay_DEV") && orderId.startsWith("order_DEV");
  let p = await call<RzpPayment>("GET", `/payments/${encodeURIComponent(paymentId)}`);
  if (p.order_id !== orderId || p.amount !== amountMinor || p.currency !== currency) return false;
  if (p.status === "authorized") {
    p = await call<RzpPayment>("POST", `/payments/${encodeURIComponent(paymentId)}/capture`, { amount: amountMinor, currency });
  }
  return p.status === "captured";
}

export async function refundPayment(paymentId: string, amountMinor: number, notes: Record<string, string>): Promise<RzpRefund> {
  if (devFallback.payments) return { id: `rfnd_DEV${randomId(7)}`, payment_id: paymentId, amount: amountMinor, status: "processed" };
  return call<RzpRefund>("POST", `/payments/${encodeURIComponent(paymentId)}/refund`, {
    amount: amountMinor,
    speed: "normal",
    notes,
  });
}

/** Dev simulator only: produce the fields Checkout.js would hand back. */
export function simulateSuccess(orderId: string) {
  if (!devFallback.payments) throw new Error("Simulator is disabled");
  const paymentId = `pay_DEV${randomId(7)}`;
  return { orderId, paymentId, signature: hmacHex(DEV_SECRET, `${orderId}|${paymentId}`) };
}
