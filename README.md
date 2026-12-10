# Quillion Black

A paid, timed reasoning test (10 questions, 2 minutes). A score of 90+ unlocks
paid registration for an upcoming skill-based riddle challenge, The Riddle.

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Supabase (Postgres) ·
Razorpay (Orders API + Checkout.js) · Resend · deploys to Vercel.

---

## Run it locally

```bash
npm install
npm run dev            # http://localhost:3000
```

That's enough to walk through the whole flow. **Under `npm run dev`, any service
whose keys are missing is replaced by a clearly-labelled local stand-in:**

| Missing | Stand-in (dev only) |
| --- | --- |
| Razorpay keys | `/dev/checkout`: a themed payment sandbox (marked "Sandbox", collects nothing) that signs a fake payment, which then goes through the real signature check in `/api/payments/verify`. It has a Pay and a Decline button so both outcomes can be tried |
| Supabase keys | A file store at `.data/dev-store.json` that enforces the same rules (unique email, one attempt per payment, no re-answering) |
| Resend key | Emails are saved to `.data/outbox` and shown at `/dev/outbox` |

A production build (`npm run build && npm start`, or Vercel) **refuses to run
without every key** and never uses a stand-in. `/dev/*` returns 404 once real
keys are set.

Delete `.data/` to start afresh.

---

## Set up the real services

### 1. Supabase
1. Create a project at supabase.com.
2. In the SQL editor, run **`supabase/schema.sql`** (safe to re-run).
3. From Project Settings → API, copy the **URL** and the **service_role key**
   into `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.

Row Level Security is on with no policies, so the public anon key can do
nothing. The app uses the service key on the server only.

### 2. Razorpay (start in TEST mode)
1. Dashboard → Account & Settings → API Keys → generate **test** keys
   (`rzp_test_…`) → `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`.
2. Dashboard → Webhooks → add `https://YOUR-DOMAIN/api/webhooks/razorpay`
   with events **`payment.captured`, `payment.failed`, `refund.processed`**, and
   a secret of your choice → `RAZORPAY_WEBHOOK_SECRET`.
   (Webhooks can't reach `localhost`. Test them on a Vercel preview, or through
   a tunnel such as `ngrok`.)
3. Leave `RAZORPAY_MULTI_CURRENCY=false` unless International Payments and
   multi-currency are enabled on your account (see *Currency* below).

Test cards and UPI ids: https://razorpay.com/docs/payments/payments/test-card-upi-details/

### 3. Resend
1. Add and verify your sending domain.
2. Create an API key → `RESEND_API_KEY`.
3. Set `EMAIL_FROM` to an address on that domain. The sender name is always
   "Quillion Black".

### 4. Secrets
- `APP_SECRET`: 32+ random characters. Signs test-attempt links and admin
  sessions. Generate one with
  `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`.
- `ADMIN_PASSWORD`: the password for `/admin`.

Copy `.env.example` to `.env.local` for local use. On Vercel, add the same
variables in Project → Settings → Environment Variables.

---

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `SITE_URL` | yes | Public address used in email links, e.g. `https://quillionblack.com` |
| `RAZORPAY_KEY_ID` | yes | Razorpay key id (public by design) |
| `RAZORPAY_KEY_SECRET` | yes | Signs/verifies checkout; calls the Razorpay API |
| `RAZORPAY_WEBHOOK_SECRET` | yes | Verifies webhook signatures |
| `RAZORPAY_MULTI_CURRENCY` | no | `true` = charge in the visitor's currency; default `false` = charge INR |
| `SUPABASE_URL` | yes | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | yes | Server-only database key |
| `RESEND_API_KEY` | yes | Sends email |
| `EMAIL_FROM` | yes | Sender address on a Resend-verified domain |
| `APP_SECRET` | yes | Signs attempt links and admin sessions |
| `ADMIN_PASSWORD` | no | `/admin` password. If unset, it is `1234`, written in the code (readable by anyone, since this repo is public). Set it to override |
| `RIDDLE_KEY` | yes | Decrypts The Riddle's pages. Must be the key `npm run riddle:build` used (it is in your `.env.local`) |

No secret is ever sent to the browser.

---

## How it works

**Flow:** `/` → `/threshold` (facts, name + email, two checkboxes) → Razorpay
Checkout (or the dev sandbox) → `/payment/verifying` → `/paid` (receipt) →
`/trial` → `/verdict/[id]` → (90+) Razorpay → `/payment/verifying` →
`/sealed/[participantId]`. A failed or declined payment goes to
`/payment/failed`.

**After paying.** Checkout hands the signed result to `/payment/verifying`
(through `sessionStorage`), which shows a short
terminal sequence while `/api/payments/verify` checks it, then moves on. The
receipt page `/paid` shows the item, amount, payment and order ids, time
(IST), and how long the attempt stays valid. The same link is emailed.

**Lost the link?** `/resume` takes an email address and resends the attempt
link if there is an unused paid attempt for it. It always answers the same
way, so it cannot be used to check whether an email has paid. Paying again
while an attempt is unused does not charge: the link is resent instead.

**Sound.** A low synthesised hum (Web Audio, no audio files) plays on every
page by default and carries across pages, because navigation stays inside the
app. Browsers, iOS Safari especially, do not allow sound before the visitor
touches the page, so it starts on the first tap, click or key press. On iOS it
uses the playback audio session, so it plays even with the silent switch on.
It pauses while the tab is hidden. A small "Sound · on" control stays in the
top corner: accessibility rules (WCAG 1.4.2) require a way to stop audio that
plays on its own, and the choice is remembered.

**Payments.** Orders are created only on the server (`/api/checkout`), at a
price computed by the same function that rendered it (`src/lib/money.ts`).
Nothing unlocks until `/api/payments/verify`:
1. checks the HMAC-SHA256 of `order_id|payment_id` with the key secret, and
2. asks Razorpay to confirm the payment is captured, for that order, for that
   amount (capturing it if only authorised).

The webhook does the same work if the browser closes first. Both paths are
idempotent, so neither double-issues an attempt nor double-sends email. A
second registration payment for the same person or email is refunded
automatically.

**The test.** 60 original questions in `src/lib/questions/bank.ts`: 12 each
of pattern/matrix, number sequence, logic, verbal analogy and spatial, four at
each of three difficulties. Each attempt draws two per category, always three
easy, four medium and three hard, ordered easy → hard, with options shuffled
per attempt. Matrix and spatial figures are drawn as SVG on the server.

- Correct answers never leave the server; the browser gets only the current
  question.
- The server tracks the position. An answer for any position except the next
  is ignored, so there is no going back or skipping ahead.
- The deadline is set on the server when the visitor presses Begin (2 minutes,
  plus 5 seconds of grace for the network). Late answers are not counted; the
  attempt is scored when time runs out, when the last answer arrives, or
  whenever it is next read after the deadline.
- A paid attempt works once and expires 30 days after payment if unused.
- Retakes open 24 hours after the previous attempt was submitted.

**Score formula** (`src/lib/questions/engine.ts`, also stated in the Terms):

```
score = round(100 + 15 × (correct − 6) / 1.75), clamped to 55–145
```

| Correct (of 10) | 0 | 1 | 2 | 3 | 4 | **5** | 6 | 7 | 8 | 9 | 10 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Score | 55 | 57 | 66 | 74 | 83 | **91** | 100 | 109 | 117 | 126 | 134 |

The pass mark is 90, so **5/10 passes**. To make it harder, change
`SCORE_MEAN`/`SCORE_SD` (and update the example in `/terms`).

**Currency.** The country comes from Vercel's `x-vercel-ip-country` header;
unknown means INR. Rates come from open.er-api.com (free, no key), cached for
24 hours, and prices are rounded to clean amounts. With
`RAZORPAY_MULTI_CURRENCY=true` the order is created in that currency and the
shown price is what's charged. Otherwise the local price is marked "≈" and the
exact INR charge is shown before payment. If no rate is available, INR is
shown, never a guess. The footer switcher overrides the country.

**Who sees what.** The test token is an HMAC-signed id in an httpOnly cookie,
or in the emailed link. Verdicts open only for the holder of that token.
Registration needs that same token and a server-recorded score of 90+.

**Rate limiting.** Every API route is limited per IP through the
`qb_rate_limit` Postgres function, so the limit holds across serverless
instances. Inputs are validated with Zod. Cookie-carrying POSTs accept only
`application/json`, which a cross-site form cannot send.

**Admin** (`/admin`). Shows payments, attempts, scores, registrations and
refunds, with CSV export per table and a **Refund** button that issues a full
refund through Razorpay. A refund marks the payment refunded, cancels a
registration it paid for, and voids an unused attempt.

**The Riddle** (`/riddle`). The Hollow Meridian, a chain of puzzles that
registered participants solve, page by page, from a poster to a final
encrypted message. No spoilers here, because this repository is public:

- **Participants only.** Paying for registration sets a signed pass cookie;
  the registration email also carries a personal "Enter the Riddle" link for
  other devices, and `/riddle` can resend it. Every riddle request checks
  that the registration is still active, so a refund closes the door. Anyone
  else gets a "participants only" page, and every other riddle address
  answers 404.
- **Nothing in the repository gives it away.** The pages, door addresses and
  ciphers are stored encrypted in `src/lib/riddle/sealed.generated.ts` and
  decrypted on the server with `RIDDLE_KEY`. The poster art is in
  `poster.generated.ts`; its hidden line is added on each request using
  `SITE_URL`. Code under `src/app/riddle` holds no answers.
- **The private source** is the git-ignored folder `riddle-src/`: the
  riddle author's brief and `build.mjs`, which recomputes every cipher,
  checks it against the brief, re-encrypts the finale and writes the two
  generated files (`npm run riddle:build`). **Back that folder and your
  `RIDDLE_KEY` up somewhere safe.** Without them the riddle cannot be
  rebuilt, only served.
- **Time gates.** `riddle.config.ts` holds an opening time for the start
  and for each folio. Before its time, a door answers 404 even to someone
  who knows its address. Empty means open now.
- The pages share the site's layout (hum included) with the riddle's own
  ledger styling, and are `noindex`.

**Pages.** Themed 404 and error pages. The error page tells a visitor who was
paying that nothing is lost and where to look.

**Operator details** live only in **`site.config.ts`**. They appear only on
`/contact`, and empty fields are hidden.

**Easter eggs** (spoilers):
- The landing cursor blinks `READ THE SOURCE` in Morse.
- The page source has a comment with `Base64 → ROT13 → Vigenère (key QUILL)`,
  which decodes to `SELECT THE SILENCE BENEATH THE EYE`.
- Selecting the blank space under the sigil reveals black-on-black text that
  points to `robots.txt`.
- `robots.txt` disallows `/ossuary-of-ink`. That hidden page hints at the
  Konami code, which reveals an extra line on the landing page.
- A styled message waits in the browser console.

---

## Before going live

- [ ] Fill in **`site.config.ts`**: operator name, address, support email,
      phone, hours, jurisdiction city. Razorpay's website review expects
      contact details, terms, refunds, privacy and pricing to be visible.
- [ ] Create the production Supabase project and run `supabase/schema.sql`.
- [ ] Switch Razorpay to **live keys** and add the **live webhook**, with the
      three events and its own secret.
- [ ] **Enable International Payments** on Razorpay if you want foreign
      cards. Set `RAZORPAY_MULTI_CURRENCY=true` only once multi-currency is
      enabled.
- [ ] Confirm with Razorpay that a paid skill-test leading to a future
      challenge is acceptable for your merchant category. They may ask for
      documents.
- [ ] Verify your sending domain in Resend and set `EMAIL_FROM`.
- [ ] Set a long random `APP_SECRET` and a strong `ADMIN_PASSWORD`.
- [ ] Set `SITE_URL` to the real domain.
- [ ] Make a real ₹99 payment and refund it from `/admin`; check both emails
      arrive and the webhook marks the refund processed.
- [ ] If you are GST-registered, check whether receipts need your legal name
      and GSTIN (the email template has a quiet footer for this).
- [ ] **The Riddle:** put the real contact address in `CONTACT` at the top
      of `riddle-src/build.mjs`, run `npm run riddle:build`, and commit the
      two regenerated files. (The final message names it; a placeholder is
      there now.)
- [ ] **The Riddle:** add `RIDDLE_KEY` (from `.env.local`) to Vercel, set the
      opening times in `riddle.config.ts`, and check the facts the knowledge
      folios rely on against two sources, as the riddle's brief asks.
- [ ] **The Riddle:** have two people play it cold before launch, and note
      where they get stuck.
- [ ] Read the Terms, Refund and Privacy pages once more against what you
      actually intend to do. They are written to match this build.

## Commands

```bash
npm run dev        # development
npm run build      # production build
npm start          # serve the production build
npm run lint
npx tsc --noEmit   # typecheck
npm run riddle:build   # rebuild The Riddle's encrypted pages (needs riddle-src/)
```
