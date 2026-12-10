"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { checkout } from "@/components/checkout";

/** Name and email only, two honest checkboxes, then payment. */
export function ThresholdForm({ chargeDisplay }: { chargeDisplay: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    const err = await checkout(
      {
        purpose: "test",
        name: String(f.get("name") ?? ""),
        email: String(f.get("email") ?? ""),
        adult: f.get("adult") === "on",
        agree: f.get("agree") === "on",
      },
      router.push,
      () => setBusy(false),
    );
    if (err) {
      setBusy(false);
      setError(
        err.code === "wait" && err.until
          ? `Not yet. Your next attempt opens ${new Date(err.until).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}.`
          : err.error,
      );
    }
  };

  return (
    <form onSubmit={submit} className="mt-16 space-y-8 border-t border-ash/20 pt-12">
      <div>
        <label htmlFor="name" className="font-mono text-[10px] uppercase tracking-[0.3em] text-ash">
          Name
        </label>
        <input id="name" name="name" required maxLength={80} autoComplete="name" className="field" placeholder="As you wish to be known" />
      </div>
      <div>
        <label htmlFor="email" className="font-mono text-[10px] uppercase tracking-[0.3em] text-ash">
          Email
        </label>
        <input id="email" name="email" type="email" required maxLength={200} autoComplete="email" className="field" placeholder="Where your receipt and link will go" />
      </div>

      <label className="flex gap-3 font-mono text-[12px] leading-relaxed text-bone/85">
        <input type="checkbox" name="adult" required className="check" />
        <span>I am 18 or older.</span>
      </label>
      <label className="flex gap-3 font-mono text-[12px] leading-relaxed text-bone/85">
        <input type="checkbox" name="agree" required className="check" />
        <span>
          I agree to the{" "}
          <Link href="/terms" target="_blank" className="underline decoration-blood underline-offset-4">
            Terms
          </Link>{" "}
          and{" "}
          <Link href="/refunds" target="_blank" className="underline decoration-blood underline-offset-4">
            Refund Policy
          </Link>
          .
        </span>
      </label>

      {error && (
        <p role="alert" className="border-l-2 border-blood pl-4 font-mono text-[12px] leading-relaxed text-bone">
          {error}
        </p>
      )}

      <button type="submit" disabled={busy} className="btn-ritual w-full sm:w-auto">
        {busy ? "Opening the gate…" : `Pay ${chargeDisplay} and continue`}
      </button>
    </form>
  );
}
