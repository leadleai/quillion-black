import type { Metadata } from "next";
import Link from "next/link";
import { siteConfig } from "@site";
import { Prose } from "@/components/Prose";

export const metadata: Metadata = { title: "Terms & Conditions — Quillion Black" };

export default function Terms() {
  const city = siteConfig.jurisdictionCity;
  return (
    <Prose title="Terms & Conditions" updated="7 December 2026">
      <p>
        These terms apply when you use this website, take the reasoning test, or register for The Riddle. By paying for either, you agree
        to them.
      </p>

      <h2>1. Who we are</h2>
      <p>
        Quillion Black is run by the operator named on our <Link href="/contact">Contact page</Link> (&ldquo;we&rdquo;, &ldquo;us&rdquo;).
      </p>

      <h2>2. Who may take part</h2>
      <p>You must be 18 or older to pay for the test, take it, or register for The Riddle.</p>

      <h2>3. What the test is</h2>
      <p>
        The test is a reasoning challenge for entertainment. It is <strong>not</strong> a clinical, certified or official IQ assessment
        and must not be relied on for any educational, medical, employment or other decision.
      </p>
      <p>
        Each attempt has 10 questions chosen at random from a fixed pool, with 2 minutes in total. Your score is calculated on our server
        with a fixed formula: <strong>score = 100 + 15 × (correct answers − 6) ÷ 1.75</strong>, rounded to the nearest whole number and
        kept between 55 and 145. For example, 5 correct answers give 91 and 4 give 83. The figures 6 and 1.75 are design constants, not
        measured population norms.
      </p>

      <h2>4. The Riddle</h2>
      <p>
        The Riddle is a game of skill only. There is no element of chance in it. Any prizes or rewards will be announced separately, with
        their own terms.
      </p>
      <p>
        We may change the launch date of The Riddle. If we do, registered participants will be told by email.
      </p>

      <h2>5. Fees</h2>
      <ul>
        <li>The test fee is ₹99 per attempt. A new attempt may be bought 24 hours after the previous attempt was finished.</li>
        <li>The registration fee is ₹399, one registration per person and per email address.</li>
        <li>Prices shown in other currencies are explained on the <Link href="/pricing">Pricing</Link> page.</li>
        <li>A paid attempt can be used once, and expires 30 days after payment if it has not been started.</li>
      </ul>

      <h2>6. Eligibility and scores</h2>
      <p>
        Registration for The Riddle is open only to people whose own attempt scored 90 or above. Scores are final.
      </p>

      <h2>7. Fair play</h2>
      <p>
        Cheating, automation or bots, sharing questions or answers, or using more than one account or identity may lead to
        disqualification from the test and The Riddle, without refund.
      </p>

      <h2>8. Refunds</h2>
      <p>
        Refunds are governed by the <Link href="/refunds">Refund Policy</Link>, which forms part of these terms.
      </p>

      <h2>9. Liability</h2>
      <p>
        We provide the site with care but cannot promise it will always be available or error-free. Where a technical fault on our side
        stops you using what you paid for, the Refund Policy applies. Nothing in these terms limits rights you have under Indian consumer
        law that cannot be limited.
      </p>

      <h2>10. Changes</h2>
      <p>We may update these terms. The version that applies is the one published when you paid.</p>

      <h2>11. Law and jurisdiction</h2>
      <p>
        These terms are governed by the laws of India.
        {city ? <> The courts of {city} have jurisdiction over any dispute.</> : <> Disputes are subject to the jurisdiction of the courts named by the operator on our Contact page.</>}
      </p>
    </Prose>
  );
}
