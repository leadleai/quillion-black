-- Quillion Black — database schema for Supabase (Postgres).
-- Run once in the Supabase SQL editor (safe to re-run).
--
-- The app talks to the database only from the server, with the service-role
-- key. Row Level Security is ON with no policies, so the public anon key can
-- read or write nothing.

create extension if not exists pgcrypto;

-- ── users ────────────────────────────────────────────────────────────
create table if not exists users (
  id          uuid primary key default gen_random_uuid(),
  email       text not null unique,            -- always stored lowercased
  name        text not null,
  country     text,                            -- approximate, for currency only
  created_at  timestamptz not null default now()
);

-- ── payments ─────────────────────────────────────────────────────────
create table if not exists payments (
  id                   uuid primary key default gen_random_uuid(),
  user_id              uuid not null references users(id),
  purpose              text not null check (purpose in ('test', 'registration')),
  razorpay_order_id    text not null unique,
  razorpay_payment_id  text unique,
  amount_minor         integer not null,       -- in the charged currency's smallest unit
  currency             text not null,
  inr_amount           numeric(10,2) not null, -- the INR base price
  fx_rate              numeric(18,8),          -- INR → charged currency, when converted
  display_price        text not null,          -- exactly what the visitor saw
  status               text not null default 'created'
                       check (status in ('created', 'paid', 'failed', 'refunded')),
  attempt_id           uuid,                   -- registration: the qualifying attempt
  reg_name             text,                   -- registration: name/email as entered
  reg_email            text,
  verified_at          timestamptz,
  created_at           timestamptz not null default now()
);
create index if not exists payments_user_idx on payments(user_id);

-- ── attempts ─────────────────────────────────────────────────────────
create table if not exists attempts (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references users(id),
  payment_id    uuid not null unique references payments(id),  -- one payment, one attempt
  status        text not null default 'unused'
                check (status in ('unused', 'in_progress', 'submitted', 'expired', 'void')),
  plan          jsonb,                         -- chosen questions + option order (server only)
  expires_at    timestamptz not null,          -- unused token lifetime (30 days)
  started_at    timestamptz,
  deadline_at   timestamptz,
  submitted_at  timestamptz,
  raw_score     integer,
  iq_score      integer,
  created_at    timestamptz not null default now()
);
create index if not exists attempts_user_idx on attempts(user_id);

-- ── answers ──────────────────────────────────────────────────────────
create table if not exists answers (
  id           bigserial primary key,
  attempt_id   uuid not null references attempts(id) on delete cascade,
  position     integer not null,
  question_id  text not null,
  choice       text,                           -- null = no answer before time ran out
  is_correct   boolean not null,
  answered_at  timestamptz not null default now(),
  unique (attempt_id, position)                -- no going back, no answering twice
);

-- ── registrations ────────────────────────────────────────────────────
create table if not exists registrations (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null unique references users(id),
  email           text not null unique,         -- one registration per email
  name            text not null,
  attempt_id      uuid not null references attempts(id),
  payment_id      uuid not null unique references payments(id),
  participant_id  text not null unique,
  status          text not null default 'active' check (status in ('active', 'refunded')),
  created_at      timestamptz not null default now()
);

-- ── refunds ──────────────────────────────────────────────────────────
create table if not exists refunds (
  id                  uuid primary key default gen_random_uuid(),
  payment_id          uuid not null references payments(id),
  razorpay_refund_id  text unique,
  amount_minor        integer not null,
  status              text not null default 'pending' check (status in ('pending', 'processed', 'failed')),
  reason              text,
  initiated_by        text not null,            -- 'admin' | 'webhook'
  created_at          timestamptz not null default now(),
  processed_at        timestamptz
);

-- ── webhook_events: makes webhook handling idempotent ────────────────
create table if not exists webhook_events (
  id           text primary key,               -- x-razorpay-event-id
  event        text not null,
  received_at  timestamptz not null default now()
);

-- ── rate_limits: fixed-window limiter shared by all serverless instances ─
create table if not exists rate_limits (
  key           text primary key,
  window_start  timestamptz not null,
  hits          integer not null
);

create or replace function qb_rate_limit(p_key text, p_limit integer, p_window_seconds integer)
returns boolean
language plpgsql
as $$
declare
  current_hits integer;
begin
  insert into rate_limits as r (key, window_start, hits)
  values (p_key, now(), 1)
  on conflict (key) do update
    set hits = case when r.window_start < now() - make_interval(secs => p_window_seconds)
                    then 1 else r.hits + 1 end,
        window_start = case when r.window_start < now() - make_interval(secs => p_window_seconds)
                    then now() else r.window_start end
  returning hits into current_hits;
  return current_hits <= p_limit;
end;
$$;

-- ── Lock everything down: server (service role) only ─────────────────
alter table users          enable row level security;
alter table payments       enable row level security;
alter table attempts       enable row level security;
alter table answers        enable row level security;
alter table registrations  enable row level security;
alter table refunds        enable row level security;
alter table webhook_events enable row level security;
alter table rate_limits    enable row level security;
revoke execute on function qb_rate_limit(text, integer, integer) from public, anon, authenticated;
