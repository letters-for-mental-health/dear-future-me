-- Self-service account deletion (App Store Guideline 5.1.1(v): apps with account
-- creation must offer account deletion in the app).
--
-- Applied to the live project by hand on 2026-11-26 (supabase db query --linked -f), not via
-- db push, so it is not recorded in the remote migration history. Idempotent.
--
-- Deletes the calling user's auth.users row. Tables that reference auth.users ON DELETE
-- CASCADE go with it: api_keys, journals, letters, profiles, society_letters,
-- society_letter_submissions, society_moderators, voice_entries.
-- testimonials.user_id is ON DELETE SET NULL, so this function deletes the user's
-- testimonials explicitly. feedback has no user_id: rows are removed by matching the
-- account email. Not removed: rows keyed only by session_id (accomplishments, vision_boards,
-- future_letters, sessions, survey_completions, thanksgiving_gratitude) and
-- nlmha_newsletter_signups (separate list, has its own unsubscribe). Both are disclosed
-- on /privacy. Storage objects are not touched (storage.protect_delete blocks SQL deletes).
-- If a table ever gains a non-cascading FK to auth.users the delete raises 23503 and
-- nothing changes.
--
-- SECURITY DEFINER because authenticated users cannot touch auth.users. It can only ever
-- delete auth.uid(). search_path is empty, every name is schema-qualified.
-- Rollback: drop function if exists public.delete_my_account();
-- (deleted accounts cannot be restored)

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text;
begin
  if auth.uid() is null then
    raise exception 'not signed in' using errcode = '28000';
  end if;
  select email into v_email from auth.users where id = auth.uid();
  delete from public.testimonials where user_id = auth.uid();
  delete from public.feedback where v_email is not null and lower(email) = lower(v_email);
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_my_account() from public, anon, authenticated;
grant execute on function public.delete_my_account() to authenticated;
