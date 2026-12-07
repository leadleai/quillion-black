import "server-only";
import { devFallback } from "../env";
import { memoryStore } from "./memory";
import { supabaseStore } from "./supabase";

export * from "./types";

/** Supabase whenever it is configured; the local stand-in only in dev without keys. */
export const store = devFallback.database ? memoryStore : supabaseStore;
