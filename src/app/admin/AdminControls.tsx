"use client";

import { useState } from "react";

const post = (url: string, body: unknown = {}) =>
  fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then(
    (r) => r.json() as Promise<{ ok: boolean; error?: string; status?: string }>,
  );

export function AdminLogin() {
  const [error, setError] = useState<string | null>(null);
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const r = await post("/api/admin/login", { password: new FormData(e.currentTarget).get("password") });
    if (r.ok) window.location.reload();
    else setError(r.error ?? "Incorrect password.");
  };
  return (
    <section className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-6 py-28">
      <form onSubmit={submit} className="space-y-8">
        <h1 className="font-mono text-xs uppercase tracking-[0.5em] text-bone">Admin</h1>
        <div>
          <label htmlFor="pw" className="font-mono text-[10px] uppercase tracking-[0.3em] text-ash">Password</label>
          <input id="pw" name="password" type="password" required autoComplete="current-password" className="field" />
        </div>
        {error && <p role="alert" className="font-mono text-[12px] text-bone">{error}</p>}
        <button className="btn-ritual w-full">Enter</button>
      </form>
    </section>
  );
}

export function LogoutButton() {
  return (
    <button onClick={() => void post("/api/admin/logout").then(() => window.location.reload())} className="cursor-pointer text-ash hover:text-bone">
      Sign out
    </button>
  );
}

export function RefundButton({ paymentId, label }: { paymentId: string; label: string }) {
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");
  const refund = async () => {
    const reason = window.prompt(`Refund ${label} in full through Razorpay? This cannot be undone.\n\nReason (optional):`);
    if (reason === null) return;
    setState("busy");
    const r = await post("/api/admin/refund", { paymentId, reason: reason || undefined });
    if (r.ok) {
      setState("done");
      setMsg(r.status ?? "requested");
    } else {
      setState("error");
      setMsg(r.error ?? "failed");
    }
  };
  if (state === "done") return <span className="text-ash">Refund {msg}</span>;
  return (
    <span>
      <button onClick={refund} disabled={state === "busy"} className="cursor-pointer border border-blood/60 px-3 py-1 text-[10px] uppercase tracking-[0.2em] hover:bg-blood/20">
        {state === "busy" ? "…" : "Refund"}
      </button>
      {state === "error" && <span className="ml-2 text-blood">{msg}</span>}
    </span>
  );
}
