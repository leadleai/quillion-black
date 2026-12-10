"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { handOff, postJson, type PaymentResult } from "@/components/checkout";

const METHODS = ["UPI", "Card", "Netbanking", "Wallet"] as const;

/**
 * The stand-in for Razorpay Checkout while Razorpay is not connected.
 * It collects nothing. "Pay" asks the server to sign a sandbox payment,
 * which then goes through the same verification as a real one.
 */
export function Sandbox({ orderId, amount, item }: { orderId: string; amount: string; item: string }) {
  const router = useRouter();
  const [method, setMethod] = useState<(typeof METHODS)[number]>("UPI");
  const [busy, setBusy] = useState(false);

  const pay = async () => {
    setBusy(true);
    const r = await postJson<{ ok: boolean } & PaymentResult>("/api/dev/simulate", { orderId });
    if (!r.ok) return router.replace("/payment/failed");
    // A beat, like a real gateway.
    window.setTimeout(() => handOff(r, router.replace), 900);
  };

  return (
    <section className="flex flex-1 items-center justify-center px-4 py-20">
      <div className="w-full max-w-sm border border-ash/30 bg-black/80">
        <div className="flex items-center justify-between border-b border-ash/20 px-5 py-4">
          <span className="font-mono text-[10px] uppercase tracking-[0.4em] text-bone">Quillion Black</span>
          <span className="border border-blood/70 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.2em] text-blood">Sandbox</span>
        </div>

        <div className="px-5 py-6">
          <p className="font-mono text-[11px] text-ash">{item}</p>
          <p className="mt-2 font-mono text-3xl font-light text-bone">{amount}</p>

          <fieldset className="mt-8">
            <legend className="font-mono text-[10px] uppercase tracking-[0.3em] text-ash">Pay with</legend>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {METHODS.map((m) => (
                <label
                  key={m}
                  className={`cursor-pointer border px-3 py-3 text-center font-mono text-[12px] transition-colors ${method === m ? "border-blood bg-blood/10 text-bone" : "border-ash/25 text-ash hover:border-ash/60"}`}
                >
                  <input type="radio" name="method" value={m} checked={method === m} onChange={() => setMethod(m)} className="sr-only" />
                  {m}
                </label>
              ))}
            </div>
          </fieldset>

          <button onClick={pay} disabled={busy || !orderId} className="btn-ritual mt-8 w-full">
            {busy ? "Processing…" : `Pay ${amount}`}
          </button>
          <button
            onClick={() => router.replace("/payment/failed")}
            disabled={busy}
            className="mt-4 w-full cursor-pointer font-mono text-[10px] uppercase tracking-[0.3em] text-ash hover:text-bone"
          >
            Decline payment (test a failure)
          </button>
        </div>

        <p className="border-t border-ash/20 px-5 py-4 font-mono text-[10px] leading-relaxed text-ash">
          Razorpay is not connected yet, so this sandbox takes its place. No money moves and no details are collected. Once Razorpay
          keys are added, the real Razorpay Checkout opens here instead.
        </p>
      </div>
    </section>
  );
}
