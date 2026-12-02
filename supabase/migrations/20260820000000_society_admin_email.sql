-- Dec 2, 2026: the admin email address is replaced with a placeholder for the public repo.
-- The live database already has the real value; to re-run, substitute it by hand.
-- Set the real DFM India admin account for moderation.
-- The earlier graduation migration seeded a placeholder email that was a
-- guess; this migration installs the correct one and clears the guess.

insert into public.society_moderators (user_id)
select id from auth.users where email = '<society-admin-email>'
on conflict do nothing;

-- Drop the placeholder, but only once the real admin row exists, so this can
-- never leave the table with zero moderators and lock everyone out.
delete from public.society_moderators
where user_id in (
        select id from auth.users where email = '<society-admin-email>'
      )
  and exists (
        select 1
        from public.society_moderators m
        join auth.users u on u.id = m.user_id
        where u.email = '<society-admin-email>'
      );
