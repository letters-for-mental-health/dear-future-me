-- PENDING: not applied. Review, then apply by hand in the SQL editor; on apply, move to migrations/ with a new timestamp.
-- Reference copy. NOT APPLIED. Nik reviews this and applies it by hand to the shared Supabase project (see AGENTS.md);
-- never `supabase db push`. The canonical copy belongs in the DFM repo next to 20261004010000_nlmha_stats_public.sql.
-- Campaigns: tag a letter with the campaign it was written for, and expose per-campaign counts only (no rows, names or text).
-- Additive: one nullable column and one new view. The site does not read this yet; /campaign/:number uses
-- letters_written from public/campaigns.json until this is applied and wired up.
-- The anon role gets no insert grant on the new column, so the browser cannot set it; that needs a separate, deliberate grant.

begin;

alter table public.nlmha_letters add column if not exists campaign_number int;

-- Same owner-rights view pattern as nlmha_stats_public: aggregate only.
create or replace view public.nlmha_campaign_letter_counts as
  select campaign_number, count(*)::int as letters
  from public.nlmha_letters
  where campaign_number is not null
  group by campaign_number;

revoke all on public.nlmha_campaign_letter_counts from public, anon, authenticated;
grant select on public.nlmha_campaign_letter_counts to anon, authenticated;

commit;
