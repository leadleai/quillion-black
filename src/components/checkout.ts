"use client";

/**
 * Browser side of payment. The server creates the order; this opens
 * Razorpay's real Checkout (or, only in keyless development, the local
 * sandbox page), then hands the result to /payment/verifying, which asks
 * the server to verify it.
 *
 * Navigation goes through the app router (`go`), so the ambient hum keeps
 * playing from page to page.
 */
type Order = {
  ok: true;
  simulated: boolean;
  keyId: string;
  orderId: string;
  amount: number;
  currency: string;
  chargeDisplay: string;
  description: string;
  prefill: { name: string; email: string };
};
export type CheckoutError = { ok: false; error: string; code?: string; until?: string };
export type Go = (path: string) => void;
export type PaymentResult = { orderId: string; paymentId: string; signature: string };

type RazorpayResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RazorpayCtor = new (opts: Record<string, unknown>) => { open(): void; on(evt: string, cb: () => void): void };

const PENDING_KEY = "qb_pending_payment";

function loadScript(): Promise<RazorpayCtor> {
  const w = window as unknown as { Razorpay?: RazorpayCtor };
  if (w.Razorpay) return Promise.resolve(w.Razorpay);
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => (w.Razorpay ? resolve(w.Razorpay) : reject(new Error("Checkout unavailable")));
    s.onerror = () => reject(new Error("Checkout could not load. Check your connection and try again."));
    document.head.appendChild(s);
  });
}

export async function postJson<T>(url: string, body: unknown = {}): Promise<T> {
  try {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return (await res.json()) as T;
  } catch {
    return { ok: false, error: "The connection was lost. Try again." } as T;
  }
}

/** Hand a completed payment to the verifying screen. */
export function handOff(result: PaymentResult, go: Go) {
  window.sessionStorage.setItem(PENDING_KEY, JSON.stringify(result));
  go("/payment/verifying");
}

/** Read (and clear) the payment waiting to be verified. */
export function takePending(): PaymentResult | null {
  const raw = window.sessionStorage.getItem(PENDING_KEY);
  window.sessionStorage.removeItem(PENDING_KEY);
  try {
    return raw ? (JSON.parse(raw) as PaymentResult) : null;
  } catch {
    return null;
  }
}

/** Returns an error to show, or moves on (to checkout, the sandbox, or a result page). */
export async function checkout(body: Record<string, unknown>, go: Go, onDismiss: () => void): Promise<CheckoutError | null> {
  const order = await postJson<Order | CheckoutError>("/api/checkout", body);
  if (!order.ok) return order;

  if (order.simulated) {
    const q = new URLSearchParams({ order: order.orderId, amount: order.chargeDisplay, item: order.description });
    go(`/dev/checkout?${q}`);
    return null;
  }

  try {
    const Razorpay = await loadScript();
    const rzp = new Razorpay({
      key: order.keyId,
      order_id: order.orderId,
      amount: order.amount,
      currency: order.currency,
      name: "Quillion Black",
      description: order.description,
      prefill: order.prefill,
      theme: { color: "#8B0000", backdrop_color: "#000000" },
      handler: (r: RazorpayResponse) =>
        handOff({ orderId: r.razorpay_order_id, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature }, go),
      modal: { ondismiss: onDismiss, confirm_close: true },
    });
    rzp.on("payment.failed", () => go("/payment/failed"));
    rzp.open();
    return null;
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Checkout could not open." };
  }
}
