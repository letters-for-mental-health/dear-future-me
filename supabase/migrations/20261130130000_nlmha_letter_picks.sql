-- APPLIED LIVE Nov 30, 2026 (Nik approved). Additive: one new table, no existing object touched.
-- /review "Pick for Esme": which cleared letters Nik hand-picked to send to a legislative office.
-- Server-only (service role). RLS on, no policies, no anon/authenticated grants.

create table if not exists public.nlmha_letter_picks (
  letter_id uuid primary key references public.nlmha_letters(id) on delete cascade,
  picked_for text not null default 'esme',
  picked_at timestamptz not null default now()
);
alter table public.nlmha_letter_picks enable row level security;
revoke all on public.nlmha_letter_picks from anon, authenticated;

-- rollback: drop table public.nlmha_letter_picks;
