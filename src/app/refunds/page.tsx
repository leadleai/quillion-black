import type { Metadata } from "next";
import Link from "next/link";
import { Prose } from "@/components/Prose";

export const metadata: Metadata = { title: "Refund Policy — Quillion Black" };

export default function Refunds() {
  return (
    <Prose title="Refund Policy" updated="7 December 2026">
      <h2>Test fee (₹99)</h2>
      <ul>
        <li>Non-refundable once the test has been started.</li>
        <li>
          Refunded in full if your payment went through but the test could not be started because of a technical fault on our side. Ask
          within 7 days.
        </li>
        <li>A paid attempt you have not started can be refunded on request within 30 days of payment.</li>
      </ul>

      <h2>Registration fee (₹399)</h2>
      <ul>
        <li>Refunded in full on request, any time before The Riddle begins.</li>
        <li>
          Refunded in full automatically if The Riddle is cancelled, or if it does not launch within 6 months of your registration date.
        </li>
      </ul>

      <h2>Duplicate or failed payments</h2>
      <p>
        If you were charged twice, or money was deducted for a payment that failed, it is refunded in full. Most failed payments are
        reversed automatically by the bank or Razorpay.
      </p>

      <h2>How refunds are paid</h2>
      <p>
        Refunds go back to the original payment method through Razorpay, usually within 5–7 working days of being approved. The exact
        timing depends on your bank.
      </p>

      <h2>How to ask</h2>
      <p>
        Email the support address on our <Link href="/contact">Contact page</Link> with the email address you used and the payment ID from
        your receipt.
      </p>
    </Prose>
  );
}
