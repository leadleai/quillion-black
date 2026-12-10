import type { Metadata } from "next";
import Link from "next/link";
import { Decrypt } from "@/components/Decrypt";
import { visitorCurrency } from "@/lib/geo";
import { quote } from "@/lib/money";
import { ThresholdForm } from "./ThresholdForm";

export const metadata: Metadata = { title: "The Threshold — Quillion Black" };

export default async function Threshold() {
  const currency = await visitorCurrency();
  const [test, reg] = await Promise.all([quote("test", currency), quote("registration", currency)]);

  return (
    <section className="mx-auto w-full max-w-xl px-6 py-24 sm:py-28">
      <p className="font-mono text-[10px] uppercase tracking-[0.5em] text-ash">
        <Decrypt text="The Threshold" speed={60} />
      </p>
      <h1 className="mt-6 font-serif text-3xl font-light italic leading-snug text-bone sm:text-4xl">
        Before the door, the terms.
        <br />
        <span className="text-ash">We do not hide them.</span>
      </h1>

      <dl className="mt-14 space-y-7 font-mono text-[13px] leading-relaxed">
        <Fact label="The fee">
          <span className="text-lg text-bone">{test.display}</span>
          {test.approximate && (
            <span className="block text-ash">
              You will be charged exactly <span className="text-bone">{test.chargeDisplay}</span> (Indian rupees). The local figure is
              an estimate; your bank may convert it slightly differently.
            </span>
          )}
        </Fact>
        <Fact label="What it buys">
          One timed attempt at a <span className="text-bone">10-question reasoning test</span>, with{" "}
          <span className="text-bone">2 minutes</span> on the clock. One question per screen, no going back. Your score is shown the
          moment you finish.
        </Fact>
        <Fact label="The rule">
          A score of <span className="text-bone">90 or above</span> unlocks registration for <span className="text-bone">The Riddle</span>,
          which is coming soon. Registration costs <span className="text-bone">{reg.display}</span>
          {reg.approximate && <> (charged as {reg.chargeDisplay})</>}, paid only if you qualify and choose to.
        </Fact>
        <Fact label="Retakes">
          Allowed 24 hours after your previous attempt, at {test.display} each time.
        </Fact>
        <Fact label="Age">You must be 18 or older.</Fact>
      </dl>

      <ThresholdForm chargeDisplay={test.chargeDisplay} />

      <p className="mt-10 font-mono text-[11px] leading-relaxed text-ash">
        Payments are handled by Razorpay. Card, UPI and bank details go to them, never to us. See the{" "}
        <Link href="/refunds" className="underline decoration-blood underline-offset-4">
          Refund Policy
        </Link>{" "}
        and{" "}
        <Link href="/pricing" className="underline decoration-blood underline-offset-4">
          Pricing
        </Link>
        . Already paid?{" "}
        <Link href="/resume" className="underline decoration-blood underline-offset-4">
          Find your attempt
        </Link>
        .
      </p>
    </section>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 sm:grid-cols-[9rem_1fr] sm:gap-6">
      <dt className="text-[10px] uppercase tracking-[0.3em] text-ash sm:pt-1">{label}</dt>
      <dd className="text-bone/85">{children}</dd>
    </div>
  );
}
