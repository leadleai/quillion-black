import { notFound } from "next/navigation";
import { simulated } from "@/lib/razorpay";
import { SimulatorButtons } from "./SimulatorButtons";

/**
 * DEVELOPMENT ONLY. Stands in for Razorpay Checkout when `npm run dev` has
 * no Razorpay keys. Returns 404 the moment real keys are set, and always
 * in production.
 */
export default async function DevCheckout({ searchParams }: PageProps<"/dev/checkout">) {
  if (!simulated()) notFound();
  const sp = await searchParams;
  const order = typeof sp.order === "string" ? sp.order : "";
  const amount = typeof sp.amount === "string" ? sp.amount : "";
  const item = typeof sp.item === "string" ? sp.item : "";
  return (
    <section className="mx-auto w-full max-w-md px-6 py-28">
      <div className="border border-dashed border-ash/50 p-8 font-mono text-[12px] leading-relaxed">
        <p className="text-[10px] uppercase tracking-[0.3em] text-blood">Development payment simulator</p>
        <p className="mt-4 text-ash">
          No Razorpay keys are set, so this page plays the part of Razorpay Checkout. No money moves. With test keys in
          <code className="text-bone"> .env.local</code>, the real Checkout opens instead and this page disappears.
        </p>
        <dl className="mt-6 space-y-1">
          <div><dt className="inline text-ash">Item · </dt><dd className="inline">{item}</dd></div>
          <div><dt className="inline text-ash">Amount · </dt><dd className="inline">{amount}</dd></div>
          <div><dt className="inline text-ash">Order · </dt><dd className="inline break-all">{order}</dd></div>
        </dl>
        <SimulatorButtons orderId={order} />
      </div>
    </section>
  );
}
