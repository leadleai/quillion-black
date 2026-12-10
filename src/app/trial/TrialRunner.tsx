"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

type PublicQuestion = {
  position: number;
  total: number;
  prompt: string;
  figure?: string;
  options: Array<{ id: string; text?: string; svg?: string }>;
};
type State = { phase: "door" } | { phase: "question"; question: PublicQuestion; endsAt: string } | { phase: "done"; attemptId: string };

const pad = (n: number) => String(n).padStart(2, "0");

async function post(url: string, body: unknown = {}) {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return (await res.json()) as (State & { ok: true }) | { ok: false; error: string; next?: string };
}

/**
 * The test itself. Holds no answers and no scoring — it only shows the
 * question the server sends, and reports a choice. The visible clock is a
 * courtesy; the server's deadline is the one that counts.
 */
export function TrialRunner({ initial }: { initial: State }) {
  const router = useRouter();
  const [state, setState] = useState<State>(initial);
  const [picked, setPicked] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const ending = useRef(false);

  const go = useCallback((s: State) => {
    if (s.phase === "done") {
      router.replace(`/verdict/${s.attemptId}`);
      return;
    }
    setPicked(null);
    setState(s);
  }, [router]);

  const begin = async () => {
    setError(null);
    const r = await post("/api/attempt/start");
    if (!r.ok) {
      if (r.next) router.replace(r.next);
      else setError(r.error);
      return;
    }
    go(r);
  };

  const choose = async (choice: string) => {
    if (state.phase !== "question" || picked) return;
    setPicked(choice);
    const r = await post("/api/attempt/answer", { position: state.question.position, choice });
    if (!r.ok) {
      setError(r.error);
      setPicked(null);
      return;
    }
    // A brief beat so the choice registers, then the next screen.
    window.setTimeout(() => go(r), 220);
  };

  // The clock.
  const endsAt = state.phase === "question" ? new Date(state.endsAt).getTime() : 0;
  const remaining = Math.max(0, endsAt - now);
  useEffect(() => {
    if (state.phase !== "question") return;
    const t = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(t);
  }, [state.phase]);

  useEffect(() => {
    if (state.phase !== "question" || remaining > 0 || ending.current) return;
    ending.current = true;
    void (async () => {
      let r = await post("/api/attempt/submit");
      // If the server's clock still has a moment left, ask again shortly.
      for (let i = 0; !r.ok && i < 4; i++) {
        await new Promise((ok) => setTimeout(ok, 800));
        r = await post("/api/attempt/submit");
      }
      if (r.ok && r.phase === "done") router.replace(`/verdict/${r.attemptId}`);
      else router.refresh();
    })();
  }, [remaining, state.phase, router]);

  // Keys 1–4 or A–D pick an option.
  useEffect(() => {
    if (state.phase !== "question") return;
    const onKey = (e: KeyboardEvent) => {
      const opts = state.question.options;
      const i = "1234".indexOf(e.key) >= 0 ? "1234".indexOf(e.key) : "abcd".indexOf(e.key.toLowerCase());
      if (i >= 0 && i < opts.length) void choose(opts[i].id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (state.phase === "door") {
    return (
      <section className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-center px-6 py-24 text-center">
        <p className="font-mono text-[10px] uppercase tracking-[0.5em] text-ash">The Trial</p>
        <p className="mt-8 font-serif text-3xl font-light italic leading-snug text-bone">The door is open.</p>
        <ul className="mx-auto mt-10 space-y-2 text-left font-mono text-[12px] leading-relaxed text-bone/85">
          <li>— 10 questions. 2 minutes in all.</li>
          <li>— One question per screen. There is no way back.</li>
          <li>— Keys 1–4 also choose.</li>
          <li>— When the clock reaches zero, what you have answered is final.</li>
          <li>— The clock begins only when you do.</li>
        </ul>
        {error && <p role="alert" className="mt-8 font-mono text-[12px] text-bone">{error}</p>}
        <button onClick={begin} className="btn-ritual mx-auto mt-14">Begin the trial</button>
      </section>
    );
  }

  if (state.phase !== "question") return null;
  const q = state.question;
  const secs = Math.ceil(remaining / 1000);
  const low = secs <= 20;
  const allSvg = q.options.every((o) => o.svg);

  return (
    <section className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-5 pb-10 pt-16 sm:pt-20">
      <div className="flex items-baseline justify-between font-mono text-[11px] tracking-[0.3em]">
        <span className="text-ash">
          {pad(q.position + 1)} <span className="opacity-50">/</span> {pad(q.total)}
        </span>
        <span aria-live="off" className={`text-lg tabular-nums tracking-[0.15em] ${low ? "text-blood" : "text-bone"}`}>
          {Math.floor(secs / 60)}:{pad(secs % 60)}
        </span>
      </div>
      <div className="mt-3 h-px w-full bg-ash/20">
        <div className="h-px bg-blood transition-[width] duration-300" style={{ width: `${(remaining / 120000) * 100}%` }} />
      </div>

      <div key={q.position} className="fade-late mt-10 flex flex-1 flex-col" style={{ animationDuration: "0.5s" }}>
        <p className="whitespace-pre-line font-serif text-xl leading-relaxed text-bone sm:text-2xl">{q.prompt}</p>

        {q.figure && (
          <div
            className={`figure mx-auto mt-6 w-full ${q.figure.includes('aria-label="A 3') ? "max-w-[min(300px,38vh)]" : q.figure.includes("fold") ? "max-w-md" : "max-w-[min(220px,30vh)]"}`}
            dangerouslySetInnerHTML={{ __html: q.figure }}
          />
        )}

        <div className={`mt-8 grid gap-3 ${allSvg ? "mx-auto w-full max-w-md grid-cols-4" : "grid-cols-1 sm:grid-cols-2"}`}>
          {q.options.map((o, i) => (
            <button
              key={o.id}
              onClick={() => void choose(o.id)}
              disabled={!!picked}
              data-picked={picked === o.id}
              aria-label={o.text ? `Option ${i + 1}: ${o.text}` : `Option ${i + 1}`}
              className={`option relative text-left ${o.svg ? "aspect-square p-2" : "px-5 py-4 font-mono text-[14px]"}`}
            >
              <span className="absolute left-2 top-1.5 font-mono text-[9px] text-ash">{i + 1}</span>
              {o.svg ? <span className="block" dangerouslySetInnerHTML={{ __html: o.svg }} /> : <span className="pl-3">{o.text}</span>}
            </button>
          ))}
        </div>
        {error && <p role="alert" className="mt-6 font-mono text-[12px] text-bone">{error}</p>}
      </div>
    </section>
  );
}
