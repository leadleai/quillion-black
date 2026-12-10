import "server-only";
import { createDecipheriv } from "node:crypto";
import { riddleOpens, type RiddleStage } from "@riddle-config";
import { env } from "../env";
import { SEALED } from "./sealed.generated";

/**
 * The Hollow Meridian's pages live encrypted in sealed.generated.ts, because
 * this repository is public and the pages ARE the answers' trail. They are
 * decrypted here, on the server, with RIDDLE_KEY. Nothing in the repository
 * reveals a door address, an answer or a cipher.
 */
export type RiddlePage = {
  stage: RiddleStage;
  title: string;
  folio: string;
  /** Trusted HTML from the riddle builder. On the ledger, the codex gate sits between the two parts. */
  html: string[];
  footSeal: boolean;
  prompt?: string;
  /** Verifiers for the answer box (they only confirm a word; they never contain an address). */
  keys?: number[];
  gate?: { ok: number; raw: number; codexHtml: string };
};
type Content = { ledger: string; pages: Record<string, RiddlePage>; aliases: Record<string, string>; close: number[] };

let cache: Content | null = null;
function content(): Content {
  if (cache) return cache;
  const key = env.riddleKey;
  if (!/^[0-9a-f]{64}$/.test(key)) throw new Error("RIDDLE_KEY is missing or malformed (64 hex characters).");
  const raw = Buffer.from(SEALED, "base64");
  const d = createDecipheriv("aes-256-gcm", Buffer.from(key, "hex"), raw.subarray(0, 12));
  d.setAuthTag(raw.subarray(12, 28));
  cache = JSON.parse(Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString("utf8")) as Content;
  return cache;
}

/** When a stage opens, or null if it is open now. */
export function opensAt(stage: RiddleStage): Date | null {
  const v = riddleOpens[stage]?.trim();
  if (!v) return null;
  const t = new Date(v);
  if (Number.isNaN(t.getTime())) throw new Error(`riddle.config.ts: "${stage}" is not a valid date: ${v}`);
  return t.getTime() > Date.now() ? t : null;
}

export const ledgerSlug = () => content().ledger;

export type Resolved = { kind: "page"; slug: string; page: RiddlePage } | { kind: "alias"; to: string } | null;

/** A door, an alias of a door, or nothing. A door that has not opened yet is nothing. */
export function resolve(slug: string, ignoreSchedule = false): Resolved {
  const c = content();
  const shut = (stage: RiddleStage) => !ignoreSchedule && opensAt(stage) !== null;
  const page = Object.hasOwn(c.pages, slug) ? c.pages[slug] : undefined;
  if (page) return shut(page.stage) ? null : { kind: "page", slug, page };
  const to = Object.hasOwn(c.aliases, slug) ? c.aliases[slug] : undefined;
  if (to && !shut(c.pages[to].stage)) return { kind: "alias", to };
  return null;
}

function djb2(t: string): number {
  let h = 5381;
  for (let i = 0; i < t.length; i++) h = (Math.imul(h, 33) ^ t.charCodeAt(i)) >>> 0;
  return h;
}

/** Did the visitor type an answer as an address? (Brief §7.4.) Checked on the server only. */
export function isCloseMiss(segment: string): boolean {
  let seg = segment;
  try {
    seg = decodeURIComponent(segment);
  } catch {}
  const tokens = seg.toLowerCase().split(/[^a-z]+/).filter(Boolean);
  const known = new Set(content().close);
  return [...tokens, tokens.join("")].some((t) => t && known.has(djb2(t)));
}
