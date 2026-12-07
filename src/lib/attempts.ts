import "server-only";
import { buildPlan, GRACE_MS, iqScore, isCorrect, publicQuestion, TIME_LIMIT_MS, type PublicQuestion } from "./questions/engine";
import { ConflictError, store, type Attempt } from "./store";

export const RETAKE_MS = 24 * 60 * 60 * 1000;
export const TOKEN_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;

const past = (iso: string | null, extraMs = 0) => !!iso && Date.now() > new Date(iso).getTime() + extraMs;

/** Score whatever was answered and close the attempt. Safe to call twice. */
export async function finalize(a: Attempt): Promise<Attempt> {
  if (a.status !== "in_progress") return a;
  const answers = await store.listAnswers(a.id);
  const raw = answers.filter((x) => x.is_correct).length;
  const done = await store.updateAttempt(a.id, "in_progress", {
    status: "submitted",
    submitted_at: new Date().toISOString(),
    raw_score: raw,
    iq_score: iqScore(raw),
  });
  return done ?? (await store.getAttempt(a.id))!;
}

/** Apply the clock and the 30-day expiry lazily, whenever an attempt is read. */
export async function refresh(a: Attempt | null): Promise<Attempt | null> {
  if (!a) return null;
  if (a.status === "in_progress" && past(a.deadline_at, GRACE_MS)) return finalize(a);
  if (a.status === "unused" && past(a.expires_at)) {
    return (await store.updateAttempt(a.id, "unused", { status: "expired" })) ?? a;
  }
  return a;
}

export async function loadAttempt(id: string | null): Promise<Attempt | null> {
  return id ? refresh(await store.getAttempt(id)) : null;
}

export type TrialState =
  | { phase: "question"; question: PublicQuestion; endsAt: string }
  | { phase: "done"; attemptId: string };

async function stateOf(a: Attempt): Promise<TrialState> {
  if (a.status !== "in_progress" || !a.plan) return { phase: "done", attemptId: a.id };
  const answered = (await store.listAnswers(a.id)).length;
  if (answered >= a.plan.length) return { phase: "done", attemptId: (await finalize(a)).id };
  return { phase: "question", question: publicQuestion(a.plan, answered), endsAt: a.deadline_at! };
}

/** Starts the clock. Only an unused, unexpired attempt can start. */
export async function startAttempt(a: Attempt): Promise<TrialState | null> {
  if (a.status === "in_progress") return stateOf(a);
  if (a.status !== "unused") return null;
  const now = Date.now();
  const started = await store.updateAttempt(a.id, "unused", {
    status: "in_progress",
    plan: buildPlan(),
    started_at: new Date(now).toISOString(),
    deadline_at: new Date(now + TIME_LIMIT_MS).toISOString(),
  });
  return started ? stateOf(started) : stateOf((await store.getAttempt(a.id))!);
}

export async function currentState(a: Attempt): Promise<TrialState> {
  return stateOf((await refresh(a))!);
}

/**
 * Record one answer. The position must be the next unanswered one — so
 * there is no going back and no answering twice — and the clock must
 * still be running (plus a few seconds' grace for the network).
 */
export async function answer(a: Attempt, position: number, choice: string | null): Promise<TrialState> {
  const fresh = await refresh(a);
  if (!fresh || fresh.status !== "in_progress" || !fresh.plan) return { phase: "done", attemptId: a.id };
  const answered = (await store.listAnswers(fresh.id)).length;
  if (position === answered && position < fresh.plan.length) {
    const item = fresh.plan[position];
    try {
      await store.insertAnswer({
        attempt_id: fresh.id,
        position,
        question_id: item.qid,
        choice,
        is_correct: isCorrect(item, choice),
      });
    } catch (e) {
      if (!(e instanceof ConflictError)) throw e;
    }
  }
  return stateOf(fresh);
}

/** Time ran out (or the visitor left): close and score. */
export async function submit(a: Attempt): Promise<Attempt> {
  return finalize((await refresh(a))!);
}

export type Eligibility =
  | { kind: "ok" }
  | { kind: "pending"; attempt: Attempt }
  | { kind: "wait"; until: Date };

/** May this person buy a new attempt right now? */
export async function testEligibility(userId: string): Promise<Eligibility> {
  const attempts = await Promise.all((await store.userAttempts(userId)).map(refresh));
  const open = attempts.find((a) => a && (a.status === "unused" || a.status === "in_progress"));
  if (open) return { kind: "pending", attempt: open };
  const last = attempts
    .filter((a): a is Attempt => !!a?.submitted_at)
    .sort((x, y) => y.submitted_at!.localeCompare(x.submitted_at!))[0];
  if (last) {
    const until = new Date(new Date(last.submitted_at!).getTime() + RETAKE_MS);
    if (until.getTime() > Date.now()) return { kind: "wait", until };
  }
  return { kind: "ok" };
}
