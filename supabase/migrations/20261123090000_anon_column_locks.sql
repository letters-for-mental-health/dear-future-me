-- Anon column locks, sections 1, 2 and 4 of supabase/pending/20261123090000_anon_column_locks.sql.
-- Applied to the live project by hand on 2026-11-23 (Nik approved in chat) with `supabase db query --linked`,
-- Not recorded in the remote migration history (same as the other hand-applied Nov migrations). Idempotent: safe to run again.
-- Section 3 (testimonials) is NOT here: it would break the stories list in the unreleased iOS app. It stays in pending/.

-- 1. accomplishments: hide delete_key
revoke select on public.accomplishments from anon, authenticated;
grant select (id, content, session_id, created_at) on public.accomplishments to anon, authenticated;
drop policy if exists "Allow deletion with key" on public.accomplishments;

-- 2. thanksgiving_gratitude: hide delete_key
revoke select on public.thanksgiving_gratitude from anon, authenticated;
grant select (id, content, created_at) on public.thanksgiving_gratitude to anon, authenticated;
drop policy if exists "Allow thanksgiving gratitude deletion with key" on public.thanksgiving_gratitude;

-- 4. schools: anon keeps only the public facts; outreach_status and distance_miles go private
revoke select on public.schools from anon;
grant select (id, name, district, city, level, created_at) on public.schools to anon;
