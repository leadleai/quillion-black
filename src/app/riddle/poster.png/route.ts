import type { NextRequest } from "next/server";
import { env } from "@/lib/env";
import { isOperator, riddleAccess } from "@/lib/riddle/access";
import { ledgerSlug, opensAt } from "@/lib/riddle/content";
import { POSTER_PNG } from "@/lib/riddle/poster.generated";

/**
 * The poster, byte for byte, with one line after the PNG's end: the base64
 * of the ledger's full address (brief §5, stage 0). Image viewers ignore it.
 */
export async function GET(req: NextRequest) {
  if (!(await riddleAccess()) || (opensAt("start") && !(await isOperator()))) return new Response("Not found", { status: 404 });
  const origin = env.isProd ? env.siteUrl : req.nextUrl.origin;
  const hidden = Buffer.from(`${origin}/riddle/${ledgerSlug()}/`).toString("base64");
  const body = Buffer.concat([Buffer.from(POSTER_PNG, "base64"), Buffer.from(`\n${hidden}`)]);
  return new Response(body, {
    headers: {
      "Content-Type": "image/png",
      "Content-Length": String(body.length),
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
