import type { Metadata } from "next";
import { Decrypt } from "@/components/Decrypt";
import { Sigil } from "@/components/Sigil";

export const metadata: Metadata = { title: "◈", robots: { index: false, follow: false } };

/** Reached only by reading robots.txt. */
export default function Ossuary() {
  return (
    <section className="flex flex-1 flex-col items-center justify-center px-6 py-24 text-center">
      <Sigil className="sigil-flicker h-16 w-auto text-blood" />
      <p className="mt-12 font-mono text-[10px] uppercase tracking-[0.6em] text-ash">
        <Decrypt text="The Ossuary of Ink" speed={80} />
      </p>
      <div className="mt-12 max-w-md space-y-6 font-serif text-xl font-light italic leading-relaxed text-bone/90">
        <p className="fade-late" style={{ animationDelay: "1.5s" }}>
          The machines were told not to look here. You were not a machine, so you looked.
        </p>
        <p className="fade-late" style={{ animationDelay: "4s" }}>
          Every quill ends as a blade, and every blade was once a word someone chose not to say.
        </p>
        <p className="fade-late text-ash" style={{ animationDelay: "6.5s" }}>
          The old ones knew a sequence. Up, and up again. Down, twice. Then the sides, as if undecided. Then the two first letters.
        </p>
      </div>
      <p className="fade-late mt-16 font-mono text-[10px] tracking-[0.4em] text-ash" style={{ animationDelay: "9s" }}>
        RETURN TO THE BEGINNING, AND SAY IT THERE.
      </p>
    </section>
  );
}
