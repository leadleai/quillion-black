import "server-only";
import { createClient, type PostgrestError, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "../env";
import { ConflictError, type Attempt, type Payment, type Refund, type Registration, type Store, type User } from "./types";

// Untyped client: row shapes are declared in ./types and schema.sql.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Client = SupabaseClient<any, "public", any>;
const g = globalThis as unknown as { __qbSupabase?: Client };

/** Server-only Supabase client using the service-role key. */
const sb = (): Client =>
  (g.__qbSupabase ??= createClient(env.supabase.url, env.supabase.serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  }) as Client);

function check(error: PostgrestError | null) {
  if (!error) return;
  if (error.code === "23505") throw new ConflictError(error.message);
  throw new Error(`Database error: ${error.message}`);
}

const num = <T extends Payment>(p: T | null): T | null =>
  p ? ({ ...p, inr_amount: Number(p.inr_amount), fx_rate: p.fx_rate == null ? null : Number(p.fx_rate) } as T) : null;

export const supabaseStore: Store = {
  async upsertUser(email, name, country) {
    const { data, error } = await sb()
      .from("users")
      .upsert({ email, name, ...(country ? { country } : {}) }, { onConflict: "email" })
      .select()
      .single();
    check(error);
    return data as User;
  },
  async getUser(id) {
    const { data, error } = await sb().from("users").select().eq("id", id).maybeSingle();
    check(error);
    return data as User | null;
  },
  async getUserByEmail(email) {
    const { data, error } = await sb().from("users").select().eq("email", email).maybeSingle();
    check(error);
    return data as User | null;
  },

  async createPayment(p) {
    const { data, error } = await sb().from("payments").insert(p).select().single();
    check(error);
    return num(data as Payment)!;
  },
  async getPaymentByOrder(orderId) {
    const { data, error } = await sb().from("payments").select().eq("razorpay_order_id", orderId).maybeSingle();
    check(error);
    return num(data as Payment | null);
  },
  async getPaymentByRazorpayId(pid) {
    const { data, error } = await sb().from("payments").select().eq("razorpay_payment_id", pid).maybeSingle();
    check(error);
    return num(data as Payment | null);
  },
  async getPayment(id) {
    const { data, error } = await sb().from("payments").select().eq("id", id).maybeSingle();
    check(error);
    return num(data as Payment | null);
  },
  async markPaid(id, rzpId) {
    const { data, error } = await sb()
      .from("payments")
      .update({ status: "paid", razorpay_payment_id: rzpId, verified_at: new Date().toISOString() })
      .eq("id", id)
      .in("status", ["created", "failed"])
      .select()
      .maybeSingle();
    check(error);
    return num(data as Payment | null);
  },
  async markFailed(id, rzpId) {
    const { error } = await sb()
      .from("payments")
      .update({ status: "failed", ...(rzpId ? { razorpay_payment_id: rzpId } : {}) })
      .eq("id", id)
      .eq("status", "created");
    check(error);
  },
  async markRefunded(id) {
    const { error } = await sb().from("payments").update({ status: "refunded" }).eq("id", id);
    check(error);
  },

  async createAttempt(a) {
    const { error } = await sb().from("attempts").upsert(a, { onConflict: "payment_id", ignoreDuplicates: true });
    check(error);
    return (await this.getAttemptByPayment(a.payment_id))!;
  },
  async getAttempt(id) {
    const { data, error } = await sb().from("attempts").select().eq("id", id).maybeSingle();
    check(error);
    return data as Attempt | null;
  },
  async getAttemptByPayment(pid) {
    const { data, error } = await sb().from("attempts").select().eq("payment_id", pid).maybeSingle();
    check(error);
    return data as Attempt | null;
  },
  async userAttempts(userId) {
    const { data, error } = await sb().from("attempts").select().eq("user_id", userId);
    check(error);
    return (data ?? []) as Attempt[];
  },
  async updateAttempt(id, from, patch) {
    const { data, error } = await sb().from("attempts").update(patch).eq("id", id).eq("status", from).select().maybeSingle();
    check(error);
    return data as Attempt | null;
  },

  async insertAnswer(a) {
    const { error } = await sb().from("answers").insert(a);
    check(error);
  },
  async listAnswers(attemptId) {
    const { data, error } = await sb().from("answers").select().eq("attempt_id", attemptId).order("position");
    check(error);
    return data ?? [];
  },

  async createRegistration(r) {
    const { data, error } = await sb().from("registrations").insert(r).select().single();
    check(error);
    return data as Registration;
  },
  async getRegistrationByEmail(email) {
    const { data, error } = await sb().from("registrations").select().eq("email", email).maybeSingle();
    check(error);
    return data as Registration | null;
  },
  async getRegistrationByUser(userId) {
    const { data, error } = await sb().from("registrations").select().eq("user_id", userId).maybeSingle();
    check(error);
    return data as Registration | null;
  },
  async getRegistrationByPayment(pid) {
    const { data, error } = await sb().from("registrations").select().eq("payment_id", pid).maybeSingle();
    check(error);
    return data as Registration | null;
  },
  async getRegistrationByParticipant(pid) {
    const { data, error } = await sb().from("registrations").select().eq("participant_id", pid).maybeSingle();
    check(error);
    return data as Registration | null;
  },
  async setRegistrationStatus(id, status) {
    const { error } = await sb().from("registrations").update({ status }).eq("id", id);
    check(error);
  },

  async createRefund(r) {
    const { data, error } = await sb()
      .from("refunds")
      .insert({ ...r, processed_at: r.status === "processed" ? new Date().toISOString() : null })
      .select()
      .single();
    check(error);
    return data as Refund;
  },
  async upsertRefundByRazorpayId(r) {
    const { error } = await sb().from("refunds").upsert(r, { onConflict: "razorpay_refund_id" });
    check(error);
  },

  async rememberEvent(id, event) {
    const { error } = await sb().from("webhook_events").insert({ id, event });
    if (error?.code === "23505") return false;
    check(error);
    return true;
  },
  async rateLimit(key, limit, windowSeconds) {
    const { data, error } = await sb().rpc("qb_rate_limit", { p_key: key, p_limit: limit, p_window_seconds: windowSeconds });
    if (error) {
      console.error("rate limit check failed; allowing request", error.message);
      return true;
    }
    return data === true;
  },

  async listAll() {
    const q = (t: string) => sb().from(t).select().order("created_at", { ascending: false }).limit(5000);
    const [users, payments, attempts, registrations, refunds] = await Promise.all([
      q("users"),
      q("payments"),
      q("attempts"),
      q("registrations"),
      q("refunds"),
    ]);
    for (const r of [users, payments, attempts, registrations, refunds]) check(r.error);
    return {
      users: (users.data ?? []) as User[],
      payments: ((payments.data ?? []) as Payment[]).map((p) => num(p)!),
      attempts: (attempts.data ?? []) as Attempt[],
      registrations: (registrations.data ?? []) as Registration[],
      refunds: (refunds.data ?? []) as Refund[],
    };
  },
};
