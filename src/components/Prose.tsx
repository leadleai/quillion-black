import type { ReactNode } from "react";

/**
 * Policy pages: still dark, but plain and readable. No effects, no tricks —
 * the mystery lives in the design, never in the money.
 */
export function Prose({ title, epigraph, updated, children }: { title: string; epigraph?: string; updated?: string; children: ReactNode }) {
  return (
    <article className="mx-auto w-full max-w-2xl px-6 py-24 sm:py-28">
      {epigraph && <p className="mb-6 font-serif text-lg italic text-ash">{epigraph}</p>}
      <h1 className="font-mono text-xs uppercase tracking-[0.5em] text-bone">{title}</h1>
      {updated && <p className="mt-3 font-mono text-[11px] text-ash">Last updated {updated}</p>}
      <div className="prose-qb mt-12">{children}</div>
    </article>
  );
}
