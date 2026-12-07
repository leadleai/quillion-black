import type { Metadata } from "next";
import Link from "next/link";
import { Prose } from "@/components/Prose";
import { visitorCurrency } from "@/lib/geo";
import { quote } from "@/lib/money";

export const metadata: Metadata = { title: "Pricing — Quillion Black" };

export default async function Pricing() {
  const currency = await visitorCurrency();
  const [test, reg] = await Promise.all([quote("test", currency), quote("registration", currency)]);
  const local = test.localCurrency !== "INR";

  return (
    <Prose title="Pricing" epigraph="What it costs, plainly.">
      <table>
        <thead>
          <tr>
            <th>Item</th>
            <th>Price (INR)</th>
            {local && <th>In {test.localCurrency}</th>}
            <th>Who pays</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Reasoning test — one attempt (10 questions, 2 minutes)</td>
            <td>₹99</td>
            {local && <td className="whitespace-nowrap">{test.display}</td>}
            <td>Anyone 18+. Per attempt; retakes allowed 24 hours after the previous attempt.</td>
          </tr>
          <tr>
            <td>The Riddle — registration</td>
            <td>₹399</td>
            {local && <td className="whitespace-nowrap">{reg.display}</td>}
            <td>Only those who score 90 or above. One per person and email.</td>
          </tr>
        </tbody>
      </table>

      <h2>Your currency</h2>
      {test.approximate ? (
        <p>
          Prices are set in Indian rupees. The {test.localCurrency} figures are shown for convenience, converted at a daily exchange rate
          and rounded; they are marked with &ldquo;≈&rdquo;. You are charged the exact rupee amount, which is shown again before you pay.
          Your bank may apply its own conversion rate or fee.
        </p>
      ) : local ? (
        <p>
          Prices are set in Indian rupees and shown here in {test.localCurrency}, converted at a daily exchange rate and rounded. The{" "}
          {test.localCurrency} price you see is the amount you are charged.
        </p>
      ) : (
        <p>
          Prices are set in Indian rupees. Visitors elsewhere see a converted local price; you can choose a currency in the footer of any
          page.
        </p>
      )}

      <h2>No hidden fees</h2>
      <p>
        There are no subscriptions, no automatic renewals and no extra charges from us. You pay only for what is listed above, and only
        when you choose to. Payments are processed by Razorpay.
      </p>
      <p>
        Refunds are explained in the <Link href="/refunds">Refund Policy</Link>.
      </p>
    </Prose>
  );
}
