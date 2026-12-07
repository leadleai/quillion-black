import Link from "next/link";
import { Decrypt } from "@/components/Decrypt";
import { MorseCursor } from "@/components/MorseCursor";
import { Konami } from "@/components/Secrets";
import { Sigil } from "@/components/Sigil";

export default function Landing() {
  return (
    <section className="flex flex-1 flex-col items-center justify-center px-6 py-20 text-center">
      <Sigil className="sigil-flicker h-40 w-auto text-bone sm:h-52" />

      {/* Black on black, beneath the eye. It appears only when selected. */}
      <p aria-hidden="true" className="mt-4 max-w-xs font-mono text-[10px] leading-relaxed tracking-[0.2em] text-black">
        machines are told where not to look. read what they are told.
      </p>

      <h1 className="glitch mt-6 font-mono text-[11px] font-light tracking-[0.75em] text-bone sm:text-xs">
        <Decrypt text="QUILLION BLACK" delay={900} speed={70} />
      </h1>

      <div className="mt-14 max-w-md font-serif text-xl font-light italic leading-relaxed text-bone/90 sm:text-2xl">
        <Decrypt as="p" text="Most will not pass." delay={2300} speed={45} />
        <p className="mt-1">
          <Decrypt text="Some were never meant to." delay={3400} speed={45} />
          <span className="ml-2 not-italic">
            <MorseCursor />
          </span>
        </p>
      </div>

      <Konami />

      <Link
        href="/threshold"
        className="quiet-link fade-late mt-10 font-mono text-[11px] uppercase tracking-[0.45em]"
        style={{ animationDelay: "5.6s" }}
      >
        Begin
      </Link>
    </section>
  );
}
