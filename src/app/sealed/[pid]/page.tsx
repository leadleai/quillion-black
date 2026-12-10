import type { Metadata } from "next";
import Link from "next/link";
import { Decrypt } from "@/components/Decrypt";
import { riddleAccess } from "@/lib/riddle/access";
import { opensAt } from "@/lib/riddle/content";
import { store } from "@/lib/store";
import { istDate } from "../../riddle/when";

export const metadata: Metadata = { title: "Sealed — Quillion Black", robots: { index: false } };

const mask = (email: string) => {
  const [u, d] = email.split("@");
  return `${u.slice(0, 1)}${"•".repeat(Math.max(2, u.length - 1))}@${d}`;
};

export default async function Sealed({ params }: PageProps<"/sealed/[pid]">) {
  const pid = decodeURIComponent((await params).pid);
  const reg = await store.getRegistrationByParticipant(pid);
  const holder = reg ? (await riddleAccess())?.participant_id === reg.participant_id : false;
  const start = opensAt("start");

  if (!reg) {
    return (
      <section className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-6 py-28 text-center">
        <p className="font-serif text-2xl italic text-bone">No such mark exists.</p>
      </section>
    );
  }

  return (
    <section className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center px-6 py-28 text-center">
      <p className="font-mono text-[10px] uppercase tracking-[0.5em] text-ash">Participant</p>
      <p className="mt-6 font-mono text-3xl tracking-[0.2em] text-bone sm:text-4xl">
        <Decrypt text={reg.participant_id} speed={140} delay={400} />
      </p>
      {reg.status === "refunded" ? (
        <p className="mt-10 font-mono text-[12px] text-ash">This registration was refunded and is no longer active.</p>
      ) : (
        <>
          <p className="fade-late mt-12 font-serif text-2xl italic text-bone" style={{ animationDelay: "2.4s" }}>
            Your place is sealed.
          </p>
          <p className="fade-late mt-6 max-w-sm font-mono text-[12px] leading-relaxed text-ash" style={{ animationDelay: "3.4s" }}>
            Keep this mark. A confirmation, with your own way in, has been sent to {mask(reg.email)}.{" "}
            {start
              ? `The Riddle opens ${istDate(start)}. You may ask for a full refund at any time before it begins.`
              : "The Riddle is open."}
          </p>
          {holder ? (
            <Link href="/riddle" className="btn-ritual fade-late mt-14" style={{ animationDelay: "4.4s" }}>
              {start ? "See the door" : "Enter the Riddle"}
            </Link>
          ) : (
            <Link href="/" className="quiet-link fade-late mt-14 font-mono text-[11px] uppercase tracking-[0.45em]" style={{ animationDelay: "4.4s" }}>
              Wait
            </Link>
          )}
        </>
      )}
    </section>
  );
}
