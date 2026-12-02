-- APPLIED LIVE with the /review page rollout (additive; two new tables, no existing object touched).
-- ILMHA /review page: reviewer decisions + login-attempt backoff. Additive only.
-- Server-only (service role). RLS on, no policies, no anon/authenticated grants.

create table if not exists public.nlmha_letter_reviews (
  letter_id uuid primary key references public.nlmha_letters(id) on delete cascade,
  decision text not null check (decision in ('ok', 'flagged')),
  note text check (note is null or char_length(note) <= 300),
  decided_at timestamptz not null default now(),
  -- Flag alert row for the LMHA hub (the site has no email sender). Set when someone has seen it.
  alert_ack_at timestamptz
);
alter table public.nlmha_letter_reviews enable row level security;
revoke all on public.nlmha_letter_reviews from anon, authenticated;

create table if not exists public.nlmha_review_attempts (
  ip_hash text primary key,
  fails int not null default 0,
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.nlmha_review_attempts enable row level security;
revoke all on public.nlmha_review_attempts from anon, authenticated;

-- rollback: drop table public.nlmha_review_attempts; drop table public.nlmha_letter_reviews;
