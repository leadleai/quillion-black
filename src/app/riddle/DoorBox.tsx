"use client";

import { useState } from "react";
import { djb2 } from "./hash";

/**
 * The answer box ("Speak"). It only confirms. It never navigates and never
 * shows the next address: the player must seal the word themselves.
 */
export function DoorBox({ prompt, keys }: { prompt: string; keys: number[] }) {
  const [msg, setMsg] = useState<"" | "true" | "false">("");

  const speak = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const value = String(new FormData(e.currentTarget).get("answer") ?? "");
    const tokens = value.toLowerCase().split(/[^a-z]+/).filter(Boolean);
    if (!tokens.length) return setMsg("");
    const ok = [...tokens, tokens.join("")].some((t) => keys.includes(djb2(`${t}|ix`)));
    setMsg(ok ? "true" : "false");
  };

  return (
    <section className="mt-10 border-t border-[#3a2f1d] pt-8">
      <p>{prompt}</p>
      <form onSubmit={speak} autoComplete="off" className="mt-4">
        <label htmlFor="door-in" className="sr-only">Your answer</label>
        <input id="door-in" name="answer" spellCheck={false} autoCapitalize="none" placeholder="your answer" className="field uppercase tracking-[0.12em]" />
        <button type="submit" className="btn-ritual mt-5">Speak</button>
      </form>
      <p role="status" aria-live="polite" className="mt-5 min-h-[1.7em] italic text-ash">
        {msg === "true" && (
          <>
            The word is true. But a door is not named by its word, it is named by its <em>seal</em>. A seal turns any word into the same
            string every time, and it cannot be undone. Every seal of the Order is sixty-four characters long. Take the first ten, and walk
            to that address.
          </>
        )}
        {msg === "false" && "The door does not answer to that."}
      </p>
    </section>
  );
}
