import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { RETAKE_MS } from "@/lib/attempts";
import { visitorCurrency } from "@/lib/geo";
import { quote } from "@/lib/money";
import { PASS_MARK } from "@/lib/questions/engine";
import { store } from "@/lib/store";
import { heldAttempt } from "@/lib/trialAuth";
import { Verdict } from "./Verdict";

export const metadata: Metadata = { title: "The Verdict — Quillion Black", robots: { index: false } };

/** Only the browser holding this attempt's token can read its verdict. */
export default async function VerdictPage({ params }: PageProps<"/verdict/[id]">) {
  const { id } = await params;
  const attempt = await heldAttempt();

  if (!attempt || attempt.id !== id) {
    return (
      <section className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-6 py-28 text-center">
        <p className="font-serif text-2xl italic text-bone">This verdict is not yours to read.</p>
        <p className="mt-6 font-mono text-[12px] text-ash">
          Verdicts open only on the device that took the trial. <Link href="/" className="underline decoration-blood underline-offset-4">Return.</Link>
        </p>
      </section>
    );
  }
  if (attempt.status !== "submitted") redirect("/trial");

  const user = (await store.getUser(attempt.user_id))!;
  const registration = await store.getRegistrationByUser(user.id);
  const reg = await quote("registration", await visitorCurrency());
  const iq = attempt.iq_score ?? 0;

  return (
    <Verdict
      attemptId={attempt.id}
      raw={attempt.raw_score ?? 0}
      total={attempt.plan?.length ?? 10}
      iq={iq}
      passed={iq >= PASS_MARK}
      retakeAt={new Date(new Date(attempt.submitted_at!).getTime() + RETAKE_MS).toISOString()}
      name={user.name}
      email={user.email}
      registeredAs={registration?.status === "active" ? registration.participant_id : null}
      price={{ display: reg.display, charge: reg.chargeDisplay, approximate: reg.approximate }}
    />
  );
}
