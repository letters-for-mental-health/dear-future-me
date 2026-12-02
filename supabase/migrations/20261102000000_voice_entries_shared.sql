-- DFM app Phase 1 (DFM_APP_PLAN.md §4 items 1–2): voice_entries becomes the one
-- notebook store for the app AND the website. Additive only. Requires
-- 20261016000000_voice_entries.sql.

-- uuid_generate_v5 (stable ids for imported rows) lives in the extensions schema.
create extension if not exists "uuid-ossp" with schema extensions;

-- 1. Where an entry was made: 'voice' (spoken), 'typed' (app or site editor),
--    'imported' (copied from journals by import_journals()).
alter table public.voice_entries
  add column if not exists source text not null default 'voice';

-- 2. One-time copy of the calling user's website notebook into voice_entries.
--    Idempotent: a journals row is copied once (journals.imported_at) and the
--    copy keeps a stable id derived from journal_id, so re-running is a no-op.
--    kind map: letter -> letter (no open date; the app shows "Needs a date"),
--    note -> note, accomplishment -> proud, anything else -> note.
alter table public.journals
  add column if not exists imported_at timestamptz;

create or replace function public.import_journals()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  n integer := 0;
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;

  with src as (
    select j.journal_id, j.user_id, j.title, j.content, j.created_at, j.updated_at,
           coalesce(to_jsonb(j) ->> 'type', 'note') as jtype
    from public.journals j
    where j.user_id = auth.uid() and j.imported_at is null
  ),
  ins as (
    insert into public.voice_entries
      (id, user_id, kind, title, transcript, tags, created_at, updated_at, source, device)
    select
      extensions.uuid_generate_v5('6ba7b810-9dad-11d1-80b4-00c04fd430c8'::uuid, 'journals:' || journal_id::text),
      user_id,
      case jtype when 'letter' then 'letter' when 'accomplishment' then 'proud' when 'note' then 'note' else 'note' end,
      nullif(title, ''),
      coalesce(content, ''),
      '[]'::jsonb,
      coalesce(created_at, now()),
      coalesce(updated_at, created_at, now()),
      'imported',
      'website'
    from src
    on conflict (id) do nothing
    returning 1
  )
  select count(*) into n from ins;

  update public.journals set imported_at = now()
  where user_id = auth.uid() and imported_at is null;

  return n;
end $$;

revoke all on function public.import_journals() from public;
grant execute on function public.import_journals() to authenticated;
