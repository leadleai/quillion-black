import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { simulated } from "@/lib/razorpay";
import { Sandbox } from "./Sandbox";

export const metadata: Metadata = { title: "Payment sandbox — Quillion Black", robots: { index: false } };

/**
 * DEVELOPMENT ONLY. Stands in for Razorpay Checkout until Razorpay keys are
 * added. Returns 404 the moment real keys are set, and always in production.
 */
export default async function DevCheckout({ searchParams }: PageProps<"/dev/checkout">) {
  if (!simulated()) notFound();
  const sp = await searchParams;
  const s = (v: unknown) => (typeof v === "string" ? v : "");
  return <Sandbox orderId={s(sp.order)} amount={s(sp.amount)} item={s(sp.item)} />;
}
