import "server-only";
import { cookies, headers } from "next/headers";
import { COOKIE_CURRENCY } from "./http";
import { currencyForCountry, isSupportedCurrency } from "./money";

/** Visitor's approximate country, from Vercel's edge header (absent locally). */
export async function visitorCountry(): Promise<string | null> {
  const c = (await headers()).get("x-vercel-ip-country");
  return c && /^[A-Z]{2}$/.test(c) ? c : null;
}

/** The footer switcher's choice wins; otherwise the country's currency; otherwise INR. */
export async function visitorCurrency(): Promise<string> {
  const chosen = (await cookies()).get(COOKIE_CURRENCY)?.value;
  if (isSupportedCurrency(chosen)) return chosen;
  return currencyForCountry(await visitorCountry());
}
