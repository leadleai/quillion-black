import type { Metadata } from "next";
import Link from "next/link";
import { isAdmin } from "@/lib/admin";
import { devFallback } from "@/lib/env";
import { CURRENCIES, formatMoney } from "@/lib/money";
import { store } from "@/lib/store";
import { AdminLogin, LogoutButton, RefundButton } from "./AdminControls";

export const metadata: Metadata = { title: "Admin — Quillion Black", robots: { index: false, follow: false } };

const TABS = ["payments", "attempts", "registrations", "refunds"] as const;
type Tab = (typeof TABS)[number];

const when = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }) : "—";
const money = (minor: number, cur: string) => formatMoney(minor / 10 ** (CURRENCIES[cur]?.exponent ?? 2), cur);

export default async function Admin({ searchParams }: PageProps<"/admin">) {
  if (!(await isAdmin())) return <AdminLogin />;

  const sp = await searchParams;
  const tab: Tab = TABS.includes(sp.tab as Tab) ? (sp.tab as Tab) : "payments";
  const all = await store.listAll();
  const email = new Map(all.users.map((u) => [u.id, u.email]));
  const paid = all.payments.filter((p) => p.status === "paid");
  const inrPaid = paid.reduce((s, p) => s + p.inr_amount, 0);
  const submitted = all.attempts.filter((a) => a.status === "submitted");
  const passed = submitted.filter((a) => (a.iq_score ?? 0) >= 90);

  const th = "border-b border-ash/30 px-3 py-2 text-left text-[10px] font-normal uppercase tracking-[0.2em] text-ash";
  const td = "border-b border-ash/10 px-3 py-2 align-top";

  return (
    <section className="mx-auto w-full max-w-7xl px-5 py-16 font-mono text-[12px] text-bone">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <h1 className="text-xs uppercase tracking-[0.5em]">Admin</h1>
        <div className="flex items-center gap-6">
          {devFallback.database && <span className="text-blood">Local dev store</span>}
          {devFallback.payments && <span className="text-blood">Payments simulated</span>}
          {/* TEMPORARY owner preview of The Riddle — see isOperator() in src/lib/riddle/access.ts */}
          <Link href="/riddle" className="border border-blood px-3 py-1.5 uppercase tracking-[0.2em] text-bone hover:bg-blood/20">
            Open the Riddle
          </Link>
          <LogoutButton />
        </div>
      </div>

      <dl className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-5">
        {[
          ["Paid payments", paid.length],
          ["Collected (INR base)", `₹${inrPaid.toLocaleString("en-IN")}`],
          ["Attempts finished", submitted.length],
          ["Scored 90+", passed.length],
          ["Registrations", all.registrations.filter((r) => r.status === "active").length],
        ].map(([k, v]) => (
          <div key={k} className="border border-ash/20 p-4">
            <dt className="text-[10px] uppercase tracking-[0.2em] text-ash">{k}</dt>
            <dd className="mt-2 text-lg">{v}</dd>
          </div>
        ))}
      </dl>

      <nav className="mt-10 flex flex-wrap items-center gap-6 border-b border-ash/20 pb-3">
        {TABS.map((t) => (
          <Link key={t} href={`/admin?tab=${t}`} className={`uppercase tracking-[0.25em] ${t === tab ? "text-bone" : "text-ash hover:text-bone"}`}>
            {t}
          </Link>
        ))}
        <a href={`/api/admin/export?table=${tab}`} className="ml-auto text-ash underline decoration-blood underline-offset-4 hover:text-bone">
          Export {tab} CSV
        </a>
      </nav>

      <div className="mt-4 overflow-x-auto">
        {tab === "payments" && (
          <table className="w-full min-w-[900px]">
            <thead><tr>{["Created", "Email", "Purpose", "Charged", "Shown", "Status", "Razorpay payment", ""].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
            <tbody>
              {all.payments.map((p) => (
                <tr key={p.id}>
                  <td className={td}>{when(p.created_at)}</td>
                  <td className={td}>{email.get(p.user_id)}</td>
                  <td className={td}>{p.purpose}</td>
                  <td className={td}>{money(p.amount_minor, p.currency)}</td>
                  <td className={`${td} text-ash`}>{p.display_price}</td>
                  <td className={td}><span className={p.status === "paid" ? "text-bone" : "text-ash"}>{p.status}</span></td>
                  <td className={`${td} text-ash`}>{p.razorpay_payment_id ?? p.razorpay_order_id}</td>
                  <td className={td}>{p.status === "paid" && <RefundButton paymentId={p.id} label={money(p.amount_minor, p.currency)} />}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {tab === "attempts" && (
          <table className="w-full min-w-[800px]">
            <thead><tr>{["Created", "Email", "Status", "Started", "Submitted", "Correct", "Score"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
            <tbody>
              {all.attempts.map((a) => (
                <tr key={a.id}>
                  <td className={td}>{when(a.created_at)}</td>
                  <td className={td}>{email.get(a.user_id)}</td>
                  <td className={td}>{a.status}</td>
                  <td className={td}>{when(a.started_at)}</td>
                  <td className={td}>{when(a.submitted_at)}</td>
                  <td className={td}>{a.raw_score ?? "—"}</td>
                  <td className={td}><span className={(a.iq_score ?? 0) >= 90 ? "text-bone" : "text-ash"}>{a.iq_score ?? "—"}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {tab === "registrations" && (
          <table className="w-full min-w-[700px]">
            <thead><tr>{["Created", "Participant", "Name", "Email", "Status"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
            <tbody>
              {all.registrations.map((r) => (
                <tr key={r.id}>
                  <td className={td}>{when(r.created_at)}</td>
                  <td className={td}>{r.participant_id}</td>
                  <td className={td}>{r.name}</td>
                  <td className={td}>{r.email}</td>
                  <td className={td}>{r.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {tab === "refunds" && (
          <table className="w-full min-w-[700px]">
            <thead><tr>{["Created", "Razorpay refund", "Amount (minor)", "Status", "By", "Reason"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
            <tbody>
              {all.refunds.map((r) => (
                <tr key={r.id}>
                  <td className={td}>{when(r.created_at)}</td>
                  <td className={td}>{r.razorpay_refund_id}</td>
                  <td className={td}>{r.amount_minor}</td>
                  <td className={td}>{r.status}</td>
                  <td className={td}>{r.initiated_by}</td>
                  <td className={`${td} text-ash`}>{r.reason ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
