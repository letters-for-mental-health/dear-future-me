-- PARTLY APPLIED 2026-11-05: sections 1-3 and 5-9 are applied (see migrations/20261105230000_*). Section 4 waits on a 7-day API log check; section 10 is decisions.
-- PROPOSED, NOT APPLIED. Draft written 2026-11-04 for Nik to review.
-- Target: shared Supabase project kvktxfflleowpopjnkun (Dear Future Me + LMHA/ILMHA).
-- Companion: supabase-audit.md (same folder) explains every item.
--
-- Rules this file follows
--   * No DROP TABLE / COLUMN, no DELETE / UPDATE / TRUNCATE of data, no row touched.
--   * Sections 1-9 are SAFE: comments, indexes, privilege trims, policy renames, duplicate policy
--     cleanup, two service-role-only views. Section 10 is DECISIONS and is entirely commented out.
--   * Every statement has a "why" and a "rollback" line. Roll back by running the rollback line.
--   * Apply by hand in the SQL editor, one section at a time, and re-test the sites after sections
--     2-5 (privilege changes): DFM sign-in, /stories, /society, notebook; LMHA home, /about, letter form.
--   * Never `supabase db push`. After applying, the migration-history repair below is a separate step.
--
-- Migration history repair (history table only, no schema change; Nik runs it, not part of this file):
--   supabase migration repair --status applied 20261004000000 20261004010000 --linked
--   (add 20261003200000 20261003200100 20261020000000 once those three files are copied into the
--    DFM migrations folder, see supabase-audit.md section 4)
--
-- Before section 4 and 10: check Supabase Dashboard > Logs > API for 7 days of calls to the
-- functions and tables named there. Nothing in the current repos calls them.


-- ===========================================================================
-- 1. SAFE: owner labels (COMMENT ON). Shows in the dashboard table editor and in ops_object_inventory.
-- ===========================================================================
-- Why: one shared project, two apps, no prefix on DFM tables. The comment is the owner map.
-- Rollback: comment on <object> is null;   (voice_entries already has a comment; left untouched)

comment on table public.accomplishments is 'owner=DFM; status=active; anon insert, daily cron seeds samples (api/cron/seed-accomplishments.js)';
comment on table public.api_keys is 'owner=DFM Voice API; status=active; SQL lives on origin/voice-os-hackathon, not on the site branch';
comment on table public.feedback is 'owner=DFM; status=active; anon insert from /feedback';
comment on table public.future_letters is 'owner=DFM; status=legacy, unused by code; no migration in any repo; do not delete';
comment on table public.journals is 'owner=DFM; status=legacy after voice_entries; import_journals() copies rows, keeps originals';
comment on table public.letter_counts is 'owner=DFM; status=legacy, unused by code; 2 rows where 1 was expected';
comment on table public.letters is 'owner=DFM; status=legacy, unused by code; anonymous rows are publicly readable (see audit S2)';
comment on table public.nlmha_clubs is 'owner=LMHA; status=active; synced daily from the clubs form sheet by Vercel cron; server only';
comment on table public.nlmha_highlights is 'owner=LMHA; status=active; weekly featured club, holds upload_token; server only';
comment on table public.nlmha_letters is 'owner=LMHA; status=active; insert-only from browser (4 columns); safeguarding trigger + 200/hour cap; review via nlmha_letters_review_queue';
comment on table public.nlmha_people is 'owner=LMHA; status=active; synced daily from the directors/coordinators sheets; server only';
comment on table public.profiles is 'owner=DFM; status=active; created by handle_new_user() on signup';
comment on table public.schools is 'owner=DFM; status=reference data (26 outreach schools); moderators write, public read; not queried by src/';
comment on table public.sessions is 'owner=DFM; status=legacy, unused by code; no migration in any repo; do not delete';
comment on table public.society_letter_submissions is 'owner=DFM; status=active; append-only rate-limit ledger written by trigger only';
comment on table public.society_letters is 'owner=DFM (US + India editions); status=active; moderated letters to society';
comment on table public.society_moderators is 'owner=DFM; status=active; allowlist used by society_letters, testimonials and schools policies';
comment on table public.survey_completions is 'owner=DFM; status=legacy, unused by code; no migration in any repo; do not delete';
comment on table public.testimonials is 'owner=DFM; status=active; anon insert as pending, moderators approve';
comment on table public.thanksgiving_gratitude is 'owner=DFM; status=campaign (2024); anon insert';
comment on table public.vision_boards is 'owner=DFM; status=legacy, unused by code; do not delete';

comment on view public.nlmha_clubs_public is 'owner=LMHA; public view, owner rights on purpose; active clubs, no sheet_key';
comment on view public.nlmha_highlight_current is 'owner=LMHA; public view, owner rights on purpose; latest week, no token columns';
comment on view public.nlmha_people_public is 'owner=LMHA; public view, owner rights on purpose; active people, no sheet_key or source URL';
comment on view public.nlmha_stats_public is 'owner=shared (DFM AllianceBanner + LMHA site + Nik stats scripts); aggregate counts only';
comment on view public.nlmha_letters_review_queue is 'owner=LMHA; service_role only; contains letter text; safeguarding review queue';
comment on view public.society_letters_public is 'owner=DFM; public view, owner rights on purpose; approved letters, no user_id';


-- ===========================================================================
-- 2. SAFE: remove privileges nothing uses (TRUNCATE, TRIGGER, REFERENCES) from anon + authenticated
-- ===========================================================================
-- Why: Supabase default grants give anon and authenticated ALL on every public table. RLS does not
-- govern TRUNCATE, and REST never needs TRIGGER or REFERENCES. Pure defense in depth.
-- Rollback: run the same loop with `grant truncate, references, trigger on ... to anon, authenticated`.
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('revoke truncate, references, trigger on public.%I from anon, authenticated', t);
  end loop;
end $$;


-- ===========================================================================
-- 3. SAFE: trim table privileges to what each policy set actually allows
-- ===========================================================================
-- Why: RLS already blocks these; revoking makes the contract two-layered and makes a future
-- accidental "using (true)" policy harmless for anon. Side effect: anon gets 42501 "permission
-- denied" instead of an empty [] on these tables (update the india-launch.md probe loop).
-- Test first: DFM sign-up/sign-in, /notebook, /society/write, /society/moderate, /stories.
-- Rollback for each: grant all on <table> to anon;   (and authenticated where noted)

-- 3a. Tables anon must never touch (no anon policy exists).
revoke all on public.api_keys, public.journals, public.profiles, public.society_letters,
              public.society_moderators, public.society_letter_submissions, public.voice_entries
  from anon;
-- rollback: grant all on public.api_keys, public.journals, public.profiles, public.society_letters,
--                        public.society_moderators, public.society_letter_submissions, public.voice_entries to anon;

-- 3b. Anon may only read approved testimonials and read/insert elsewhere; no update/delete anywhere.
revoke update, delete on public.testimonials, public.accomplishments, public.feedback, public.letter_counts,
                        public.letters, public.thanksgiving_gratitude, public.vision_boards,
                        public.future_letters, public.sessions, public.survey_completions, public.schools
  from anon;
revoke insert on public.schools from anon;
-- rollback: grant update, delete on <those tables> to anon;  grant insert on public.schools to anon;

-- 3c. Legacy tables: signed-in users also never update or delete them (no such policies).
revoke update, delete on public.letters, public.accomplishments, public.feedback, public.letter_counts,
                        public.thanksgiving_gratitude, public.vision_boards, public.future_letters,
                        public.sessions, public.survey_completions
  from authenticated;
-- rollback: grant update, delete on <those tables> to authenticated;


-- ===========================================================================
-- 4. SAFE (after checking API logs): functions clients should never call
-- ===========================================================================
-- Why: SECURITY DEFINER functions in public are callable by anon through /rest/v1/rpc. These bypass
-- RLS (export_*) or are trigger/internal helpers. Trigger functions do not need EXECUTE at fire time.
-- Kept callable on purpose: community_counts, count_community_letters, import_journals (checks auth.uid()).
-- Rollback for each: grant execute on function <sig> to anon, authenticated;
revoke execute on function public.export_accomplishments()  from public, anon, authenticated;
revoke execute on function public.export_future_letters()   from public, anon, authenticated;
revoke execute on function public.export_survey_data()      from public, anon, authenticated;
revoke execute on function public.export_vision_boards()    from public, anon, authenticated;
revoke execute on function public.handle_new_user()         from public, anon, authenticated;
revoke execute on function public.society_letters_rate_limit() from public, anon, authenticated;
revoke execute on function public.check_profanity()         from public, anon, authenticated;
revoke execute on function public.voice_entries_touch()     from public, anon, authenticated;
-- rollback example: grant execute on function public.export_accomplishments() to anon, authenticated;
-- (repeat for each line above)


-- ===========================================================================
-- 5. SAFE: pin search_path on functions the advisor flags as mutable
-- ===========================================================================
-- Why: advisor warning function_search_path_mutable. 'public' for bodies that use unqualified tables,
-- '' where every name is already schema-qualified or built in.
-- Rollback for each: alter function <sig> reset search_path;
alter function public.export_accomplishments()  set search_path = public;
alter function public.export_future_letters()   set search_path = public;
alter function public.export_survey_data()      set search_path = public;
alter function public.export_vision_boards()    set search_path = public;
alter function public.increment_letter_count()  set search_path = public;
alter function public.search_entries(text, uuid, text) set search_path = public;
alter function public.check_profanity()         set search_path = '';
alter function public.voice_entries_touch()     set search_path = '';
alter function public.handle_new_user()         set search_path = '';


-- ===========================================================================
-- 6. SAFE: finish the "_test" graduation renames (cosmetic)
-- ===========================================================================
-- Why: society_letters and society_moderators graduated on 2026-08-19 but kept test names in their
-- policies and primary-key constraints. Policies are referenced by name only in docs/handoff probes.
-- Rollback: rename back (reverse each pair).
alter policy "society_test_select_own" on public.society_letters rename to "society_select_own";
alter policy "society_test_delete_own" on public.society_letters rename to "society_delete_own";
alter policy "society_test_mod_select" on public.society_letters rename to "society_mod_select";
alter policy "society_test_mod_update" on public.society_letters rename to "society_mod_update";
alter policy "society_test_mod_delete" on public.society_letters rename to "society_mod_delete";
alter policy "society_test_mod_self"   on public.society_moderators rename to "society_mod_self";
alter table public.society_letters    rename constraint society_letters_test_pkey    to society_letters_pkey;
alter table public.society_moderators rename constraint society_moderators_test_pkey to society_moderators_pkey;


-- ===========================================================================
-- 7. SAFE: drop policies that a broader policy already covers (no behavior change)
-- ===========================================================================
-- Why: advisor "multiple permissive policies"; each dropped policy is a strict subset of one that stays.
-- Rollback: the create policy line under each drop.
drop policy if exists "Anyone can add accomplishments" on public.accomplishments;
--   kept: "Anyone can insert accomplishments" (anon, authenticated)
--   rollback: create policy "Anyone can add accomplishments" on public.accomplishments for insert to anon with check (true);

drop policy if exists "Anyone can add vision boards" on public.vision_boards;
--   kept: "Anyone can insert vision_boards"
--   rollback: create policy "Anyone can add vision boards" on public.vision_boards for insert to anon with check (true);

drop policy if exists "Anyone can read vision boards" on public.vision_boards;
--   kept: "Anyone can read vision_boards"
--   rollback: create policy "Anyone can read vision boards" on public.vision_boards for select to anon using (true);


-- ===========================================================================
-- 8. SAFE: indexes (all tiny tables today; these cover the policy and query paths)
-- ===========================================================================
-- Why: foreign-key and policy columns without an index; the review queue filter is "unreviewed first".
-- Rollback: the drop line under each.
create index if not exists nlmha_highlights_club_id on public.nlmha_highlights (club_id);
--   rollback: drop index if exists public.nlmha_highlights_club_id;
create index if not exists nlmha_letters_unreviewed on public.nlmha_letters (risk_flag desc, created_at desc) where reviewed_at is null;
--   rollback: drop index if exists public.nlmha_letters_unreviewed;
create index if not exists society_letters_user_id on public.society_letters (user_id);
--   rollback: drop index if exists public.society_letters_user_id;
create index if not exists testimonials_approved_created on public.testimonials (created_at desc) where is_approved;
--   rollback: drop index if exists public.testimonials_approved_created;


-- ===========================================================================
-- 9. SAFE: two read-only views, service_role only
-- ===========================================================================
-- Why (9a): the safeguarding queue count that /api/flagged-letters returns, as a one-glance view for the
-- dashboard SQL editor. Counts and dates only, no letter text or names.
-- Rollback: drop view if exists public.nlmha_letters_queue_counts;
create or replace view public.nlmha_letters_queue_counts as
  select status,
         risk_flag,
         (file_path is not null) as is_upload,
         count(*)::int as letters,
         (count(*) filter (where reviewed_at is null))::int as unreviewed,
         min(created_at) filter (where reviewed_at is null) as oldest_unreviewed
  from public.nlmha_letters
  group by status, risk_flag, (file_path is not null);
revoke all on public.nlmha_letters_queue_counts from public, anon, authenticated;
grant select on public.nlmha_letters_queue_counts to service_role;

-- Why (9b): the owner map from section 1 as a queryable list (table / view, RLS on?, owner note).
-- Rollback: drop view if exists public.ops_object_inventory;
create or replace view public.ops_object_inventory as
  select c.relname::text as object,
         case c.relkind when 'r' then 'table' when 'v' then 'view' end as kind,
         c.relrowsecurity as rls_on,
         obj_description(c.oid, 'pg_class') as owner_note
  from pg_class c
  where c.relnamespace = 'public'::regnamespace
    and c.relkind in ('r', 'v');
revoke all on public.ops_object_inventory from public, anon, authenticated;
grant select on public.ops_object_inventory to service_role;


-- ===========================================================================
-- 10. DECISIONS FOR NIK. Everything below is commented out on purpose.
-- ===========================================================================
-- None of these deletes a row. Each only removes a way to read or write. Uncomment one at a time
-- after the API-log check described in the header.

-- 10a. future_letters, sessions, survey_completions: stop anonymous reads (all 0 rows, no code reads them).
-- drop policy if exists "Anyone can read future letters"     on public.future_letters;
--   rollback: create policy "Anyone can read future letters" on public.future_letters for select to anon using (true);
-- drop policy if exists "Anyone can read sessions"           on public.sessions;
--   rollback: create policy "Anyone can read sessions" on public.sessions for select to anon using (true);
-- drop policy if exists "Anyone can read survey completions" on public.survey_completions;
--   rollback: create policy "Anyone can read survey completions" on public.survey_completions for select to anon using (true);

-- 10b. letters (legacy): 35 anonymous rows are readable by anyone with the public key; nothing reads them.
--      This hides them from the API and leaves the data in place (still readable in the dashboard).
-- drop policy if exists "Anyone can read anonymous letters" on public.letters;
--   rollback: create policy "Anyone can read anonymous letters" on public.letters for select to anon, authenticated using (user_id is null);
--   also stop new anonymous writes to the legacy table:
-- drop policy if exists "Anyone can insert letters" on public.letters;
--   rollback: create policy "Anyone can insert letters" on public.letters for insert to anon, authenticated with check (user_id is null or user_id = auth.uid());

-- 10c. letter_counts (legacy counter, unused): stop anon inserts so it cannot be spammed.
-- drop policy if exists "Anyone can insert letter counts" on public.letter_counts;
--   rollback: create policy "Anyone can insert letter counts" on public.letter_counts for insert to anon, authenticated with check (true);

-- 10d. Unused definer helpers: remove from the client-callable surface.
-- revoke execute on function public.increment_letter_count() from public, anon, authenticated;
-- revoke execute on function public.set_claim(text, text)    from public, anon, authenticated;
--   rollback: grant execute on function public.increment_letter_count() to anon, authenticated;
--             grant execute on function public.set_claim(text, text) to anon, authenticated;

-- 10e. New tables stop getting open grants by default (the pattern the NLMHA migrations already use by hand).
--      Future tables created by `postgres` then need explicit grants. Existing tables unchanged.
-- alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
--   rollback: alter default privileges for role postgres in schema public grant all on tables to anon, authenticated;

-- 10f. accomplishments.delete_key is readable by anon (no delete policy uses it live). Column-level lock
--      breaks any client that does select=* on this table (permission denied for column), so check the
--      callers first. Safer alternative: leave it, since the column is inert.
-- revoke select on public.accomplishments from anon, authenticated;
-- grant select (id, content, session_id, created_at) on public.accomplishments to anon, authenticated;
--   rollback: grant select on public.accomplishments to anon, authenticated;

-- 10g. NOT in this file by design:
--   * The team-portal tables (20261027_portal.sql, 20261102_portal_roster.sql). Do not apply to this
--     project: email-keyed RLS plus open sign-up with autoconfirm lets anyone claim a director's or
--     lead's email (audit S1). Use a separate Supabase project.
--   * 20261026120000_nlmha_campaign_letters.sql (adds nlmha_letters.campaign_number and a counts view).
--     Reviewed, additive, safe; apply when the campaigns page ships. Belongs in supabase/pending/.
--   * Dashboard-only items: leaked-password protection, OTP expiry under 1 h, Postgres patch upgrade.
