import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentState } from "@/lib/attempts";
import { heldAttempt } from "@/lib/trialAuth";
import { TrialRunner } from "./TrialRunner";

export const metadata: Metadata = { title: "The Trial — Quillion Black", robots: { index: false } };

/** Reachable only with a token from a server-verified payment. */
export default async function Trial() {
  const attempt = await heldAttempt();

  if (!attempt) {
    return (
      <Quiet line="No attempt is waiting for you.">
        If you have paid, open the link in your receipt email, or{" "}
        <Link href="/resume" className="underline decoration-blood underline-offset-4">have it sent again</Link>. Otherwise, begin at{" "}
        <Link href="/threshold" className="underline decoration-blood underline-offset-4">the Threshold</Link>.
      </Quiet>
    );
  }
  if (attempt.status === "submitted") redirect(`/verdict/${attempt.id}`);
  if (attempt.status === "expired") {
    return <Quiet line="This attempt went unused for thirty days, and has closed.">Unused attempts can be refunded on request within 30 days of payment. See the Refund Policy.</Quiet>;
  }
  if (attempt.status === "void") {
    return <Quiet line="This attempt was refunded.">It can no longer be started.</Quiet>;
  }
  if (attempt.status === "unused") return <TrialRunner initial={{ phase: "door" }} />;

  const state = await currentState(attempt);
  if (state.phase === "done") redirect(`/verdict/${attempt.id}`);
  return <TrialRunner initial={state} />;
}

function Quiet({ line, children }: { line: string; children: React.ReactNode }) {
  return (
    <section className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-6 py-28 text-center">
      <p className="font-serif text-2xl italic text-bone">{line}</p>
      <p className="mt-6 font-mono text-[12px] leading-relaxed text-ash">{children}</p>
    </section>
  );
}
