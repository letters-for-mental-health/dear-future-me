-- Hub v4 (command center) backend. PURELY ADDITIVE: new hub_* tables and functions only.
-- Touches no existing table/view/function/policy. RLS on, zero grants to anon/authenticated/public.
-- Callable only by service_role (Vercel functions) and the owner/CLI role (hubctl). Idempotent.
-- Spec: /Users/niks/lmha-dashboard/drafts/hub-v4-spec.md (sections 4.x)

-- ===== tables =====
create table if not exists public.hub_items (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('email_send','pr_merge','decision','ask','task')),
  batch text,
  ref text,
  status text not null default 'pending' check (status in
    ('draft','pending','approved','executing','done','failed','unknown','rejected','held','cancelled','answered','queued','seen')),
  title text not null check (char_length(title) <= 140),
  summary text check (summary is null or char_length(summary) <= 300),
  priority text not null default 'med' check (priority in ('high','med','low')),
  account text check (account in ('external','internal')),          -- 'personal' is rejected here, always
  payload jsonb not null default '{}'::jsonb,
  rev int not null default 1,
  payload_hash text,
  flags text[] not null default '{}',
  links jsonb not null default '[]'::jsonb,
  scheduled_for timestamptz,
  approved_by text, approved_at timestamptz, approved_rev int, approved_hash text,
  answer jsonb, result jsonb, error text,
  claimed_at timestamptz, finished_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (batch, ref),
  constraint hub_items_email_chk check (kind <> 'email_send' or (
    coalesce(account in ('external','internal'), false) and payload ? 'html' and payload ? 'to' and payload ? 'subject'))
);
create index if not exists hub_items_status_idx on public.hub_items (status, kind, updated_at desc);
create index if not exists hub_items_batch_idx on public.hub_items (batch);

create table if not exists public.hub_events (
  id bigint generated always as identity primary key,
  item_id uuid,
  at timestamptz not null default now(),
  actor text not null,
  event text not null,
  detail jsonb
);
create index if not exists hub_events_item_idx on public.hub_events (item_id, at);

create table if not exists public.hub_state (
  key text primary key,
  data jsonb not null,
  as_of timestamptz not null default now(),
  source text
);

create table if not exists public.hub_agents (
  id text primary key,
  name text not null,
  status text not null check (status in ('running','done','failed')),
  started_at timestamptz,
  ended_at timestamptz,
  result_path text,
  note text check (note is null or char_length(note) <= 200),
  updated_at timestamptz not null default now()
);

alter table public.hub_items  enable row level security;
alter table public.hub_events enable row level security;
alter table public.hub_state  enable row level security;
alter table public.hub_agents enable row level security;

-- ===== helpers =====
create or replace function public._hub_has_secret(t text) returns boolean
language sql immutable set search_path = public, pg_temp as $$
  select t ~ '\ysk-[A-Za-z0-9_-]{20,}' or t ~ '\yghp_[A-Za-z0-9]{20,}' or t ~ '\yeyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}'
      or t ~ '\yAIza[0-9A-Za-z_-]{30,}' or t ~ '\ysb_secret_[A-Za-z0-9_-]{10,}' or t ~ '\ysbp_[0-9a-f]{20,}'
$$;

create or replace function public._hub_log(p_item uuid, p_actor text, p_event text, p_detail jsonb default null) returns void
language sql security definer set search_path = public, pg_temp as $$
  insert into public.hub_events (item_id, actor, event, detail) values (p_item, p_actor, p_event, p_detail)
$$;

-- guard: approved only via hub_approve, immutable once approved, no secrets/letters, hash maintenance
create or replace function public._hub_items_guard() returns trigger
language plpgsql set search_path = public, pg_temp as $$
declare editing boolean := coalesce(current_setting('hub.editing', true), '') = '1';
        approving boolean := coalesce(current_setting('hub.approving', true), '') = '1';
begin
  if new.status = 'approved' and (tg_op = 'INSERT' or old.status is distinct from 'approved') and not approving then
    raise exception 'forbidden' using detail = 'status approved is only reachable through hub_approve';
  end if;
  if tg_op = 'UPDATE' and old.status in ('approved','executing','done') and not editing and (
       new.payload is distinct from old.payload or new.rev is distinct from old.rev
       or new.account is distinct from old.account or new.kind is distinct from old.kind) then
    raise exception 'immutable' using detail = 'payload/rev/account/kind are frozen after approval; use hub_edit';
  end if;
  if public._hub_has_secret(new.payload::text || coalesce(new.answer::text, '') || coalesce(new.result::text, '')) then
    raise exception 'secret_in_payload';
  end if;
  if new.payload ? 'letter' or new.payload ? 'letter_text' or new.payload::text ~ '"letter(_text)?"\s*:' then
    raise exception 'letter_text_forbidden';
  end if;
  if tg_op = 'INSERT' or new.payload is distinct from old.payload or new.rev is distinct from old.rev
     or new.account is distinct from old.account or new.kind is distinct from old.kind then
    new.payload_hash := encode(sha256(convert_to(new.kind || '|' || coalesce(new.account, '') || '|' || new.rev || '|' || new.payload::text, 'utf8')), 'hex');
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists hub_items_guard on public.hub_items;
create trigger hub_items_guard before insert or update on public.hub_items
  for each row execute function public._hub_items_guard();

create or replace function public._hub_events_append_only() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin raise exception 'hub_events is append-only'; end $$;
drop trigger if exists hub_events_ro on public.hub_events;
create trigger hub_events_ro before update or delete on public.hub_events
  for each row execute function public._hub_events_append_only();

-- ===== approvals =====
create or replace function public._hub_approve_one(p_id uuid, p_rev int, p_hash text, p_who text) returns public.hub_items
language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.hub_items;
begin
  if p_who is distinct from 'nik' then raise exception 'forbidden'; end if;
  select * into r from public.hub_items where id = p_id for update;
  if not found then raise exception 'not_found'; end if;
  if r.kind not in ('email_send','pr_merge') then raise exception 'bad_request'; end if;
  if r.status not in ('pending','held') then raise exception 'not_pending'; end if;
  if p_rev is not null and r.rev <> p_rev then raise exception 'stale_rev'; end if;
  if p_hash is null or r.payload_hash is distinct from p_hash then raise exception 'hash_mismatch'; end if;
  perform set_config('hub.approving', '1', true);
  update public.hub_items set status = 'approved', approved_by = 'nik', approved_at = now(),
    approved_rev = r.rev, approved_hash = r.payload_hash, error = null where id = p_id returning * into r;
  perform set_config('hub.approving', '0', true);
  perform public._hub_log(p_id, 'nik', 'approve', jsonb_build_object('rev', r.rev, 'hash', r.payload_hash));
  return r;
end $$;

create or replace function public.hub_approve(p_id uuid, p_rev int, p_hash text, p_who text) returns public.hub_items
language sql security definer set search_path = public, pg_temp as $$
  select * from public._hub_approve_one(p_id, p_rev, p_hash, p_who)
$$;

create or replace function public.hub_approve_many(p_ids uuid[], p_hashes text[], p_who text, p_force uuid[] default '{}')
returns jsonb language plpgsql security definer set search_path = public, pg_temp as $$
declare i int; out jsonb := '[]'::jsonb; fl text[];
begin
  if p_who is distinct from 'nik' then raise exception 'forbidden'; end if;
  if coalesce(array_length(p_ids, 1), 0) = 0 or array_length(p_ids, 1) > 200
     or array_length(p_ids, 1) is distinct from array_length(p_hashes, 1) then raise exception 'bad_request'; end if;
  for i in 1 .. array_length(p_ids, 1) loop
    begin
      select flags into fl from public.hub_items where id = p_ids[i];
      if 'needs_eyes' = any (coalesce(fl, '{}')) and not (p_ids[i] = any (coalesce(p_force, '{}'))) then raise exception 'needs_eyes'; end if;
      perform public._hub_approve_one(p_ids[i], null, p_hashes[i], p_who);
      out := out || jsonb_build_object('id', p_ids[i], 'ok', true);
    exception when others then
      out := out || jsonb_build_object('id', p_ids[i], 'ok', false, 'error', sqlerrm);
    end;
  end loop;
  return out;
end $$;

create or replace function public.hub_edit(p_id uuid, p_payload jsonb, p_title text, p_who text) returns public.hub_items
language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.hub_items; old_hash text;
begin
  if p_who is distinct from 'nik' then raise exception 'forbidden'; end if;
  if p_payload is null or jsonb_typeof(p_payload) <> 'object' then raise exception 'bad_request'; end if;
  select * into r from public.hub_items where id = p_id for update;
  if not found then raise exception 'not_found'; end if;
  if r.kind <> 'email_send' then raise exception 'bad_request'; end if;
  if r.status not in ('draft','pending','held','approved') then raise exception 'not_pending'; end if;
  old_hash := r.payload_hash;
  perform set_config('hub.editing', '1', true);
  update public.hub_items set payload = payload || p_payload, rev = rev + 1, status = 'pending',
    title = coalesce(p_title, title), approved_by = null, approved_at = null, approved_rev = null, approved_hash = null, error = null
    where id = p_id returning * into r;
  perform set_config('hub.editing', '0', true);
  perform public._hub_log(p_id, 'nik', 'edit', jsonb_build_object('old_hash', old_hash, 'new_hash', r.payload_hash, 'rev', r.rev));
  return r;
end $$;

create or replace function public._hub_move(p_id uuid, p_who text, p_from text[], p_to text, p_event text) returns public.hub_items
language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.hub_items;
begin
  if p_who is distinct from 'nik' then raise exception 'forbidden'; end if;
  select * into r from public.hub_items where id = p_id for update;
  if not found then raise exception 'not_found'; end if;
  if r.status <> all (p_from) then raise exception 'not_pending'; end if;
  update public.hub_items set status = p_to, approved_by = null, approved_at = null, approved_rev = null, approved_hash = null
    where id = p_id returning * into r;
  perform public._hub_log(p_id, 'nik', p_event, null);
  return r;
end $$;

create or replace function public.hub_reject(p_id uuid, p_who text) returns public.hub_items language sql security definer
set search_path = public, pg_temp as $$ select * from public._hub_move(p_id, p_who, array['draft','pending','held'], 'rejected', 'reject') $$;
create or replace function public.hub_hold(p_id uuid, p_who text) returns public.hub_items language sql security definer
set search_path = public, pg_temp as $$ select * from public._hub_move(p_id, p_who, array['draft','pending'], 'held', 'hold') $$;
create or replace function public.hub_cancel(p_id uuid, p_who text) returns public.hub_items language sql security definer
set search_path = public, pg_temp as $$ select * from public._hub_move(p_id, p_who, array['pending','held','approved'], 'cancelled', 'cancel') $$;

create or replace function public.hub_answer(p_id uuid, p_answer jsonb, p_who text) returns public.hub_items
language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.hub_items; ok boolean;
begin
  if p_who is distinct from 'nik' then raise exception 'forbidden'; end if;
  if p_answer is null or jsonb_typeof(p_answer) <> 'object' then raise exception 'bad_request'; end if;
  select * into r from public.hub_items where id = p_id for update;
  if not found then raise exception 'not_found'; end if;
  if r.kind <> 'decision' then raise exception 'bad_request'; end if;
  if r.status <> 'pending' then raise exception 'not_pending'; end if;
  ok := coalesce(length(trim(p_answer->>'text')), 0) > 0
        or exists (select 1 from jsonb_array_elements(coalesce(r.payload->'options', '[]'::jsonb)) o where o->>'id' = p_answer->>'option');
  if not ok then raise exception 'bad_request'; end if;
  update public.hub_items set status = 'answered', answer = p_answer, finished_at = now() where id = p_id returning * into r;
  perform public._hub_log(p_id, 'nik', 'answer', p_answer);
  return r;
end $$;

create or replace function public.hub_ask(p_text text, p_who text) returns public.hub_items
language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.hub_items;
begin
  if p_who is distinct from 'nik' then raise exception 'forbidden'; end if;
  if p_text is null or length(trim(p_text)) = 0 or length(p_text) > 2000 then raise exception 'bad_request'; end if;
  insert into public.hub_items (kind, status, title, priority, payload)
    values ('ask', 'queued', left(regexp_replace(trim(p_text), '\s+', ' ', 'g'), 140), 'med', jsonb_build_object('text', p_text))
    returning * into r;
  perform public._hub_log(r.id, 'nik', 'ask', null);
  return r;
end $$;

create or replace function public.hub_merge(p_repo text, p_pr int, p_head_sha text, p_who text) returns public.hub_items
language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.hub_items;
begin
  if p_who is distinct from 'nik' then raise exception 'forbidden'; end if;
  if p_repo !~ '^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$' or p_pr is null or p_pr < 1 or p_head_sha !~ '^[0-9a-f]{7,40}$' then raise exception 'bad_request'; end if;
  insert into public.hub_items (kind, batch, ref, status, title, priority, payload)
    values ('pr_merge', 'merge', p_repo || '#' || p_pr || '@' || p_head_sha, 'pending', left('Merge ' || p_repo || ' PR #' || p_pr, 140), 'med',
            jsonb_build_object('repo', p_repo, 'pr', p_pr, 'head_sha', p_head_sha, 'method', 'squash'))
    on conflict (batch, ref) do update set title = excluded.title returning * into r;   -- idempotent per head sha
  if r.status in ('pending','held') then
    r := public._hub_approve_one(r.id, null, r.payload_hash, p_who);
  end if;
  return r;
end $$;

-- ===== worker side =====
create or replace function public.hub_claim(p_kinds text[], p_limit int default 40) returns setof public.hub_items
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  update public.hub_items set status = 'failed', error = 'hash mismatch', finished_at = now()
    where status = 'approved' and kind = any (p_kinds)
      and (approved_hash is distinct from payload_hash or approved_rev is distinct from rev);
  return query
    with c as (
      select id from public.hub_items
      where status = 'approved' and kind = any (p_kinds)
        and approved_hash = payload_hash and approved_rev = rev
        and (scheduled_for is null or scheduled_for <= now())
      order by coalesce(scheduled_for, approved_at), created_at
      limit greatest(1, least(coalesce(p_limit, 40), 100))
      for update skip locked)
    update public.hub_items i set status = 'executing', claimed_at = now()
      from c where i.id = c.id returning i.*;
end $$;

create or replace function public.hub_finish(p_id uuid, p_ok boolean, p_result jsonb default null, p_error text default null)
returns public.hub_items language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.hub_items;
begin
  select * into r from public.hub_items where id = p_id for update;
  if not found then raise exception 'not_found'; end if;
  if r.kind in ('ask','task') and r.status in ('queued','seen') then
    update public.hub_items set status = case when p_ok then 'answered' else 'failed' end,
      answer = case when p_ok then p_result else answer end, error = case when p_ok then null else left(p_error, 500) end,
      finished_at = now() where id = p_id returning * into r;
  elsif r.status in ('executing','unknown') then
    update public.hub_items set status = case when p_ok then 'done' else 'failed' end,
      result = case when p_ok then p_result else result end, error = case when p_ok then null else left(p_error, 500) end,
      finished_at = now() where id = p_id returning * into r;
  else
    raise exception 'not_pending';
  end if;
  perform public._hub_log(p_id, 'claude', case when p_ok then 'finish' else 'fail' end, jsonb_build_object('error', left(p_error, 200)));
  return r;
end $$;

create or replace function public.hub_sweep() returns int
language plpgsql security definer set search_path = public, pg_temp as $$
declare n int;
begin
  with u as (update public.hub_items set status = 'unknown', error = 'executing over 10 min: check Sent folder'
    where status = 'executing' and claimed_at < now() - interval '10 minutes' returning id)
  select count(*) into n from u;
  return n;
end $$;

create or replace function public.hub_asks() returns setof public.hub_items
language sql security definer set search_path = public, pg_temp as $$
  update public.hub_items set status = 'seen' where status = 'queued' and kind in ('ask','task') returning *
$$;

create or replace function public.hub_import(p_items jsonb) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare it jsonb; ins int := 0; upd int := 0; skp int := 0; was_ins boolean; purged int;
begin
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) > 500 then raise exception 'bad_request'; end if;
  for it in select * from jsonb_array_elements(p_items) loop
    if it->>'batch' is null or it->>'ref' is null then raise exception 'bad_request'; end if;
    if coalesce(it->>'status', 'pending') not in ('draft','pending','queued') then raise exception 'bad_request'; end if;
    was_ins := null;
    insert into public.hub_items (kind, batch, ref, status, title, summary, priority, account, payload, flags, links, scheduled_for)
    values (it->>'kind', it->>'batch', it->>'ref',
            coalesce(it->>'status', case when it->>'kind' in ('ask','task') then 'queued' else 'pending' end),
            it->>'title', it->>'summary', coalesce(it->>'priority', 'med'), it->>'account',
            coalesce(it->'payload', '{}'::jsonb),
            coalesce(array(select jsonb_array_elements_text(coalesce(it->'flags', '[]'::jsonb))), '{}'),
            coalesce(it->'links', '[]'::jsonb), (it->>'scheduled_for')::timestamptz)
    on conflict (batch, ref) do update set
      title = excluded.title, summary = excluded.summary, priority = excluded.priority, account = excluded.account,
      payload = excluded.payload, flags = excluded.flags, links = excluded.links, scheduled_for = excluded.scheduled_for,
      status = excluded.status,
      rev = case when public.hub_items.payload is distinct from excluded.payload or public.hub_items.account is distinct from excluded.account
                 then public.hub_items.rev + 1 else public.hub_items.rev end
      where public.hub_items.status in ('draft','pending')
    returning (xmax = 0) into was_ins;
    if not found then skp := skp + 1; elsif was_ins then ins := ins + 1; else upd := upd + 1; end if;
  end loop;
  -- retention: sent email bodies and recipients older than 30 days are purged (org label, subject, message id stay)
  perform set_config('hub.editing', '1', true);
  with p as (update public.hub_items set payload = (payload - 'cc' - 'bcc') || jsonb_build_object('html', '[purged]', 'to', '[]'::jsonb)
    where kind = 'email_send' and status = 'done' and finished_at < now() - interval '30 days' and payload->>'html' <> '[purged]' returning 1)
  select count(*) into purged from p;
  perform set_config('hub.editing', '0', true);
  return jsonb_build_object('inserted', ins, 'updated', upd, 'skipped', skp, 'purged', purged);
end $$;

create or replace function public.hub_counts(p_kind text default null, p_batch text default null) returns jsonb
language sql security definer set search_path = public, pg_temp as $$
  select jsonb_build_object('pending',0,'approved',0,'done',0,'failed',0,'unknown',0) || coalesce(jsonb_object_agg(status, n), '{}'::jsonb)
  from (select status, count(*) n from public.hub_items
        where (p_kind is null or kind = p_kind) and (p_batch is null or batch = p_batch) group by status) s
$$;

create or replace function public.hub_state_set(p_key text, p_data jsonb, p_source text default 'claude', p_as_of timestamptz default now())
returns void language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if p_key !~ '^[a-z_]{1,32}$' or p_data is null or length(p_data::text) > 500000 then raise exception 'bad_request'; end if;
  if public._hub_has_secret(p_data::text) then raise exception 'secret_in_payload'; end if;
  insert into public.hub_state (key, data, as_of, source) values (p_key, p_data, coalesce(p_as_of, now()), left(p_source, 200))
    on conflict (key) do update set data = excluded.data, as_of = excluded.as_of, source = excluded.source;
end $$;

create or replace function public.hub_heartbeat(p_version text default null, p_last_run jsonb default null) returns void
language sql security definer set search_path = public, pg_temp as $$
  insert into public.hub_state (key, data, as_of, source)
  values ('worker', jsonb_build_object('last_seen', now(), 'version', p_version, 'last_run', p_last_run), now(), 'worker')
  on conflict (key) do update set data = excluded.data, as_of = excluded.as_of, source = excluded.source
$$;

create or replace function public.hub_agent_set(p_id text, p_name text, p_status text, p_started_at timestamptz default null,
  p_ended_at timestamptz default null, p_result_path text default null, p_note text default null) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if p_status not in ('running','done','failed') then raise exception 'bad_request'; end if;
  insert into public.hub_agents (id, name, status, started_at, ended_at, result_path, note, updated_at)
    values (p_id, p_name, p_status, p_started_at, p_ended_at, p_result_path, left(p_note, 200), now())
    on conflict (id) do update set name = excluded.name, status = excluded.status,
      started_at = coalesce(excluded.started_at, public.hub_agents.started_at), ended_at = coalesce(excluded.ended_at, public.hub_agents.ended_at),
      result_path = coalesce(excluded.result_path, public.hub_agents.result_path), note = coalesce(excluded.note, public.hub_agents.note), updated_at = now();
end $$;

-- ===== lockdown: nothing for anon/authenticated/public; service_role + owner only =====
do $$
declare t text; f record;
begin
  foreach t in array array['hub_items','hub_events','hub_state','hub_agents'] loop
    execute format('revoke all on public.%I from public, anon, authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
  execute 'revoke all on sequence public.hub_events_id_seq from public, anon, authenticated';
  execute 'grant usage, select on sequence public.hub_events_id_seq to service_role';
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and (p.proname like 'hub\_%' or p.proname like '\_hub\_%') loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    execute format('grant execute on function %s to service_role', f.sig);
  end loop;
end $$;

notify pgrst, 'reload schema';
