"use client";

import { useState } from "react";
import { verifyAndGo } from "@/components/checkout";

export function SimulatorButtons({ orderId }: { orderId: string }) {
  const [busy, setBusy] = useState(false);
  const pay = async () => {
    setBusy(true);
    const res = await fetch("/api/dev/simulate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId }) });
    const r = (await res.json()) as { ok: boolean; orderId: string; paymentId: string; signature: string };
    if (!r.ok) return window.location.assign("/payment/failed");
    await verifyAndGo(r);
  };
  return (
    <div className="mt-8 flex flex-col gap-3">
      <button onClick={pay} disabled={busy} className="btn-ritual">{busy ? "Verifying…" : "Simulate successful payment"}</button>
      <button onClick={() => window.location.assign("/payment/failed")} disabled={busy} className="btn-ritual">Simulate failed payment</button>
    </div>
  );
}
