-- Hardens the society letter rate limit. Two problems with the original:
--   1. The function ran as invoker, so it counted through the author's own
--      select policy. Correct at the time, but narrowing that policy later
--      would have made the limit silently stop counting — a fail-open
--      security control.
--   2. It counted live rows, so deleting a letter freed quota.
-- Both are fixed by counting from an append-only audit table inside a
-- security definer function.

create table if not exists public.society_letter_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists society_letter_submissions_user_time
  on public.society_letter_submissions (user_id, created_at desc);

-- RLS on with no policies at all: unreachable from anon and authenticated
-- clients. Only the security definer trigger below writes to it, and nothing
-- deletes from it, which is what makes the quota non-refundable.
alter table public.society_letter_submissions enable row level security;

-- Backfill so existing letters still count against their author's quota.
insert into public.society_letter_submissions (user_id, created_at)
select user_id, created_at from public.society_letters
on conflict do nothing;

create or replace function public.society_letters_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (select count(*) from public.society_letter_submissions
      where user_id = new.user_id
        and created_at > now() - interval '24 hours') >= 5 then
    raise exception 'rate_limit: max 5 letters per 24 hours';
  end if;

  insert into public.society_letter_submissions (user_id) values (new.user_id);
  return new;
end;
$$;

revoke all on function public.society_letters_rate_limit() from public;
