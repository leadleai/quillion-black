"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { postJson, takePending } from "@/components/checkout";

const LINES = ["> payment received by the gateway", "> checking the seal", "> asking the gateway to confirm", "> recording"];
const MIN_MS = 2600;

/**
 * Shown between checkout and the result while the server verifies the
 * payment: signature first, then Razorpay's own confirmation.
 * Nothing unlocks until that answer comes back.
 */
export function Verifying() {
  const router = useRouter();
  const started = useRef(false);
  const [shown, setShown] = useState(1);
  const [lost, setLost] = useState(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const pending = takePending();
    if (!pending) {
      queueMicrotask(() => setLost(true));
      return;
    }
    const t0 = Date.now();
    const tick = window.setInterval(() => setShown((n) => Math.min(LINES.length, n + 1)), 620);
    void postJson<{ ok: boolean; next?: string }>("/api/payments/verify", pending).then((r) => {
      const wait = Math.max(0, MIN_MS - (Date.now() - t0));
      window.setTimeout(() => {
        window.clearInterval(tick);
        router.replace(r.next ?? (r.ok ? "/paid" : "/payment/failed"));
      }, wait);
    });
    return () => window.clearInterval(tick);
  }, [router]);

  if (lost) {
    return (
      <section className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-6 py-28 text-center">
        <p className="font-serif text-2xl italic text-bone">There is nothing here to verify.</p>
        <p className="mt-6 font-mono text-[12px] leading-relaxed text-ash">
          If you have just paid, your receipt and link are on their way to your email.{" "}
          <Link href="/resume" className="underline decoration-blood underline-offset-4">Find your attempt</Link>.
        </p>
      </section>
    );
  }

  return (
    <section className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-28" aria-live="polite">
      <div className="font-mono text-[12px] leading-loose text-ash">
        {LINES.slice(0, shown).map((l, i) => (
          <p key={l} className={i === shown - 1 ? "text-bone" : ""}>
            {l}
            {i === shown - 1 && <span className="cursor ml-2" style={{ height: "0.9em", width: "0.5em" }} />}
          </p>
        ))}
      </div>
      <p className="mt-10 font-mono text-[10px] uppercase tracking-[0.3em] text-ash">Do not close this page.</p>
    </section>
  );
}
