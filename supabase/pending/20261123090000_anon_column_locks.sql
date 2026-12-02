-- Anon column locks (audit D2, 2026-11-23). Sections 1, 2 and 4 APPLIED 2026-11-23 (see migrations/20261123090000_anon_column_locks.sql). Section 3 (testimonials) NOT applied: it would break the iOS stories list.
-- Additive and reversible. No data changes. Run each section on its own; test the site between sections.
--
-- Context (verified in code on main, 2026-11-23):
--   * accomplishments, thanksgiving_gratitude: no app code reads or deletes them (only api/cron/seed-accomplishments.js,
--     which inserts and counts `id` with a content/created_at filter; it prefers the service role). No code uses delete_key.
--     DELETE was already revoked from anon/authenticated by 20261105230000, so delete_key is inert today. The leak is that
--     anon can read the secret, and the old DELETE policies (USING (true)) would let anyone delete every row if a DELETE
--     grant ever came back.
--   * testimonials: src/pages/LandingPage.tsx selects testimonial_content; src/pages/StoriesPage.tsx selects
--     testimonial_id, testimonial_content, tags, filters is_approved, orders created_at, and inserts without returning.
--     Anon already sees approved rows only (policy). user_id (all null today) and author_name (22 of 26 rows set) are readable.
--   * schools: no caller in this repo or the LMHA repo. Moderators read it as `authenticated` (unchanged here).
-- Side effect to know: anon `select=*` on these tables now fails with "permission denied for table"; callers must name columns.
-- Section 0 note: a column-level GRANT only restricts anything once the table-level SELECT is revoked, hence revoke then grant.

-- 1. accomplishments: hide delete_key
revoke select on public.accomplishments from anon, authenticated;
grant select (id, content, session_id, created_at) on public.accomplishments to anon, authenticated;
drop policy if exists "Allow deletion with key" on public.accomplishments;
-- rollback:
--   grant select on public.accomplishments to anon, authenticated;
--   create policy "Allow deletion with key" on public.accomplishments for delete to anon, authenticated using (true);  -- only if you want the old (unsafe) state

-- 2. thanksgiving_gratitude: hide delete_key
revoke select on public.thanksgiving_gratitude from anon, authenticated;
grant select (id, content, created_at) on public.thanksgiving_gratitude to anon, authenticated;
drop policy if exists "Allow thanksgiving gratitude deletion with key" on public.thanksgiving_gratitude;
-- rollback:
--   grant select on public.thanksgiving_gratitude to anon, authenticated;
--   create policy "Allow thanksgiving gratitude deletion with key" on public.thanksgiving_gratitude for delete to anon, authenticated using (true);

-- 3. testimonials: anon loses user_id and author_name (authenticated is untouched so moderators and own-row reads keep working)
revoke select on public.testimonials from anon;
grant select (testimonial_id, testimonial_content, tags, is_approved, created_at) on public.testimonials to anon;
-- rollback: grant select on public.testimonials to anon;

-- 4. schools: anon keeps only the public facts (name, district, city, level); outreach_status and distance_miles go private
revoke select on public.schools from anon;
grant select (id, name, district, city, level, created_at) on public.schools to anon;
-- rollback: grant select on public.schools to anon;

-- Verify after applying (anon key, GET): 
--   /rest/v1/accomplishments?select=id,content&limit=1            -> 200
--   /rest/v1/accomplishments?select=delete_key&limit=1            -> 401/403 permission denied
--   /rest/v1/testimonials?select=testimonial_content&is_approved=eq.true&limit=1 -> 200 ; select=user_id -> denied
--   /rest/v1/schools?select=outreach_status&limit=1               -> denied
-- Then load the landing page and /stories once.
