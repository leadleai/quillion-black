import type { Purpose } from "../money";

export type User = { id: string; email: string; name: string; country: string | null; created_at: string };

export type PaymentStatus = "created" | "paid" | "failed" | "refunded";
export type Payment = {
  id: string;
  user_id: string;
  purpose: Purpose;
  razorpay_order_id: string;
  razorpay_payment_id: string | null;
  amount_minor: number;
  currency: string;
  inr_amount: number;
  fx_rate: number | null;
  display_price: string;
  status: PaymentStatus;
  attempt_id: string | null;
  reg_name: string | null;
  reg_email: string | null;
  verified_at: string | null;
  created_at: string;
};

export type PlanItem = { qid: string; order: number[] };
export type AttemptStatus = "unused" | "in_progress" | "submitted" | "expired" | "void";
export type Attempt = {
  id: string;
  user_id: string;
  payment_id: string;
  status: AttemptStatus;
  plan: PlanItem[] | null;
  expires_at: string;
  started_at: string | null;
  deadline_at: string | null;
  submitted_at: string | null;
  raw_score: number | null;
  iq_score: number | null;
  created_at: string;
};

export type Answer = {
  attempt_id: string;
  position: number;
  question_id: string;
  choice: string | null;
  is_correct: boolean;
  answered_at: string;
};

export type Registration = {
  id: string;
  user_id: string;
  email: string;
  name: string;
  attempt_id: string;
  payment_id: string;
  participant_id: string;
  status: "active" | "refunded";
  created_at: string;
};

export type Refund = {
  id: string;
  payment_id: string;
  razorpay_refund_id: string | null;
  amount_minor: number;
  status: "pending" | "processed" | "failed";
  reason: string | null;
  initiated_by: string;
  created_at: string;
  processed_at: string | null;
};

export type NewPayment = Omit<Payment, "id" | "created_at" | "status" | "razorpay_payment_id" | "verified_at">;

/** Thrown when a unique constraint stops a write (used for idempotency). */
export class ConflictError extends Error {}

export interface Store {
  upsertUser(email: string, name: string, country: string | null): Promise<User>;
  getUser(id: string): Promise<User | null>;
  getUserByEmail(email: string): Promise<User | null>;

  createPayment(p: NewPayment): Promise<Payment>;
  getPaymentByOrder(orderId: string): Promise<Payment | null>;
  getPaymentByRazorpayId(paymentId: string): Promise<Payment | null>;
  getPayment(id: string): Promise<Payment | null>;
  /** created/failed → paid. Returns the row only if this call changed it. */
  markPaid(id: string, razorpayPaymentId: string): Promise<Payment | null>;
  markFailed(id: string, razorpayPaymentId: string | null): Promise<void>;
  markRefunded(id: string): Promise<void>;

  /** Idempotent: returns the existing attempt if one already exists for the payment. */
  createAttempt(a: { user_id: string; payment_id: string; expires_at: string }): Promise<Attempt>;
  getAttempt(id: string): Promise<Attempt | null>;
  getAttemptByPayment(paymentId: string): Promise<Attempt | null>;
  userAttempts(userId: string): Promise<Attempt[]>;
  /** Conditional update: only applies when the attempt is still in `from` status. */
  updateAttempt(id: string, from: Attempt["status"], patch: Partial<Attempt>): Promise<Attempt | null>;

  /** Throws ConflictError if that position was already answered. */
  insertAnswer(a: Omit<Answer, "answered_at">): Promise<void>;
  listAnswers(attemptId: string): Promise<Answer[]>;

  /** Throws ConflictError on duplicate email / user / payment / participant id. */
  createRegistration(r: Omit<Registration, "id" | "created_at" | "status">): Promise<Registration>;
  getRegistrationByEmail(email: string): Promise<Registration | null>;
  getRegistrationByUser(userId: string): Promise<Registration | null>;
  getRegistrationByPayment(paymentId: string): Promise<Registration | null>;
  getRegistrationByParticipant(pid: string): Promise<Registration | null>;
  setRegistrationStatus(id: string, status: Registration["status"]): Promise<void>;

  createRefund(r: Omit<Refund, "id" | "created_at" | "processed_at">): Promise<Refund>;
  upsertRefundByRazorpayId(r: Omit<Refund, "id" | "created_at">): Promise<void>;

  /** Records a webhook event id; false if it was already seen. */
  rememberEvent(id: string, event: string): Promise<boolean>;
  /** true = allowed. */
  rateLimit(key: string, limit: number, windowSeconds: number): Promise<boolean>;

  listAll(): Promise<{
    users: User[];
    payments: Payment[];
    attempts: Attempt[];
    registrations: Registration[];
    refunds: Refund[];
  }>;
}
