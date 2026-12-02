-- APPLIED LIVE 2026-11-05 (supabase db query). Verified: no-consent insert 401, consented insert 201, anon read 401.
--
-- ILMHA student newsletter sign-ups. Additive only; touches no DFM object.
-- Deliberately NOT linked to nlmha_letters: no letter id, so letters stay anonymous.
--   Browser (anon / authenticated): INSERT of 5 columns only, consent must be true. No select/update/delete.
--   Server (service_role): reads, and sets unsubscribed_at.
-- A duplicate email makes the insert fail with 23505; the site treats that as success.

create extension if not exists citext with schema extensions;

create table if not exists public.nlmha_newsletter_signups (
  id              uuid primary key default gen_random_uuid(),
  email           extensions.citext not null unique,
  first_name      text,
  club            text,
  source          text not null check (source in ('write', 'home')),
  consent         boolean not null,
  created_at      timestamptz not null default now(),
  unsubscribed_at timestamptz,
  constraint nlmha_newsletter_email_format check (length(email::text) <= 254 and email::text ~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  constraint nlmha_newsletter_first_name_len check (first_name is null or length(first_name) <= 100),
  constraint nlmha_newsletter_club_len check (club is null or length(club) <= 100)
);

alter table public.nlmha_newsletter_signups enable row level security;

drop policy if exists nlmha_newsletter_insert on public.nlmha_newsletter_signups;
create policy nlmha_newsletter_insert on public.nlmha_newsletter_signups
  for insert to anon, authenticated
  with check (consent = true);

-- Column-level grant, same pattern as nlmha_letters: anon cannot set id, created_at or unsubscribed_at.
revoke all on public.nlmha_newsletter_signups from anon, authenticated;
grant insert (email, first_name, club, source, consent) on public.nlmha_newsletter_signups to anon, authenticated;
grant all on public.nlmha_newsletter_signups to service_role;

-- Unsubscribe by hand (service role / SQL editor):
--   update public.nlmha_newsletter_signups set unsubscribed_at = now() where email = 'someone@example.com';

-- ROLLBACK (drops every sign-up; export first if any exist):
--   drop table if exists public.nlmha_newsletter_signups;
--   -- leave the citext extension installed; other things may use it.
