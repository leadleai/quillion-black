import type { Metadata } from "next";
import { siteConfig } from "@site";

export const metadata: Metadata = { title: "Contact — Quillion Black" };

/**
 * The only page that shows operator details, read from site.config.ts.
 * Empty fields are left out entirely.
 */
export default function Contact() {
  const c = siteConfig;
  const rows: Array<[string, React.ReactNode]> = [];
  if (c.operatorName) rows.push(["Operated by", c.operatorName]);
  if (c.address) rows.push(["Address", <span key="a" className="whitespace-pre-line">{c.address}</span>]);
  if (c.supportEmail) rows.push(["Email", <a key="e" href={`mailto:${c.supportEmail}`} className="underline decoration-blood underline-offset-4">{c.supportEmail}</a>]);
  if (c.supportPhone) rows.push(["Phone", <a key="p" href={`tel:${c.supportPhone.replace(/\s/g, "")}`}>{c.supportPhone}</a>]);
  if (c.supportHours) rows.push(["Hours", c.supportHours]);

  return (
    <section className="mx-auto w-full max-w-xl px-6 py-24 sm:py-28">
      <p className="font-serif text-2xl font-light italic text-bone">Speak, and you may be heard.</p>
      <h1 className="mt-14 font-mono text-xs uppercase tracking-[0.5em] text-bone">Contact</h1>
      <dl className="mt-10 space-y-4 font-mono text-[13px] leading-relaxed">
        {rows.map(([k, v]) => (
          <div key={k} className="grid gap-1 sm:grid-cols-[8rem_1fr] sm:gap-6">
            <dt className="text-[10px] uppercase tracking-[0.3em] text-ash sm:pt-1">{k}</dt>
            <dd className="text-bone/90">{v}</dd>
          </div>
        ))}
        <div className="grid gap-1 sm:grid-cols-[8rem_1fr] sm:gap-6">
          <dt className="text-[10px] uppercase tracking-[0.3em] text-ash sm:pt-1">Response</dt>
          <dd className="text-bone/90">We reply within 48 hours.</dd>
        </div>
      </dl>
      <p className="mt-12 font-mono text-[11px] leading-relaxed text-ash">
        For refunds, include the email address you used and the payment ID from your receipt.
      </p>
    </section>
  );
}
