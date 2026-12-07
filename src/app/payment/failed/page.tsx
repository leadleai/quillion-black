import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Payment not completed — Quillion Black", robots: { index: false } };

/** Calm, plain, and clear about money. */
export default async function PaymentFailed({ searchParams }: PageProps<"/payment/failed">) {
  const duplicate = (await searchParams).reason === "duplicate";
  return (
    <section className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-6 py-28">
      <p className="font-serif text-3xl font-light italic text-bone">{duplicate ? "Already sealed." : "The payment did not go through."}</p>
      <div className="mt-8 space-y-4 font-mono text-[13px] leading-relaxed text-bone/85">
        {duplicate ? (
          <p>You were already registered, so this second payment is being refunded in full, automatically, to the original payment method.</p>
        ) : (
          <>
            <p>Nothing has been unlocked, and you can try again whenever you like.</p>
            <p>
              <strong className="font-normal text-bone">If money was deducted</strong>, it will be refunded automatically to your original
              payment method, usually within 5–7 working days. If it is not, write to us from the{" "}
              <Link href="/contact" className="underline decoration-blood underline-offset-4">Contact page</Link> with your email and the
              payment ID from your bank or UPI app, and we will sort it out.
            </p>
          </>
        )}
      </div>
      <div className="mt-12 flex gap-8 font-mono text-[11px] uppercase tracking-[0.35em]">
        {!duplicate && <Link href="/threshold" className="quiet-link">Try again</Link>}
        <Link href="/refunds" className="quiet-link">Refund policy</Link>
      </div>
    </section>
  );
}
