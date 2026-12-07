import { NextResponse, type NextRequest } from "next/server";
import { isAdmin } from "@/lib/admin";
import { store } from "@/lib/store";

const TABLES = ["payments", "attempts", "registrations", "refunds", "users"] as const;
type Table = (typeof TABLES)[number];

function csv(rows: Array<Record<string, unknown>>): string {
  if (!rows.length) return "";
  const cols = Object.keys(rows[0]).filter((c) => c !== "plan");
  const cell = (v: unknown) => {
    const s = v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v);
    // Quote, and defuse spreadsheet formulas.
    const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
    return `"${safe.replace(/"/g, '""')}"`;
  };
  return [cols.join(","), ...rows.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\n");
}

export async function GET(req: NextRequest) {
  if (!(await isAdmin())) return new NextResponse("Not signed in", { status: 401 });
  const t = req.nextUrl.searchParams.get("table") as Table;
  if (!TABLES.includes(t)) return new NextResponse("Unknown table", { status: 400 });
  const all = await store.listAll();
  return new NextResponse(csv(all[t] as unknown as Array<Record<string, unknown>>), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="quillion-${t}-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
