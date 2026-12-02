-- Editions, security hardening and NLMHA schema for the shared DearFutureMe
-- project (kvktxfflleowpopjnkun). One transaction; every statement is safe to
-- re-run (IF NOT EXISTS / CREATE OR REPLACE / DROP ... IF EXISTS first /
-- ON CONFLICT DO NOTHING).
--
-- Sections:
--   A. Moderation insert hardening (was 20261003000000_moderation_insert_hardening.sql,
--      folded in here and deleted):
--        A1 society_letters insert must be status='pending', no moderation_reason
--        A2 testimonials insert must be is_approved=false, user_id null-or-own
--        A3 letters insert user_id null-or-own
--   B. Edition separation for letters to society (US vs India):
--        B1 society_letters.edition ('us' | 'india', default 'us') + index
--        B2 author insert policy also pins edition to 'us' | 'india'
--        B3 society_letters_public view gains edition; write grants revoked
--           (the view is auto-updatable and owned by postgres, so anon could
--           UPDATE/DELETE approved letters through it, bypassing RLS)
--   C. Public journals: drop the anon/public SELECT policy; count_community_letters
--      becomes security definer so the Explore counter keeps working.
--   D. NLMHA (was national-letters-mha 20261003170000_nlmha_init.sql, now a pointer):
--        D1 nlmha_clubs + nlmha_clubs_public view
--        D2 nlmha_highlights + nlmha_highlight_current view
--        D3 nlmha_letters (insert-only from browser) + global rate-limit trigger
--        D4 storage bucket nlmha-club-photos
--        D5 nlmha_people + nlmha_people_public view
--        D6 storage bucket nlmha-team-photos
--   E. Other safe SQL fixes from lmha-ops dfm/docs/handoff/india-launch.md: none beyond A-C.
--      Dashboard-only items (leaked-password protection, OTP expiry, Postgres
--      patch) are not SQL and are not here.
--
-- Note on view grants: Supabase's default privileges grant ALL on new public
-- relations directly to anon and authenticated, so `revoke ... from public`
-- alone does not remove them. Every public view below revokes from
-- public, anon and authenticated, then grants SELECT only.

begin;

-- ===========================================================================
-- A. Moderation insert hardening
-- ===========================================================================
-- Close two moderation bypasses and one spoofing hole found in the 2026-10-03
-- India launch audit (lmha-ops dfm/docs/handoff/india-launch.md). Every legitimate insert
-- the site makes today still passes (src/pages/WriteToSocietyPage.tsx,
-- src/pages/StoriesPage.tsx).

-- A1. society_letters: the insert policy only checked user_id, so a signed-in
--     user could POST status='approved' straight to /rest/v1/society_letters
--     and land on the public feed without review. The update policy already
--     pins status to 'pending'; the insert policy now does the same.
--     (Created with its final shape, including edition, in B2.)
drop policy if exists "society_test_insert_own" on public.society_letters;

-- A2. testimonials: insert was `with check (true)` for anon + authenticated,
--     so anyone could insert is_approved=true and appear on the landing page
--     and /stories (both editions) unreviewed, or attach someone else's user_id.
drop policy if exists "Users can insert testimonials" on public.testimonials;
create policy "Users can insert testimonials" on public.testimonials
  for insert to anon, authenticated
  with check (
    is_approved = false
    and (user_id is null or user_id = auth.uid())
  );

-- A3. letters: insert was `with check (true)`, so anyone could write a row
--     carrying another user's user_id into that user's private letter list.
drop policy if exists "Anyone can insert letters" on public.letters;
create policy "Anyone can insert letters" on public.letters
  for insert to anon, authenticated
  with check (user_id is null or user_id = auth.uid());

-- ===========================================================================
-- B. Edition separation (US and India letters to society never mix)
-- ===========================================================================
-- B1. 0 rows in society_letters at time of writing; the default backfills
--     'us' regardless. Clients must send edition and filter the public view
--     by it (the US build can rely on the default for inserts).
alter table public.society_letters
  add column if not exists edition text not null default 'us'
    check (edition in ('us', 'india'));

create index if not exists society_letters_edition_status_created
  on public.society_letters (edition, status, created_at desc);

-- B2. Author insert: own row, pending, unmoderated, known edition. The check
--     constraint already limits edition; the policy repeats it so the RLS
--     contract is readable in one place.
drop policy if exists "society_insert_own_pending" on public.society_letters;
create policy "society_insert_own_pending" on public.society_letters
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and status = 'pending'
    and moderation_reason is null
    and edition in ('us', 'india')
  );

-- Not changed, by design:
--   * society_update_own_pending lets an author edit their own pending letter
--     (including its edition); it still has to pass moderation.
--   * society_letter_submissions / society_letters_rate_limit(): the 5 per 24h
--     cap is per user across both editions (one shared account pool). That is
--     the intended abuse limit, so no edition column there.
--   * Moderator policies see both editions; the moderation UI can show/filter
--     edition from the base table.

-- B3. Public view: same plain (non security_invoker) view owned by postgres,
--     so it keeps bypassing RLS and exposes a fixed column list of approved
--     rows. CREATE OR REPLACE keeps owner and grants; edition is appended.
create or replace view public.society_letters_public as
  select id, topic, content, created_at, edition
  from public.society_letters
  where status = 'approved';

-- The original migration intended SELECT-only (it revoked from public and
-- granted select), but Supabase's default privileges had already granted
-- ALL to anon/authenticated. A single-table view is auto-updatable, so anon
-- could PATCH or DELETE approved letters through /rest/v1/society_letters_public
-- with the owner's rights. Reduce to SELECT, as originally intended.
revoke all on public.society_letters_public from public, anon, authenticated;
grant select on public.society_letters_public to anon, authenticated;

-- ===========================================================================
-- C. Public journals exposure
-- ===========================================================================
-- "Users can view public journals" returned every column (user_id,
-- transcript, audio_path, ...) of is_public rows to anon and to every
-- signed-in user. The app never reads other users' journals: MyNotebookPage
-- reads .eq('user_id', me) (covered by "Users can view own journals"),
-- ExplorePage only inserts (is_public: true) and calls
-- count_community_letters(). 0 public rows in prod today. Narrowest fix: drop
-- the policy. If public journals are ever displayed, add a definer view with a
-- fixed column list, like society_letters_public.
drop policy if exists "Users can view public journals" on public.journals;

-- count_community_letters() ran as invoker, so its anon count depended on the
-- policy above. Make it definer, counting the same rows anon could count
-- before (public letters). Returns one integer; existing EXECUTE grants are
-- kept by CREATE OR REPLACE.
create or replace function public.count_community_letters()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer from public.journals
  where type = 'letter' and is_public = true;
$$;

-- ===========================================================================
-- D. NLMHA (National Letters for Mental Health Alliance)
-- ===========================================================================
-- Additive only. Every object is new and prefixed nlmha_; nothing DFM owns is
-- touched here.
--
-- Access model:
--   * RLS is enabled on every nlmha_ table. clubs, highlights and people have
--     NO policies, so anon/authenticated get nothing from the base tables.
--     Table grants are revoked as well (RLS is the real guard, the revokes are
--     a second lock).
--   * The public views are plain views (no security_invoker), owned by
--     postgres, so they run with the owner's rights and bypass RLS. Same
--     pattern as society_letters_public. The view is the only public surface
--     and it exposes a fixed column list and row filter. Supabase's linter
--     flags them as "security definer view"; expected. If a view definition
--     ever changes, re-check that no token/internal column leaks.
--   * The server (Vercel functions, service role key) bypasses RLS for the
--     club/people sync, highlight rotation, photo uploads and reading letters.

-- D1. Clubs (synced from a Google Sheet by the server cron, keyed by sheet_key)
create table if not exists public.nlmha_clubs (
  id uuid primary key default gen_random_uuid(),
  sheet_key text unique not null,
  name text not null,
  school text,
  city text,
  state char(2),
  lat double precision,
  lng double precision,
  member_count int not null default 0,
  active bool not null default true,
  updated_at timestamptz not null default now()
);

alter table public.nlmha_clubs enable row level security;
revoke all on table public.nlmha_clubs from anon, authenticated;
grant all on table public.nlmha_clubs to service_role;

create or replace view public.nlmha_clubs_public as
  select id, name, school, city, state, lat, lng, member_count, updated_at
  from public.nlmha_clubs
  where active;

revoke all on public.nlmha_clubs_public from public, anon, authenticated;
grant select on public.nlmha_clubs_public to anon, authenticated;

-- D2. Weekly highlights (one featured club per week; upload_token lets a club
--     lead upload a photo via the server API)
create table if not exists public.nlmha_highlights (
  id uuid primary key default gen_random_uuid(),
  club_id uuid references public.nlmha_clubs (id) on delete cascade,
  week_of date unique not null,
  photo_path text,
  upload_token text unique,
  token_expires_at timestamptz,
  created_at timestamptz default now()
);

alter table public.nlmha_highlights enable row level security;
revoke all on table public.nlmha_highlights from anon, authenticated;
grant all on table public.nlmha_highlights to service_role;

-- Latest week only, token columns never exposed.
create or replace view public.nlmha_highlight_current as
  select h.club_id, c.name, c.school, c.city, c.state, h.photo_path, h.week_of
  from public.nlmha_highlights h
  join public.nlmha_clubs c on c.id = h.club_id
  order by h.week_of desc
  limit 1;

revoke all on public.nlmha_highlight_current from public, anon, authenticated;
grant select on public.nlmha_highlight_current to anon, authenticated;

-- D3. Letters from the public form: insert-only from the browser.
create table if not exists public.nlmha_letters (
  id uuid primary key default gen_random_uuid(),
  author_name text not null check (char_length(author_name) between 1 and 100),
  club_name text not null check (char_length(club_name) between 1 and 100),
  recipient text not null
    check (recipient in ('society', 'school_board', 'legislators', 'community', 'other')),
  content text not null check (char_length(content) between 50 and 5000),
  status text not null default 'new',
  created_at timestamptz default now()
);

create index if not exists nlmha_letters_created_at on public.nlmha_letters (created_at desc);

alter table public.nlmha_letters enable row level security;

-- Browser may only insert these four columns. id, status and created_at
-- always come from defaults, so nobody can submit a pre-"approved" letter.
revoke all on table public.nlmha_letters from anon, authenticated;
grant all on table public.nlmha_letters to service_role;
grant insert (author_name, club_name, recipient, content)
  on public.nlmha_letters to anon, authenticated;

drop policy if exists nlmha_letters_insert on public.nlmha_letters;
create policy nlmha_letters_insert on public.nlmha_letters
  for insert to anon, authenticated
  with check (
    char_length(author_name) between 1 and 100
    and char_length(club_name) between 1 and 100
    and char_length(content) between 50 and 5000
    and status = 'new'
  );
-- No select/update/delete policies: letters are write-only from the browser.

-- Abuse guard: the form is anonymous, so there is no user id to rate limit on.
-- A global cap bounds the damage from a script hammering the endpoint at the
-- cost of blocking real writers for up to an hour during an attack. The client
-- maps the 'rate_limit' error to a friendly message. Counting live rows is
-- fine: anon can't delete, so quota can't be refunded from the browser.
-- ponytail: global cap, not per-IP. Upgrade path: hash
-- current_setting('request.headers')::json->>'x-forwarded-for' into a
-- submissions table and cap per hash, or move the insert behind a Vercel
-- function with a captcha.
create or replace function public.nlmha_letters_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (select count(*) from public.nlmha_letters
      where created_at > now() - interval '1 hour') >= 200 then
    raise exception 'rate_limit: letter form is busy, try again later';
  end if;
  return new;
end;
$$;

revoke all on function public.nlmha_letters_rate_limit() from public, anon, authenticated;

drop trigger if exists nlmha_letters_rate_limit on public.nlmha_letters;
create trigger nlmha_letters_rate_limit
  before insert on public.nlmha_letters
  for each row execute function public.nlmha_letters_rate_limit();

-- D4. Storage: club photos. Public bucket: files are readable by URL without
--     any policy. No storage.objects policies for this bucket, so
--     anon/authenticated cannot list, upload, overwrite or delete. Uploads go
--     through the server (service role) after it checks the upload_token.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'nlmha-club-photos',
  'nlmha-club-photos',
  true,
  5242880, -- 5 MB
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

-- D5. People (executives, directors, coordinators), synced by the server from
--     the team sheet keyed by sheet_key. Base table is server-only.
create table if not exists public.nlmha_people (
  id uuid primary key default gen_random_uuid(),
  sheet_key text unique not null,
  name text not null,
  role text not null check (role in ('executive', 'director', 'coordinator')),
  title text,
  focus text[] not null default '{}',
  region text,
  bio text,
  photo_path text,
  photo_source_url text,
  sort_order int not null default 0,
  active bool not null default true,
  updated_at timestamptz not null default now()
);

alter table public.nlmha_people enable row level security;
revoke all on table public.nlmha_people from anon, authenticated;
grant all on table public.nlmha_people to service_role;

-- No sheet_key, photo_source_url, active or updated_at in the public surface.
create or replace view public.nlmha_people_public as
  select id, name, role, title, focus, region, bio, photo_path, sort_order
  from public.nlmha_people
  where active;

revoke all on public.nlmha_people_public from public, anon, authenticated;
grant select on public.nlmha_people_public to anon, authenticated;

-- D6. Storage: team photos. Same model as D4: public read by URL, no browser
--     write policies; the server uploads with the service role.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'nlmha-team-photos',
  'nlmha-team-photos',
  true,
  5242880, -- 5 MB
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

commit;
