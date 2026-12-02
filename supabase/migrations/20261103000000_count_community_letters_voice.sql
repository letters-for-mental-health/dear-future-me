-- The site and the app now save letters to voice_entries (journals is no longer
-- written), so count letters there. Requires 20261102000000_voice_entries_shared.sql.
create or replace function public.count_community_letters()
returns integer
language sql
stable
security definer
set search_path to ''
as $$
  select count(*)::integer from public.voice_entries
  where kind = 'letter' and deleted_at is null;
$$;
