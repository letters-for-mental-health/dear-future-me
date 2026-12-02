-- DO NOT APPLY to the shared project (kvktxfflleowpopjnkun). See supabase/README.md and the 2026-11-04 audit finding S1:
-- RLS here keys on the JWT email claim, and the shared project has open sign-up with autoconfirm on,
-- so anyone can sign up as a director or lead email and read the roster (includes minors). Use a separate
-- Supabase project for the team portal.

-- LMHA team portal: people and tasks behind row level security.
--
-- Nik applies this by hand in the Supabase SQL editor (or psql). No agent or script applies it.
-- Safe to run more than once: every statement is idempotent.
--
-- Nothing here reads minors' data publicly: anon gets no access at all, and a signed-in person
-- reads only their own rows unless their role is lead or admin. portal_people holds no phone
-- numbers or schools; emails are visible only to their owner and to lead/admin.
--
-- Signed-in email = lower(auth.jwt()->>'email'). Emails are stored lowercase (checked below).

create table if not exists public.portal_people (
  email      text primary key check (email = lower(email)),
  name       text not null,
  role       text not null check (role in ('director', 'lead', 'admin')),
  team_group text,
  region     text,
  place      text,
  created_at timestamptz default now()
);

create table if not exists public.portal_tasks (
  id         text primary key,
  email      text not null references public.portal_people (email) on delete cascade,
  text       text not null,
  due        date,
  done       boolean not null default false,
  updated_at timestamptz not null default now()
);

create index if not exists portal_tasks_email_idx on public.portal_tasks (email);

alter table public.portal_people enable row level security;
alter table public.portal_tasks  enable row level security;

-- Caller's role. SECURITY DEFINER so policies on portal_people can ask it without recursing
-- into portal_people's own policies. search_path pinned to empty: every name is schema-qualified.
create or replace function public.portal_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.role from public.portal_people p
  where p.email = lower(auth.jwt() ->> 'email')
$$;

revoke all on function public.portal_role() from public, anon;
grant execute on function public.portal_role() to authenticated;

-- Bump updated_at on every update.
create or replace function public.portal_touch()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end
$$;

drop trigger if exists portal_tasks_touch on public.portal_tasks;
create trigger portal_tasks_touch
  before update on public.portal_tasks
  for each row execute function public.portal_touch();

-- Privileges. Supabase grants ALL on new public tables to anon and authenticated by default,
-- so take everything away first, then give back only what the portal needs.
revoke all on public.portal_people from anon, authenticated;
revoke all on public.portal_tasks  from anon, authenticated;
grant select on public.portal_people to authenticated;
grant select on public.portal_tasks  to authenticated;
grant update (done) on public.portal_tasks to authenticated;   -- column grant: done is the only column a client can change
-- No insert or delete grants: tasks and people come only from the seed (run as postgres / service role).

-- Policies.
drop policy if exists portal_people_self  on public.portal_people;
drop policy if exists portal_people_staff on public.portal_people;
drop policy if exists portal_tasks_self   on public.portal_tasks;
drop policy if exists portal_tasks_staff  on public.portal_tasks;
drop policy if exists portal_tasks_tick   on public.portal_tasks;

create policy portal_people_self on public.portal_people
  for select to authenticated
  using (email = lower(auth.jwt() ->> 'email'));

create policy portal_people_staff on public.portal_people
  for select to authenticated
  -- admin (Nik) only: Tanvi's page uses the email-free portal_roster (20261102_portal_roster.sql), so the lead role never reads
  -- directors' emails or anyone else's tasks from the database
  using (public.portal_role() = 'admin');

create policy portal_tasks_self on public.portal_tasks
  for select to authenticated
  using (email = lower(auth.jwt() ->> 'email'));

create policy portal_tasks_staff on public.portal_tasks
  for select to authenticated
  -- admin (Nik) only: Tanvi's page uses the email-free portal_roster (20261102_portal_roster.sql), so the lead role never reads
  -- directors' emails or anyone else's tasks from the database
  using (public.portal_role() = 'admin');

create policy portal_tasks_tick on public.portal_tasks
  for update to authenticated
  using (email = lower(auth.jwt() ->> 'email'))
  with check (email = lower(auth.jwt() ->> 'email'));
