# Supabase: Dear Future Me + LMHA (shared project)

Project `DearFutureMe`, ref `<project-ref>`. This folder is the single home for all SQL on it.
The LMHA site repo (`nikhilesh-s/letters-for-mha`) only points here. Audit: 2026-11-04.

## Layout

| Path | What |
|---|---|
| `migrations/` | SQL that is LIVE, in order. Includes safeguarding (`20261020000000`), clubs/people column adds (`20261003200*`), and `20261004000000` / `20261004010000` (applied, not in the history table). |
| `pending/` | NOT applied. Outside `migrations/` so the CLI never sees it. See table below. |
| `schema.sql` | Reading aid assembled from migrations (not a live dump; Docker was missing). Regenerate, see header. |
| `seed.sql` | Empty on purpose. Reference data only, never users or letters. |
| `functions/` | Edge functions. |

## Pending (not applied)

| File | Status |
|---|---|
| `pending/hardening_proposed.sql` | Sections 1-9 safe (comments, privilege trims, policy renames); section 10 is decisions, commented out. Nik applies by hand, one section at a time. |
| `pending/20261026120000_nlmha_campaign_letters.sql` | Campaign tagging on letters. Review, then move to `migrations/` with a new timestamp when applied. |
| `pending/20261123090000_anon_column_locks.sql` | Audit D2 fix: column-level SELECT locks for anon on accomplishments and thanksgiving_gratitude (delete_key), testimonials (user_id, author_name), schools (outreach_status, distance_miles). Additive, rollback in comments. App code changes: none needed on main (verified); any caller must name columns, not `select=*`. |
| `pending/portal_*.sql` | Team portal. **DO NOT APPLY to this project.** RLS keys on the JWT email claim and this project has open sign-up with autoconfirm, so anyone can sign up as a lead's email. Use a separate Supabase project. |

## Who owns what

- `nlmha_*` tables, views and buckets: LMHA site. Server writes use the service role; the browser only inserts 4 columns of `nlmha_letters`.
- Unprefixed tables (`letters`, `journals`, `voice_entries`, `society_letters`, `testimonials`, ...): Dear Future Me.
- `nlmha_stats_public` is shared (DFM banner, LMHA site, stats scripts). Do not change its columns without checking all three.
- Both apps use the same anon key and the same auth users. Turning off autoconfirm would break DFM sign-in.

## Naming rules

- LMHA objects keep `nlmha_` (the org is now LMHA but renaming breaks the site, cron and scripts).
- New DFM objects: `dfm_`. Portal: `portal_` (own project).
- Policies: `<table>_<role>_<cmd>`. Primary keys: `id`.
- Migration files: `YYYYMMDDHHMMSS_short_description.sql`. No random-word names, no `remote_placeholder`.

## Rules

- Never `supabase db push` and never `supabase migration repair` from an agent. Apply SQL by hand in the SQL editor.
- No agent runs INSERT/UPDATE/DELETE/ALTER/DROP against the live project.
- Do not commit `supabase/.env` or any key.

## Add a migration

1. Write `migrations/<timestamp>_<description>.sql`: additive, idempotent, header says what and why, with a rollback note.
2. Test on a scratch project, not this one.
3. Nik reviews and applies it in the SQL editor, then re-tests DFM sign-in, `/stories`, `/society`, and the LMHA letter form.
4. Regenerate `schema.sql` (needs Docker), commit both in one PR.

## Known drift (live differs from these files)

- Live-only: `api_keys`, `future_letters`, `sessions`, `survey_completions`, `vision_boards.layout`, `profiles.phone/notifications_enabled`, 9 `journals` columns, `export_*`, `search_entries`, bucket `voice-audio`. Some SQL is on `origin/voice-os-hackathon`.
- History table: `20261004000000`, `20261004010000` and the three backfilled files are applied but not recorded. Nik may run `supabase migration repair --status applied <ids> --linked` (history table only).
- Policies deleted in the dashboard still appear in older migrations (anon UPDATE on `letter_counts`, DELETE-by-key on `accomplishments` and `thanksgiving_gratitude`).
