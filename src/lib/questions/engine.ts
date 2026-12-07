import "server-only";
import { randomInt } from "node:crypto";
import type { PlanItem } from "../store/types";
import { BANK, BY_ID, CATEGORIES, type Question } from "./bank";

export const QUESTIONS_PER_ATTEMPT = 10;
export const TIME_LIMIT_MS = 2 * 60 * 1000;
/** Allowance for network delay on the last answer. Not shown to the visitor. */
export const GRACE_MS = 5 * 1000;

/**
 * The documented score formula (also stated in the Terms):
 *   IQ-style score = round(100 + 15 × (raw − 6) / 1.75), clamped to 55–145
 * where raw = correct answers out of 10. So 5/10 → 91 (passes), 4/10 → 83.
 * The mean of 6 and spread of 1.75 are fixed design constants, not norms
 * measured on a population: this is not a clinical IQ assessment.
 */
export const SCORE_MEAN = 6;
export const SCORE_SD = 1.75;
export const PASS_MARK = 90;

export function iqScore(raw: number): number {
  const v = Math.round(100 + (15 * (raw - SCORE_MEAN)) / SCORE_SD);
  return Math.min(145, Math.max(55, v));
}

function shuffle<T>(xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Two questions from each category; every attempt gets the same difficulty
 * mix (three easy, four medium, three hard), ordered easy → hard.
 */
export function buildPlan(): PlanItem[] {
  const pairs = shuffle<[number, number]>([[1, 2], [1, 2], [1, 3], [2, 3], [2, 3]]);
  const picked: Question[] = [];
  CATEGORIES.forEach((cat, i) => {
    for (const d of pairs[i]) {
      const pool = BANK.filter((q) => q.cat === cat && q.d === d);
      picked.push(pool[randomInt(pool.length)]);
    }
  });
  const ordered = shuffle(picked).sort((a, b) => a.d - b.d);
  return ordered.map((q) => ({ qid: q.id, order: shuffle(q.options.map((_, i) => i)) }));
}

const LETTERS = ["a", "b", "c", "d", "e", "f"];

/** What the browser is allowed to see: no answer, options in this attempt's own order. */
export type PublicQuestion = {
  position: number;
  total: number;
  prompt: string;
  figure?: string;
  options: Array<{ id: string; text?: string; svg?: string }>;
};

export function publicQuestion(plan: PlanItem[], position: number): PublicQuestion {
  const item = plan[position];
  const q = BY_ID.get(item.qid)!;
  return {
    position,
    total: plan.length,
    prompt: q.prompt,
    figure: q.figure,
    options: item.order.map((orig, i) => ({ id: LETTERS[i], ...q.options[orig] })),
  };
}

export function isCorrect(item: PlanItem, choice: string | null): boolean {
  if (!choice) return false;
  const i = LETTERS.indexOf(choice);
  if (i < 0 || i >= item.order.length) return false;
  return item.order[i] === BY_ID.get(item.qid)!.answer;
}
