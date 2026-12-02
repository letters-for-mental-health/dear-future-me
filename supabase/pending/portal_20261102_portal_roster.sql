-- DO NOT APPLY to the shared project (kvktxfflleowpopjnkun). See supabase/README.md and the 2026-11-04 audit finding S1:
-- RLS here keys on the JWT email claim, and the shared project has open sign-up with autoconfirm on,
-- so anyone can sign up as a director or lead email and read the roster (includes minors). Use a separate
-- Supabase project for the team portal.

-- LMHA team portal: director roster and campaign proposals, readable only by lead and admin.
--
-- Apply after 20261027_portal.sql (it needs public.portal_role()). Nik applies this by hand in the
-- Supabase SQL editor (or psql). No agent or script applies it. Safe to run more than once.
--
-- Why: these used to sit in the public data.json next to the pages, so anyone with the URL could read
-- every director's name, region and progress. Many directors are minors. Now they live here, filled
-- only by portal/out/seed.sql (run as the database owner), and only lead/admin can read them.
-- No emails in either table.

create table if not exists public.portal_roster (
  id         text primary key,          -- hub person id (slug), not an email
  name       text not null,
  region     text,
  place      text,
  team_group text,
  counts     jsonb not null default '{}'::jsonb,
  tasks_open integer not null default 0,
  tasks_done integer not null default 0,
  promo      jsonb
);

create table if not exists public.portal_proposals (
  number  integer primary key,          -- campaign number in hub/data/campaigns.json
  title   text not null,
  summary text
);

alter table public.portal_roster    enable row level security;
alter table public.portal_proposals enable row level security;

-- Privileges. Supabase grants ALL on new public tables to anon and authenticated by default,
-- so take everything away, then give back select only. No insert, update or delete for any client.
revoke all on public.portal_roster    from anon, authenticated;
revoke all on public.portal_proposals from anon, authenticated;
grant select on public.portal_roster    to authenticated;
grant select on public.portal_proposals to authenticated;

drop policy if exists portal_roster_staff    on public.portal_roster;
drop policy if exists portal_proposals_staff on public.portal_proposals;

create policy portal_roster_staff on public.portal_roster
  for select to authenticated
  using (public.portal_role() in ('lead', 'admin'));

create policy portal_proposals_staff on public.portal_proposals
  for select to authenticated
  using (public.portal_role() in ('lead', 'admin'));
