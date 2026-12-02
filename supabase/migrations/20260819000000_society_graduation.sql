-- Dec 2, 2026: the admin email address is replaced with a placeholder for the public repo.
-- The live database already has the real value; to re-run, substitute it by hand.
-- Graduation (2026-08-19): _test tables approved for production use.
-- Renames keep all data, policies, and constraints attached.

alter table public.society_letters_test rename to society_letters;
alter table public.society_moderators_test rename to society_moderators;

drop view public.society_letters_public_test;
create or replace view public.society_letters_public as
  select id, topic, content, created_at
  from public.society_letters
  where status = 'approved';
revoke all on public.society_letters_public from public;
grant select on public.society_letters_public to anon, authenticated;

-- Edit-after-submit: authors may edit their own letters only while still
-- pending. with check keeps status pending, so authors cannot self-approve.
create policy "society_update_own_pending" on public.society_letters
  for update to authenticated
  using (user_id = auth.uid() and status = 'pending')
  with check (user_id = auth.uid() and status = 'pending');

-- Rate limit: max 5 submissions per rolling 24h per user. Runs as invoker;
-- the author's own-select RLS policy is enough to count their own rows.
create or replace function public.society_letters_rate_limit()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if (select count(*) from public.society_letters
      where user_id = new.user_id
        and created_at > now() - interval '24 hours') >= 5 then
    raise exception 'rate_limit: max 5 letters per 24 hours';
  end if;
  return new;
end;
$$;

create trigger society_letters_rate_limit
  before insert on public.society_letters
  for each row execute function public.society_letters_rate_limit();

-- Seed first moderator by sign-in email. Silent no-op if that email has no
-- account yet — edit the email below before pushing if Nick signs in with a
-- different address, or insert manually via the dashboard.
insert into public.society_moderators (user_id)
select id from auth.users where email = '<society-admin-email>'
on conflict do nothing;
