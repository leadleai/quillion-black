import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CURRENCIES, formatMoney } from "@/lib/money";
import { store } from "@/lib/store";
import { heldAttempt } from "@/lib/trialAuth";

export const metadata: Metadata = { title: "Payment received — Quillion Black", robots: { index: false } };

const mask = (email: string) => {
  const [u, d] = email.split("@");
  return `${u.slice(0, 1)}${"•".repeat(Math.max(2, u.length - 1))}@${d}`;
};
const ist = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }) + " IST";

/** The receipt, shown once a test payment is verified. The clock has not started. */
export default async function Paid() {
  const attempt = await heldAttempt();
  if (!attempt || attempt.status !== "unused") redirect("/trial");
  const [payment, user] = await Promise.all([store.getPayment(attempt.payment_id), store.getUser(attempt.user_id)]);
  if (!payment || !user) redirect("/trial");

  const charged = formatMoney(payment.amount_minor / 10 ** CURRENCIES[payment.currency].exponent, payment.currency);
  const rows: Array<[string, string]> = [
    ["Item", "Reasoning test — one attempt"],
    ["Amount", charged],
    ["Payment ID", payment.razorpay_payment_id ?? "—"],
    ["Order ID", payment.razorpay_order_id],
    ["Paid", ist(payment.verified_at ?? payment.created_at)],
    ["Valid until", ist(attempt.expires_at)],
  ];

  return (
    <section className="mx-auto w-full max-w-lg px-6 py-24 sm:py-28">
      <p className="font-mono text-[10px] uppercase tracking-[0.5em] text-ash">Received</p>
      <h1 className="mt-6 font-serif text-3xl font-light italic leading-snug text-bone sm:text-4xl">
        The toll is paid.
        <br />
        <span className="text-ash">The door is yours.</span>
      </h1>

      <dl className="mt-12 divide-y divide-ash/15 border-y border-ash/15 font-mono text-[12px]">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-6 py-3">
            <dt className="text-ash">{k}</dt>
            <dd className="break-all text-right text-bone">{v}</dd>
          </div>
        ))}
      </dl>

      <p className="mt-8 font-mono text-[12px] leading-relaxed text-ash">
        A receipt and your private link have been sent to <span className="text-bone">{mask(user.email)}</span>. It is yours alone,
        and opens your attempt on any device.
      </p>

      <div className="mt-12 border-l-2 border-blood pl-5 font-mono text-[12px] leading-relaxed text-bone/85">
        <p>10 questions. 2 minutes. No way back.</p>
        <p className="mt-1 text-ash">The clock starts only when you begin, so you can begin now or later.</p>
      </div>

      <div className="mt-12 flex flex-col items-start gap-6 sm:flex-row sm:items-center sm:gap-10">
        <Link href="/trial" className="btn-ritual w-full sm:w-auto">Enter the trial</Link>
        <Link href="/" className="quiet-link font-mono text-[11px] uppercase tracking-[0.35em]">Not yet</Link>
      </div>
    </section>
  );
}
