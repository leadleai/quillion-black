/**
 * The Riddle (The Hollow Meridian): when each part opens.
 *
 * Each value is a date and time with its offset, e.g. "2027-01-15T18:00+05:30"
 * (18:00 IST). Before its time, that part answers as if it does not exist:
 * the server returns "Nothing stands here", so nobody can open it early.
 * Leave a value empty ("") to open that part straight away.
 *
 * "start" opens the poster and the ledger. The folios follow the riddle's own
 * numbering, which has no Folio V. A folio should not open before the one
 * that leads to it.
 */
export type RiddleStage =
  | "start" | "folio3" | "folio4" | "folio6" | "folio7" | "folio8" | "folio9" | "folio10" | "folio11";

export const riddleOpens: Record<RiddleStage, string> = {
  start: "",
  folio3: "",
  folio4: "",
  folio6: "",
  folio7: "",
  folio8: "",
  folio9: "",
  folio10: "",
  folio11: "",
};
