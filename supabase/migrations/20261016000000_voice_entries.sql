-- DFM Voice account sync (CLOUD_SYNC.md §1). Additive only: one table, one
-- trigger, four policies. Touches no existing table.

create table if not exists public.voice_entries (
  id               uuid primary key,
  user_id          uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind             text not null,
  title            text,
  transcript       text not null default '',
  tags             jsonb not null default '[]'::jsonb,
  mood             text,
  pinned           boolean not null default false,
  revisit_at       timestamptz,
  delivered_at     timestamptz,
  shared_from      text,
  prompt_id        text,
  duration_seconds double precision not null default 0,
  has_audio        boolean not null default false,
  safety_flagged   boolean not null default false,
  created_at       timestamptz not null,
  updated_at       timestamptz not null,
  deleted_at       timestamptz,
  device           text,
  server_at        timestamptz not null default now()
);

comment on table public.voice_entries is 'DFM Voice: text of every entry a signed-in device kept; audio never syncs.';

create index if not exists voice_entries_user_server_at on public.voice_entries (user_id, server_at);

-- server_at is the pull cursor: every write bumps it, clients never set it.
create or replace function public.voice_entries_touch()
returns trigger language plpgsql as $$
begin
  -- clock_timestamp(), not now(): now() is constant per transaction, so a 100-row upsert
  -- would share one value and a page boundary inside that group could skip rows.
  new.server_at := clock_timestamp();
  return new;
end $$;

drop trigger if exists voice_entries_touch on public.voice_entries;
create trigger voice_entries_touch
  before insert or update on public.voice_entries
  for each row execute function public.voice_entries_touch();

alter table public.voice_entries enable row level security;

drop policy if exists "voice_entries owner select" on public.voice_entries;
drop policy if exists "voice_entries owner insert" on public.voice_entries;
drop policy if exists "voice_entries owner update" on public.voice_entries;
drop policy if exists "voice_entries owner delete" on public.voice_entries;

create policy "voice_entries owner select" on public.voice_entries
  for select to authenticated using (user_id = auth.uid());
create policy "voice_entries owner insert" on public.voice_entries
  for insert to authenticated with check (user_id = auth.uid());
create policy "voice_entries owner update" on public.voice_entries
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "voice_entries owner delete" on public.voice_entries
  for delete to authenticated using (user_id = auth.uid());

grant select, insert, update, delete on public.voice_entries to authenticated;
