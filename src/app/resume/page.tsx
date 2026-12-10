import type { Metadata } from "next";
import { ResumeForm } from "./ResumeForm";

export const metadata: Metadata = { title: "Find your attempt — Quillion Black" };

export default function Resume() {
  return (
    <section className="mx-auto w-full max-w-lg px-6 py-24 sm:py-28">
      <p className="font-mono text-[10px] uppercase tracking-[0.5em] text-ash">Return</p>
      <h1 className="mt-6 font-serif text-3xl font-light italic leading-snug text-bone">Lost your way back?</h1>
      <p className="mt-6 font-mono text-[12px] leading-relaxed text-ash">
        If you paid and have not finished your attempt, enter the email you paid with. Your private link will be sent there again.
      </p>
      <ResumeForm />
    </section>
  );
}
