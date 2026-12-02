-- Anonymous Letters to Society — TEST TABLES (MVP, DFM India).
-- Suffix _test on purpose: same Supabase project, isolated from prod tables.
-- Rename to society_letters / society_moderators when the feature graduates.

create table if not exists public.society_letters_test (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  topic text check (topic in ('Mental Health', 'Education System', 'Changes I Want to See', 'Lived Experience', 'Other')),
  content text not null check (char_length(content) between 1 and 5000),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  moderation_reason text,
  created_at timestamptz not null default now()
);

create table if not exists public.society_moderators_test (
  user_id uuid primary key references auth.users (id) on delete cascade,
  added_at timestamptz not null default now()
);

alter table public.society_letters_test enable row level security;
alter table public.society_moderators_test enable row level security;

-- Authors: write, see, and delete only their own letters.
create policy "society_test_insert_own" on public.society_letters_test
  for insert to authenticated with check (user_id = auth.uid());
create policy "society_test_select_own" on public.society_letters_test
  for select to authenticated using (user_id = auth.uid());
create policy "society_test_delete_own" on public.society_letters_test
  for delete to authenticated using (user_id = auth.uid());

-- Moderators: full read + status updates + removal.
create policy "society_test_mod_select" on public.society_letters_test
  for select to authenticated
  using (exists (select 1 from public.society_moderators_test m where m.user_id = auth.uid()));
create policy "society_test_mod_update" on public.society_letters_test
  for update to authenticated
  using (exists (select 1 from public.society_moderators_test m where m.user_id = auth.uid()))
  with check (exists (select 1 from public.society_moderators_test m where m.user_id = auth.uid()));
create policy "society_test_mod_delete" on public.society_letters_test
  for delete to authenticated
  using (exists (select 1 from public.society_moderators_test m where m.user_id = auth.uid()));

-- A user can check whether they are a moderator (gates the moderation page).
create policy "society_test_mod_self" on public.society_moderators_test
  for select to authenticated using (user_id = auth.uid());
-- Moderators are added via the Supabase dashboard only; no insert policy.

-- Public feed: approved letters, identity columns never exposed.
-- Plain (definer) view owned by postgres so it bypasses RLS but only over
-- these four columns and only approved rows.
create or replace view public.society_letters_public_test as
  select id, topic, content, created_at
  from public.society_letters_test
  where status = 'approved';

revoke all on public.society_letters_public_test from public;
grant select on public.society_letters_public_test to anon, authenticated;
