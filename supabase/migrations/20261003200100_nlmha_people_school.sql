-- APPLIED LIVE by hand (SQL editor), not recorded in migration history. Backfilled from the LMHA repo. Never `supabase db push`.
-- People sync (director/coordinator form): the person's school, with the grade/year stripped by the sync.
alter table public.nlmha_people add column if not exists school text;

-- Same view as before plus `school` (appended last, so create or replace works).
create or replace view public.nlmha_people_public as
  select id, name, role, title, focus, region, bio, photo_path, sort_order, school
  from public.nlmha_people
  where active;
