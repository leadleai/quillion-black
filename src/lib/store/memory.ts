import "server-only";
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import {
  ConflictError,
  type Answer,
  type Attempt,
  type Payment,
  type Refund,
  type Registration,
  type Store,
  type User,
} from "./types";

/**
 * DEVELOPMENT-ONLY stand-in for Supabase, used by `npm run dev` when no
 * Supabase keys are set. Keeps the same rules (unique emails, one attempt
 * per payment, no re-answering) and saves to .data/dev-store.json so data
 * survives hot reloads. Never used in production (see store/index.ts).
 */
type Data = {
  users: User[];
  payments: Payment[];
  attempts: Attempt[];
  answers: Answer[];
  registrations: Registration[];
  refunds: Refund[];
  events: string[];
  limits: Record<string, { start: number; hits: number }>;
};

const FILE = path.join(process.cwd(), ".data", "dev-store.json");
const now = () => new Date().toISOString();

function load(): Data {
  if (existsSync(FILE)) return JSON.parse(readFileSync(FILE, "utf8")) as Data;
  return { users: [], payments: [], attempts: [], answers: [], registrations: [], refunds: [], events: [], limits: {} };
}

const g = globalThis as unknown as { __qbStore?: Data };
const db = (): Data => (g.__qbStore ??= load());
const save = () => {
  mkdirSync(path.dirname(FILE), { recursive: true });
  writeFileSync(FILE, JSON.stringify(db(), null, 1));
};

export const memoryStore: Store = {
  async upsertUser(email, name, country) {
    const d = db();
    let u = d.users.find((x) => x.email === email);
    if (u) {
      u.name = name;
      u.country = country ?? u.country;
    } else {
      u = { id: randomUUID(), email, name, country, created_at: now() };
      d.users.push(u);
    }
    save();
    return { ...u };
  },
  async getUser(id) {
    return db().users.find((u) => u.id === id) ?? null;
  },
  async getUserByEmail(email) {
    return db().users.find((u) => u.email === email) ?? null;
  },

  async createPayment(p) {
    const row: Payment = { ...p, id: randomUUID(), status: "created", razorpay_payment_id: null, verified_at: null, created_at: now() };
    db().payments.push(row);
    save();
    return { ...row };
  },
  async getPaymentByOrder(orderId) {
    return db().payments.find((p) => p.razorpay_order_id === orderId) ?? null;
  },
  async getPaymentByRazorpayId(pid) {
    return db().payments.find((p) => p.razorpay_payment_id === pid) ?? null;
  },
  async getPayment(id) {
    return db().payments.find((p) => p.id === id) ?? null;
  },
  async markPaid(id, rzpId) {
    const p = db().payments.find((x) => x.id === id);
    if (!p || p.status === "paid" || p.status === "refunded") return null;
    Object.assign(p, { status: "paid", razorpay_payment_id: rzpId, verified_at: now() });
    save();
    return { ...p };
  },
  async markFailed(id, rzpId) {
    const p = db().payments.find((x) => x.id === id);
    if (p && p.status === "created") {
      p.status = "failed";
      p.razorpay_payment_id = rzpId ?? p.razorpay_payment_id;
      save();
    }
  },
  async markRefunded(id) {
    const p = db().payments.find((x) => x.id === id);
    if (p) {
      p.status = "refunded";
      save();
    }
  },

  async createAttempt(a) {
    const d = db();
    const existing = d.attempts.find((x) => x.payment_id === a.payment_id);
    if (existing) return { ...existing };
    const row: Attempt = {
      ...a,
      id: randomUUID(),
      status: "unused",
      plan: null,
      started_at: null,
      deadline_at: null,
      submitted_at: null,
      raw_score: null,
      iq_score: null,
      created_at: now(),
    };
    d.attempts.push(row);
    save();
    return { ...row };
  },
  async getAttempt(id) {
    const a = db().attempts.find((x) => x.id === id);
    return a ? { ...a } : null;
  },
  async getAttemptByPayment(pid) {
    return db().attempts.find((x) => x.payment_id === pid) ?? null;
  },
  async userAttempts(userId) {
    return db().attempts.filter((a) => a.user_id === userId).map((a) => ({ ...a }));
  },
  async updateAttempt(id, from, patch) {
    const a = db().attempts.find((x) => x.id === id);
    if (!a || a.status !== from) return null;
    Object.assign(a, patch);
    save();
    return { ...a };
  },

  async insertAnswer(a) {
    const d = db();
    if (d.answers.some((x) => x.attempt_id === a.attempt_id && x.position === a.position)) throw new ConflictError("answered");
    d.answers.push({ ...a, answered_at: now() });
    save();
  },
  async listAnswers(attemptId) {
    return db().answers.filter((a) => a.attempt_id === attemptId).sort((x, y) => x.position - y.position);
  },

  async createRegistration(r) {
    const d = db();
    if (
      d.registrations.some(
        (x) => x.email === r.email || x.user_id === r.user_id || x.payment_id === r.payment_id || x.participant_id === r.participant_id,
      )
    )
      throw new ConflictError("registration exists");
    const row: Registration = { ...r, id: randomUUID(), status: "active", created_at: now() };
    d.registrations.push(row);
    save();
    return { ...row };
  },
  async getRegistrationByEmail(email) {
    return db().registrations.find((r) => r.email === email) ?? null;
  },
  async getRegistrationByUser(userId) {
    return db().registrations.find((r) => r.user_id === userId) ?? null;
  },
  async getRegistrationByPayment(pid) {
    return db().registrations.find((r) => r.payment_id === pid) ?? null;
  },
  async getRegistrationByParticipant(pid) {
    return db().registrations.find((r) => r.participant_id === pid) ?? null;
  },
  async setRegistrationStatus(id, status) {
    const r = db().registrations.find((x) => x.id === id);
    if (r) {
      r.status = status;
      save();
    }
  },

  async createRefund(r) {
    const row: Refund = { ...r, id: randomUUID(), created_at: now(), processed_at: r.status === "processed" ? now() : null };
    db().refunds.push(row);
    save();
    return row;
  },
  async upsertRefundByRazorpayId(r) {
    const d = db();
    const existing = r.razorpay_refund_id ? d.refunds.find((x) => x.razorpay_refund_id === r.razorpay_refund_id) : undefined;
    if (existing) Object.assign(existing, r);
    else d.refunds.push({ ...r, id: randomUUID(), created_at: now() });
    save();
  },

  async rememberEvent(id) {
    const d = db();
    if (d.events.includes(id)) return false;
    d.events.push(id);
    save();
    return true;
  },
  async rateLimit(key, limit, windowSeconds) {
    const d = db();
    const t = Date.now();
    const cur = d.limits[key];
    if (!cur || t - cur.start > windowSeconds * 1000) d.limits[key] = { start: t, hits: 1 };
    else cur.hits++;
    return d.limits[key].hits <= limit;
  },

  async listAll() {
    const d = db();
    const desc = <T extends { created_at: string }>(xs: T[]) => [...xs].sort((a, b) => b.created_at.localeCompare(a.created_at));
    return {
      users: desc(d.users),
      payments: desc(d.payments),
      attempts: desc(d.attempts),
      registrations: desc(d.registrations),
      refunds: desc(d.refunds),
    };
  },
};
