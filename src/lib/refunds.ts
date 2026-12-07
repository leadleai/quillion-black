import "server-only";
import { store, type Payment } from "./store";

/**
 * What a completed refund means for the rest of the system:
 * the payment is marked refunded, a registration it paid for is
 * cancelled, and an unused test attempt it paid for can no longer start.
 */
export async function applyRefundEffects(p: Payment): Promise<void> {
  await store.markRefunded(p.id);
  if (p.purpose === "registration") {
    const reg = await store.getRegistrationByPayment(p.id);
    if (reg) await store.setRegistrationStatus(reg.id, "refunded");
  } else {
    const a = await store.getAttemptByPayment(p.id);
    if (a?.status === "unused") await store.updateAttempt(a.id, "unused", { status: "void" });
  }
}
