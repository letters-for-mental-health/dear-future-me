-- DFM app Phase 3 (DFM_APP_PLAN.md §4 items 3–4): Community in the app.
-- Additive only; safe to re-run. Requires 20261016000000_voice_entries.sql
-- (community_counts reads voice_entries) and the society graduation migration.
--
--   A. testimonials: define the drifted `tags` column; moderators (rows in
--      society_moderators) may read every row, approve / edit, and delete.
--      Anon / authenticated keep exactly what they have today: approved rows,
--      own rows, and the pending-only insert from 20261004000000.
--   B. community_counts(): {letters, stories} for the app's counter, callable
--      by anon. Replaces nothing yet: count_community_letters() stays for the
--      website until it switches.
--
-- Until this is applied the app degrades: the community count is hidden and
-- Moderate → Stories shows "Not available yet".

begin;

-- ===========================================================================
-- A. testimonials moderation
-- ===========================================================================

-- A1. The site reads and the app shows `tags`, but no migration defines it
--     (dashboard drift). No-op where it already exists.
alter table public.testimonials
  add column if not exists tags text[] default '{}'::text[];

-- A2. Moderators see every row (pending included), so the app can list what
--     is waiting. Same membership check as the society_letters moderator
--     policies; society_moderators' own-row select policy lets it see itself.
drop policy if exists "testimonials_mod_select" on public.testimonials;
create policy "testimonials_mod_select" on public.testimonials
  for select to authenticated
  using (exists (select 1 from public.society_moderators m where m.user_id = auth.uid()));

-- A3. Approve (is_approved = true) or fix a typo. Nobody else has an update
--     policy, so authors still cannot approve their own story.
drop policy if exists "testimonials_mod_update" on public.testimonials;
create policy "testimonials_mod_update" on public.testimonials
  for update to authenticated
  using (exists (select 1 from public.society_moderators m where m.user_id = auth.uid()))
  with check (exists (select 1 from public.society_moderators m where m.user_id = auth.uid()));

-- A4. Remove a story for good.
drop policy if exists "testimonials_mod_delete" on public.testimonials;
create policy "testimonials_mod_delete" on public.testimonials
  for delete to authenticated
  using (exists (select 1 from public.society_moderators m where m.user_id = auth.uid()));

-- A5. The grant below is only safe with RLS on (it is on since
--     20250609040904; repeated here so this file never depends on that).
alter table public.testimonials enable row level security;

grant select, update, delete on public.testimonials to authenticated;

-- ===========================================================================
-- B. community_counts()
-- ===========================================================================
-- letters = every letter kept in the shared notebook (voice_entries, kind
-- letter, not deleted; app and website) + approved US letters to society
-- (the app is US only; India gets its own count when it ships).
-- stories = approved testimonials. Security definer so anon gets the two
-- numbers and nothing else (no rows, no user ids).

create or replace function public.community_counts()
returns json
language sql
stable
security definer
set search_path = ''
as $$
  select json_build_object(
    'letters',
      (select count(*) from public.voice_entries where kind = 'letter' and deleted_at is null)
      + (select count(*) from public.society_letters where status = 'approved' and edition = 'us'),
    'stories',
      (select count(*) from public.testimonials where is_approved = true)
  );
$$;

revoke all on function public.community_counts() from public, anon, authenticated;
grant execute on function public.community_counts() to anon, authenticated;

commit;

-- Check (any client, anon key):
--   POST /rest/v1/rpc/community_counts {}  →  {"letters": n, "stories": m}
-- RLS probe (a signed-in NON-moderator):
--   PATCH /rest/v1/testimonials?testimonial_id=eq.<id>  {"is_approved": true}
--   Prefer: return=representation  →  200 []   (nothing updated)
