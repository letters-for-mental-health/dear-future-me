-- APPLIED LIVE 2026-11-05: audit S2 lock on legacy letters table.
revoke select on public.letters from anon, authenticated;
-- rollback: grant select on public.letters to anon, authenticated;
