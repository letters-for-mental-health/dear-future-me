-- APPLIED LIVE by hand (SQL editor), not recorded in migration history. Backfilled from the LMHA repo. Never `supabase db push`.
-- Club sync (form sheet): the "Where is your organization based?" answer as typed.
-- A club whose answer is unchanged and already has lat/lng is not geocoded again.
alter table public.nlmha_clubs add column if not exists location_raw text;
