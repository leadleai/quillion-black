/** A tiny, non-secret checksum (djb2). It only confirms; it never holds an address. */
export function djb2(t: string): number {
  let h = 5381;
  for (let i = 0; i < t.length; i++) h = (Math.imul(h, 33) ^ t.charCodeAt(i)) >>> 0;
  return h;
}
