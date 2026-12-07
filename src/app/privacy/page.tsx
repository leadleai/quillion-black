import type { Metadata } from "next";
import Link from "next/link";
import { Prose } from "@/components/Prose";

export const metadata: Metadata = { title: "Privacy Policy — Quillion Black" };

export default function Privacy() {
  return (
    <Prose title="Privacy Policy" updated="7 December 2026">
      <p>
        This policy explains what personal data Quillion Black collects and how it is handled, in line with India&apos;s Digital Personal
        Data Protection Act, 2023. The data fiduciary is the operator named on our <Link href="/contact">Contact page</Link>.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>Your name and email address.</li>
        <li>Your test answers and scores.</li>
        <li>Payment reference IDs (Razorpay order, payment and refund IDs) and the amount paid.</li>
        <li>Your approximate country, used only to show prices in your currency.</li>
      </ul>

      <h2>What we never see</h2>
      <p>
        Card, UPI and bank details are handled entirely by Razorpay. We never see or store them.
      </p>

      <h2>How we use it</h2>
      <ul>
        <li>To run the test and show your score.</li>
        <li>To register you for The Riddle, if you qualify and choose to.</li>
        <li>To send receipts, your participant ID and updates about The Riddle.</li>
      </ul>
      <p>We do not sell your data, and we do not share it with advertisers.</p>
      <p>
        To provide the service we rely on a small number of processors: Razorpay (payments), Supabase (database), Resend (email) and
        Vercel (hosting). They process data only on our behalf.
      </p>

      <h2>How long we keep it</h2>
      <p>Until 12 months after The Riddle ends. Then it is deleted, except where the law requires us to keep payment records longer.</p>

      <h2>Your rights</h2>
      <p>
        You can ask to see, correct or delete your data, or withdraw your consent, by emailing the support address on our{" "}
        <Link href="/contact">Contact page</Link>. Grievances are answered within 7 days. If you are not satisfied, you may approach the
        Data Protection Board of India.
      </p>

      <h2>Cookies</h2>
      <p>
        We use only essential cookies: one that keeps your paid attempt linked to your device, one that remembers a currency you picked,
        and, for staff, a sign-in cookie. There are no advertising or tracking cookies, and no third-party analytics.
      </p>
    </Prose>
  );
}
