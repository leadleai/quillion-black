import "server-only";

/**
 * Server configuration. Nothing here is ever sent to the browser except
 * RAZORPAY_KEY_ID (which Razorpay designs to be public).
 *
 * In `next dev`, a missing service falls back to a local stand-in so the
 * whole flow can be walked without accounts. In production every one of
 * them is required: a request that needs a missing value fails loudly
 * rather than faking it. Values are read lazily so `next build` itself
 * does not need the secrets.
 */
const isProd = process.env.NODE_ENV === "production";

function read(name: string): string {
  return (process.env[name] ?? "").trim();
}

function required(name: string, group: string): string {
  const v = read(name);
  if (!v && isProd) throw new Error(`Missing ${name} (${group}). Set it in the Vercel project settings.`);
  return v;
}

export const env = {
  isProd,
  get siteUrl() {
    return (read("SITE_URL") || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000")).replace(/\/$/, "");
  },
  razorpay: {
    get keyId() {
      return required("RAZORPAY_KEY_ID", "Razorpay");
    },
    get keySecret() {
      return required("RAZORPAY_KEY_SECRET", "Razorpay");
    },
    get webhookSecret() {
      return required("RAZORPAY_WEBHOOK_SECRET", "Razorpay");
    },
    get multiCurrency() {
      return read("RAZORPAY_MULTI_CURRENCY").toLowerCase() === "true";
    },
  },
  supabase: {
    get url() {
      return required("SUPABASE_URL", "Supabase");
    },
    get serviceKey() {
      return required("SUPABASE_SERVICE_ROLE_KEY", "Supabase");
    },
  },
  email: {
    get resendKey() {
      return required("RESEND_API_KEY", "Resend");
    },
    get from() {
      return required("EMAIL_FROM", "Resend");
    },
  },
  get appSecret() {
    return required("APP_SECRET", "secrets") || "dev-only-secret-do-not-use-in-production";
  },
  /** Decrypts The Riddle's pages (src/lib/riddle/sealed.generated.ts). 64 hex characters. */
  get riddleKey() {
    return required("RIDDLE_KEY", "The Riddle");
  },
  /**
   * WARNING (owner's explicit choice): "1234" is hardcoded and this repo is
   * public, so anyone can read it. Setting ADMIN_PASSWORD overrides it.
   */
  get adminPassword() {
    return read("ADMIN_PASSWORD") || "1234";
  },
};

/** Development stand-ins: only outside production, only when that service's keys are missing. */
export const devFallback = {
  payments: !isProd && !(read("RAZORPAY_KEY_ID") && read("RAZORPAY_KEY_SECRET")),
  database: !isProd && !(read("SUPABASE_URL") && read("SUPABASE_SERVICE_ROLE_KEY")),
  email: !isProd && !read("RESEND_API_KEY"),
};
