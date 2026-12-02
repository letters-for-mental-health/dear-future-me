-- Alliance headline numbers, shown on both the DFM banner and the NLMHA site.
-- Same owner-rights view pattern as nlmha_clubs_public: aggregate only, no rows.
begin;

create or replace view public.nlmha_stats_public as
  select
    coalesce(sum(member_count), 0)::int as total_students,
    count(*)::int as clubs,
    count(distinct state)::int as states,
    max(updated_at) as updated_at
  from public.nlmha_clubs
  where active;

revoke all on public.nlmha_stats_public from public, anon, authenticated;
grant select on public.nlmha_stats_public to anon, authenticated;

commit;
