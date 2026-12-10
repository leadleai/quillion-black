"use client";

import { useState } from "react";
import { postJson } from "@/components/checkout";

export function RiddleResend() {
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setState("busy");
    setError(null);
    const r = await postJson<{ ok: boolean; error?: string }>("/api/riddle/resend", { email: new FormData(e.currentTarget).get("email") });
    if (r.ok) setState("sent");
    else {
      setState("idle");
      setError(r.error ?? "Try again.");
    }
  };

  if (state === "sent") {
    return (
      <p role="status" className="mt-12 border-l-2 border-blood pl-5 font-mono text-[12px] leading-relaxed text-bone">
        If that address holds a place, your way in is on its way. Check your inbox, and the spam folder.
      </p>
    );
  }
  return (
    <form onSubmit={submit} className="mt-12 space-y-8">
      <div>
        <label htmlFor="email" className="font-mono text-[10px] uppercase tracking-[0.3em] text-ash">Email</label>
        <input id="email" name="email" type="email" required maxLength={200} autoComplete="email" className="field" />
      </div>
      {error && <p role="alert" className="font-mono text-[12px] text-bone">{error}</p>}
      <button type="submit" disabled={state === "busy"} className="btn-ritual w-full sm:w-auto">
        {state === "busy" ? "Sending…" : "Send my way in"}
      </button>
    </form>
  );
}
