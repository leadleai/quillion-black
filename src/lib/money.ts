import "server-only";
import { env } from "./env";

/** Base prices, in rupees. These are the only prices. */
export const PRICES_INR = { test: 99, registration: 399 } as const;
export type Purpose = keyof typeof PRICES_INR;

/**
 * Currencies offered in the switcher. Kept to currencies Razorpay supports
 * with 0 or 2 decimal places (3-decimal currencies like KWD are left out).
 */
export const CURRENCIES: Record<string, { symbol: string; exponent: 0 | 2 }> = {
  INR: { symbol: "₹", exponent: 2 },
  USD: { symbol: "$", exponent: 2 },
  EUR: { symbol: "€", exponent: 2 },
  GBP: { symbol: "£", exponent: 2 },
  AED: { symbol: "AED ", exponent: 2 },
  SGD: { symbol: "S$", exponent: 2 },
  AUD: { symbol: "A$", exponent: 2 },
  CAD: { symbol: "C$", exponent: 2 },
  NZD: { symbol: "NZ$", exponent: 2 },
  CHF: { symbol: "CHF ", exponent: 2 },
  SAR: { symbol: "SAR ", exponent: 2 },
  QAR: { symbol: "QAR ", exponent: 2 },
  MYR: { symbol: "RM", exponent: 2 },
  HKD: { symbol: "HK$", exponent: 2 },
  SEK: { symbol: "kr ", exponent: 2 },
  ZAR: { symbol: "R", exponent: 2 },
  NPR: { symbol: "Rs ", exponent: 2 },
  LKR: { symbol: "Rs ", exponent: 2 },
  BDT: { symbol: "৳", exponent: 2 },
  JPY: { symbol: "¥", exponent: 0 },
};

const COUNTRY_CURRENCY: Record<string, string> = {
  IN: "INR", US: "USD", GB: "GBP", AE: "AED", SG: "SGD", AU: "AUD", CA: "CAD", NZ: "NZD",
  CH: "CHF", SA: "SAR", QA: "QAR", MY: "MYR", HK: "HKD", SE: "SEK", ZA: "ZAR", NP: "NPR",
  LK: "LKR", BD: "BDT", JP: "JPY",
  DE: "EUR", FR: "EUR", IT: "EUR", ES: "EUR", NL: "EUR", BE: "EUR", IE: "EUR", PT: "EUR",
  AT: "EUR", FI: "EUR", GR: "EUR", LU: "EUR", SK: "EUR", SI: "EUR", EE: "EUR", LV: "EUR",
  LT: "EUR", CY: "EUR", MT: "EUR", HR: "EUR",
};

/** Country → currency. Unknown country → INR (the base); known but unlisted → USD. */
export function currencyForCountry(country: string | null | undefined): string {
  if (!country) return "INR";
  return COUNTRY_CURRENCY[country.toUpperCase()] ?? "USD";
}

export function isSupportedCurrency(c: string | undefined | null): c is string {
  return !!c && c in CURRENCIES;
}

/** INR → X rates from a free, keyless API, cached for 24 hours. */
async function inrRates(): Promise<Record<string, number> | null> {
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/INR", { next: { revalidate: 86400 } });
    if (!res.ok) return null;
    const body = (await res.json()) as { result?: string; rates?: Record<string, number> };
    return body.result === "success" && body.rates ? body.rates : null;
  } catch {
    return null;
  }
}

/** Clean local price: x.x9 under 20, whole-minus-a-cent under 200, two significant figures above. */
function cleanRound(value: number, exponent: 0 | 2): number {
  if (exponent === 0) return Math.max(10, Math.round(value / 10) * 10);
  if (value < 20) return Math.max(0.49, Math.round(value * 10) / 10 - 0.01);
  if (value < 200) return Math.round(value) - 0.01;
  const mag = 10 ** (Math.floor(Math.log10(value)) - 1);
  return Math.round(value / mag) * mag;
}

export function formatMoney(amount: number, currency: string): string {
  const c = CURRENCIES[currency] ?? { symbol: `${currency} `, exponent: 2 };
  const fixed = amount.toLocaleString("en-IN", {
    minimumFractionDigits: c.exponent === 0 || Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: c.exponent,
  });
  return `${c.symbol}${fixed}`;
}

export type Quote = {
  purpose: Purpose;
  inr: number;
  /** What the visitor sees in their currency (may equal INR). */
  localCurrency: string;
  localAmount: number;
  fxRate: number | null;
  /** What Razorpay will actually charge. */
  chargeCurrency: string;
  chargeAmount: number;
  chargeMinor: number;
  /** True when the local price is only an approximation of an INR charge. */
  approximate: boolean;
  /** Human text, e.g. "$1.19" or "≈ $1.19". */
  display: string;
  /** Always the exact amount charged, e.g. "₹99". */
  chargeDisplay: string;
};

/**
 * One function decides every price shown and charged, so they can never
 * disagree. Called when rendering and again when creating the order.
 */
export async function quote(purpose: Purpose, wanted: string): Promise<Quote> {
  const inr = PRICES_INR[purpose];
  let local = isSupportedCurrency(wanted) ? wanted : "INR";
  let localAmount: number = inr;
  let fxRate: number | null = null;

  if (local !== "INR") {
    const rates = await inrRates();
    const rate = rates?.[local];
    if (rate) {
      fxRate = rate;
      localAmount = cleanRound(inr * rate, CURRENCIES[local].exponent);
    } else {
      local = "INR"; // no rate available: show the real price, never a guess
    }
  }

  const chargeLocal = local !== "INR" && env.razorpay.multiCurrency;
  const chargeCurrency = chargeLocal ? local : "INR";
  const chargeAmount = chargeLocal ? localAmount : inr;
  const exponent = CURRENCIES[chargeCurrency].exponent;
  const approximate = local !== "INR" && !chargeLocal;

  return {
    purpose,
    inr,
    localCurrency: local,
    localAmount,
    fxRate,
    chargeCurrency,
    chargeAmount,
    chargeMinor: Math.round(chargeAmount * 10 ** exponent),
    approximate,
    display: `${approximate ? "≈ " : ""}${formatMoney(localAmount, local)}`,
    chargeDisplay: formatMoney(chargeAmount, chargeCurrency),
  };
}
