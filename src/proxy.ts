import { NextResponse, type NextRequest } from "next/server";

/**
 * Passes the requested path to The Riddle's "Nothing stands here" page, which
 * needs it to tell a visitor who typed an answer as an address that they are
 * close (a not-found page cannot read the URL otherwise). Runs only on /riddle.
 */
export function proxy(req: NextRequest) {
  const headers = new Headers(req.headers);
  headers.set("x-qb-path", req.nextUrl.pathname);
  return NextResponse.next({ request: { headers } });
}

export const config = { matcher: ["/riddle/:path*"] };
