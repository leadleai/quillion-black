import type { Metadata } from "next";
import Link from "next/link";
import { Prose } from "@/components/Prose";

export const metadata: Metadata = { title: "About — Quillion Black" };

export default function About() {
  return (
    <Prose title="About" epigraph="Some doors are only doors. This one is a question.">
      <p>
        <strong>Quillion Black is an online, paid reasoning test</strong>, and the way in to an upcoming riddle challenge called{" "}
        <strong>The Riddle</strong>.
      </p>
      <p>
        The test is short: ten questions, two minutes, one attempt at a time. It covers patterns and matrices, number sequences, logic,
        verbal analogies and spatial reasoning. Your score is shown the moment you finish.
      </p>
      <p>
        Those who score <strong>90 or above</strong> may register for The Riddle, a game of skill that has not yet begun. Registration is
        optional, paid separately, and fully refundable until The Riddle starts.
      </p>
      <p>
        It is a challenge, made for entertainment. It is not a clinical, certified or official IQ assessment, and it makes no claim about
        anyone&apos;s intelligence beyond how they did on one short test on one day.
      </p>
      <p>
        Prices are on the <Link href="/pricing">Pricing</Link> page; the rules are in the <Link href="/terms">Terms</Link>. Who runs it, and how
        to reach them, is on the <Link href="/contact">Contact</Link> page.
      </p>
      <p className="text-ash">That is all there is to say here. The rest is for you to find.</p>
    </Prose>
  );
}
