"use client";

import { useState } from "react";
import { djb2 } from "./hash";

/** The ledger's Stage 1 gate: the right strand opens the Codex of Triplets. */
export function CodexGate({ ok, raw, codexHtml }: { ok: number; raw: number; codexHtml: string }) {
  const [state, setState] = useState<"" | "open" | "raw" | "no">("");
  const [opened, setOpened] = useState(false);

  const open = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const v = String(new FormData(e.currentTarget).get("strand") ?? "")
      .toUpperCase()
      .replace(/U/g, "T")
      .replace(/[^ACGT]/g, "");
    if (!v) return setState("");
    const h = djb2(v);
    if (h === ok) setOpened(true);
    setState(h === ok ? "open" : h === raw ? "raw" : "no");
  };

  return (
    <section>
      <p>Write the strand that is read, to open the Order&apos;s codex. Letters only; spaces are ignored.</p>
      <form onSubmit={open} autoComplete="off">
        <label htmlFor="gate-in" className="sr-only">Strand</label>
        <input id="gate-in" name="strand" spellCheck={false} autoCapitalize="characters" placeholder="A T C G ..." className="field uppercase tracking-[0.12em]" />
        <button type="submit" className="btn-ritual mt-5">Open</button>
      </form>
      <p role="status" aria-live="polite" className="mt-5 min-h-[1.7em] italic text-ash">
        {state === "open" && "The codex opens."}
        {state === "raw" && "That is the strand as it was written. The signature says which strand is read."}
        {state === "no" && "The ledger does not recognise it."}
      </p>
      {opened && (
        <div className="mt-6 border-t border-[#3a2f1d] pt-8" dangerouslySetInnerHTML={{ __html: codexHtml }} />
      )}
    </section>
  );
}
