"use client";

/**
 * Browser side of payment. The server creates the order; this opens
 * Razorpay's real Checkout (or, only in keyless development, the local
 * simulator), then hands the result back to the server to verify.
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

type RazorpayResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RazorpayCtor = new (opts: Record<string, unknown>) => { open(): void; on(evt: string, cb: () => void): void };

function loadScript(): Promise<RazorpayCtor> {
  const w = window as unknown as { Razorpay?: RazorpayCtor };
  if (w.Razorpay) return Promise.resolve(w.Razorpay);
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => (w.Razorpay ? resolve(w.Razorpay) : reject(new Error("Checkout unavailable")));
    s.onerror = () => reject(new Error("Checkout could not load"));
    document.head.appendChild(s);
  });
}

async function post<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return (await res.json().catch(() => ({ ok: false, error: "Something went wrong." }))) as T;
}

export async function verifyAndGo(r: { orderId: string; paymentId: string; signature: string }) {
  const out = await post<{ ok: boolean; next?: string }>("/api/payments/verify", r);
  window.location.assign(out.next ?? (out.ok ? "/trial" : "/payment/failed"));
}

/** Returns an error to show, or navigates away on success/failure. */
export async function checkout(body: Record<string, unknown>, onDismiss: () => void): Promise<CheckoutError | null> {
  const order = await post<Order | CheckoutError>("/api/checkout", body);
  if (!order.ok) return order;

  if (order.simulated) {
    const q = new URLSearchParams({ order: order.orderId, amount: order.chargeDisplay, item: order.description });
    window.location.assign(`/dev/checkout?${q}`);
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
        void verifyAndGo({ orderId: r.razorpay_order_id, paymentId: r.razorpay_payment_id, signature: r.razorpay_signature }),
      modal: { ondismiss: onDismiss, confirm_close: true },
    });
    rzp.on("payment.failed", () => window.location.assign("/payment/failed"));
    rzp.open();
    return null;
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Checkout could not open." };
  }
}
