"use client";

import Link from "next/link";

/** Shown if a page fails. Calm, and honest about money. */
export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-6 py-28 text-center">
      <p className="font-serif text-2xl font-light italic text-bone">Something faltered in the dark.</p>
      <p className="mt-6 font-mono text-[12px] leading-relaxed text-ash">
        It was our fault, not yours. If you were paying and the payment went through, nothing is lost: your receipt and link are
        sent by email. If not, see the Refund Policy, or write to us.
      </p>
      <div className="mt-12 flex justify-center gap-10 font-mono text-[11px] uppercase tracking-[0.35em]">
        <button onClick={reset} className="quiet-link cursor-pointer uppercase">Try again</button>
        <Link href="/contact" className="quiet-link">Contact</Link>
      </div>
    </section>
  );
}
