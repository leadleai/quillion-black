import { readdirSync, readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { notFound } from "next/navigation";
import { devFallback } from "@/lib/env";

/** DEVELOPMENT ONLY: emails that would have been sent, when no Resend key is set. */
export default async function Outbox({ searchParams }: PageProps<"/dev/outbox">) {
  if (!devFallback.email) notFound();
  const dir = path.join(process.cwd(), ".data", "outbox");
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith(".json")).sort().reverse() : [];
  const mails = files.map((f) => ({ file: f, ...(JSON.parse(readFileSync(path.join(dir, f), "utf8")) as { to: string; subject: string; html: string }) }));
  const open = (await searchParams).open;
  const current = mails.find((m) => m.file === open) ?? mails[0];

  return (
    <section className="mx-auto w-full max-w-5xl px-6 py-20 font-mono text-[12px]">
      <p className="text-[10px] uppercase tracking-[0.3em] text-blood">Development outbox — not sent</p>
      <p className="mt-2 text-ash">No RESEND_API_KEY is set, so emails are saved here instead. Set the key and they are sent for real.</p>
      <div className="mt-8 grid gap-6 md:grid-cols-[260px_1fr]">
        <ul className="space-y-2">
          {mails.map((m) => (
            <li key={m.file}>
              <a href={`?open=${m.file}`} className={`block border p-3 ${m === current ? "border-blood" : "border-ash/30"}`}>
                <span className="block text-bone">{m.subject}</span>
                <span className="block text-ash">{m.to}</span>
              </a>
            </li>
          ))}
          {!mails.length && <li className="text-ash">Nothing yet.</li>}
        </ul>
        {current && <iframe title="email" srcDoc={current.html} className="h-[720px] w-full border border-ash/30 bg-black" />}
      </div>
    </section>
  );
}
