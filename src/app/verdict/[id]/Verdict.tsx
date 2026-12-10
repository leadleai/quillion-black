"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { checkout } from "@/components/checkout";
import { Decrypt } from "@/components/Decrypt";

type Props = {
  attemptId: string;
  raw: number;
  total: number;
  iq: number;
  passed: boolean;
  retakeAt: string;
  name: string;
  email: string;
  registeredAs: string | null;
  price: { display: string; charge: string; approximate: boolean };
};

/** A slow terminal print-out, then the number decrypts, then the judgement. */
export function Verdict(p: Props) {
  const lines = [
    "> responses received",
    `> ${p.total} of ${p.total} positions sealed`,
    "> weighing",
    "> comparing against the mark",
    "> .",
  ];
  const [shown, setShown] = useState(0);
  const [typed, setTyped] = useState("");
  const [stage, setStage] = useState<"print" | "score" | "word">("print");

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const t = window.setTimeout(() => {
        setShown(lines.length);
        setStage("word");
      }, 0);
      return () => window.clearTimeout(t);
    }
    if (stage !== "print") return;
    if (shown >= lines.length) {
      const t = window.setTimeout(() => setStage("score"), 700);
      return () => window.clearTimeout(t);
    }
    const line = lines[shown];
    if (typed.length < line.length) {
      const t = window.setTimeout(() => setTyped(line.slice(0, typed.length + 1)), 38);
      return () => window.clearTimeout(t);
    }
    const t = window.setTimeout(() => {
      setShown((n) => n + 1);
      setTyped("");
    }, 520);
    return () => window.clearTimeout(t);
  });

  useEffect(() => {
    if (stage !== "score") return;
    const t = window.setTimeout(() => setStage("word"), 2600);
    return () => window.clearTimeout(t);
  }, [stage]);

  return (
    <section className="mx-auto w-full max-w-xl px-6 py-24 sm:py-28">
      <div className="min-h-[9rem] font-mono text-[12px] leading-loose text-ash">
        {lines.slice(0, shown).map((l) => (
          <p key={l} className="terminal-line">{l}</p>
        ))}
        {stage === "print" && shown < lines.length && (
          <p className="terminal-line">
            {typed}
            <span className="cursor ml-1" style={{ height: "0.9em", width: "0.5em" }} />
          </p>
        )}
      </div>

      {stage !== "print" && (
        <div className="mt-10 text-center">
          <p className="font-mono text-[10px] uppercase tracking-[0.5em] text-ash">Score</p>
          <p className={`mt-4 font-mono text-7xl font-light tracking-[0.1em] ${p.passed ? "text-bone" : "text-bone/80"}`}>
            <Decrypt text={String(p.iq)} speed={420} />
          </p>
          <p className="mt-4 font-mono text-[11px] text-ash">
            {p.raw} of {p.total} correct · the mark is 90
          </p>
        </div>
      )}

      {stage === "word" && (p.passed ? <Seen {...p} /> : <NotYet retakeAt={p.retakeAt} />)}
    </section>
  );
}

function NotYet({ retakeAt }: { retakeAt: string }) {
  const when = new Date(retakeAt).toLocaleString(undefined, { dateStyle: "full", timeStyle: "short" });
  return (
    <div className="fade-late mt-16 text-center" style={{ animationDuration: "3s" }}>
      <p className="font-serif text-3xl font-light italic text-bone">Not yet.</p>
      <p className="mt-3 font-serif text-xl italic text-ash">Return in 24 hours.</p>
      <p className="mt-10 font-mono text-[12px] leading-relaxed text-ash">
        The door opens again <span className="text-bone">{when}</span>.
        <br />
        A new attempt is a new payment, at the same price.
      </p>
      <Link href="/" className="quiet-link mt-14 inline-block font-mono text-[11px] uppercase tracking-[0.45em]">
        Leave
      </Link>
    </div>
  );
}

function Seen(p: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (p.registeredAs) {
    return (
      <div className="fade-late mt-16 text-center" style={{ animationDuration: "3s" }}>
        <p className="font-serif text-3xl font-light italic text-bone">You have been seen.</p>
        <p className="mt-6 font-mono text-[12px] text-ash">You are already registered.</p>
        <Link href={`/sealed/${encodeURIComponent(p.registeredAs)}`} className="quiet-link mt-10 inline-block font-mono text-[11px] uppercase tracking-[0.45em]">
          Your mark
        </Link>
      </div>
    );
  }

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    const err = await checkout(
      { purpose: "registration", attemptId: p.attemptId, name: String(f.get("name") ?? ""), email: String(f.get("email") ?? "") },
      router.push,
      () => setBusy(false),
    );
    if (err) {
      setBusy(false);
      setError(err.error);
    }
  };

  return (
    <div className="fade-late mt-16" style={{ animationDuration: "3s" }}>
      <p className="text-center font-serif text-4xl font-light italic text-bone">You have been seen.</p>
      <p className="mx-auto mt-6 max-w-md text-center font-mono text-[12px] leading-relaxed text-ash">
        Registration for The Riddle is open to you. It has not begun. When it does, you will be told, by email, before anyone else.
      </p>

      <form onSubmit={submit} className="mt-14 space-y-8 border-t border-ash/20 pt-10">
        <div>
          <label htmlFor="name" className="font-mono text-[10px] uppercase tracking-[0.3em] text-ash">Name</label>
          <input id="name" name="name" required maxLength={80} defaultValue={p.name} autoComplete="name" className="field" />
        </div>
        <div>
          <label htmlFor="email" className="font-mono text-[10px] uppercase tracking-[0.3em] text-ash">Email</label>
          <input id="email" name="email" type="email" required maxLength={200} defaultValue={p.email} autoComplete="email" className="field" />
        </div>
        <div className="font-mono text-[12px] leading-relaxed text-bone/85">
          Registration fee: <span className="text-bone">{p.price.display}</span>
          {p.price.approximate && <span className="text-ash"> — charged as exactly {p.price.charge}</span>}. One registration per person and
          email. Fully refundable on request any time before The Riddle begins.
        </div>
        {error && <p role="alert" className="border-l-2 border-blood pl-4 font-mono text-[12px] text-bone">{error}</p>}
        <button type="submit" disabled={busy} className="btn-ritual w-full sm:w-auto">
          {busy ? "Opening the gate…" : `Pay ${p.price.charge} and register`}
        </button>
      </form>
    </div>
  );
}
