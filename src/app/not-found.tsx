import Link from "next/link";
import { Sigil } from "@/components/Sigil";

export default function NotFound() {
  return (
    <section className="flex flex-1 flex-col items-center justify-center px-6 py-28 text-center">
      <Sigil className="h-16 w-auto text-ash/60" />
      <p className="mt-10 font-mono text-[10px] uppercase tracking-[0.5em] text-ash">404</p>
      <p className="mt-6 font-serif text-2xl font-light italic text-bone">Nothing is written here.</p>
      <p className="mt-3 font-serif text-lg italic text-ash">Or nothing you were meant to find.</p>
      <Link href="/" className="quiet-link mt-14 font-mono text-[11px] uppercase tracking-[0.45em]">Return</Link>
    </section>
  );
}
