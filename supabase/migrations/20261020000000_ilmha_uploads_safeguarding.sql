-- ILMHA (International Letters for Mental Health Alliance, formerly NLMHA):
-- letter uploads (photo/PDF) and safeguarding flags on nlmha_letters.
--
-- APPLIED LIVE (verified read-only 2026-11-04) to project kvktxfflleowpopjnkun, by hand in
-- the SQL editor. Not recorded in the migration history table; never `supabase db push`
-- (see supabase/README.md). Backfilled here from branch ilmha-uploads-safeguarding.
--
-- Additive and idempotent: safe to run twice. Only nlmha_ objects are touched.
--
--   1. nlmha_letters: file_path, risk_flag, risk_terms, reviewed_at.
--   2. nlmha_letters_safeguard(): before-insert trigger that flags letters
--      containing risk phrases (status 'flagged') and marks uploads
--      'needs_transcription'.
--   3. nlmha_letters_insert policy: same checks as before, but accepts the
--      status the trigger sets (see the note there).
--   4. Private bucket nlmha-letter-uploads (server only).
--   5. nlmha_letters_review_queue view (service role only).
--
-- Site side: national-letters-mha src/lib/safeguarding.ts (same phrase list,
-- checked by scripts/safeguarding.test.mjs), api/letter-upload.ts,
-- docs/safeguarding.md.

begin;

-- 1. Columns. Uploaded letters still satisfy the content check (50-5000
--    chars, not null): the server writes a fixed placeholder and the reviewer
--    transcribes the file. No existing constraint changes.
alter table public.nlmha_letters
  add column if not exists file_path text,
  add column if not exists risk_flag boolean not null default false,
  add column if not exists risk_terms text[] not null default '{}',
  add column if not exists reviewed_at timestamptz;

-- Column grants stay as they are: anon/authenticated may insert only
-- author_name, club_name, recipient, content. They cannot set file_path,
-- risk_flag, risk_terms, reviewed_at or status, and the trigger below
-- overwrites risk_flag/risk_terms on every insert anyway.

-- 2. Safeguarding trigger. Over-flags on purpose: a flag only puts the letter
--    at the top of the human review queue. The phrase list MUST match
--    RISK_PHRASES in the site's src/lib/safeguarding.ts (same format: letters
--    and spaces, trailing * = any word ending). Matching is case-insensitive
--    and whole-word after dropping apostrophes and folding hyphens/whitespace
--    to one space, mirroring riskTerms().
create or replace function public.nlmha_letters_safeguard()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  phrases text[] := array[
    'suicid*',
    'kill myself',
    'killing myself',
    'end my life',
    'ending my life',
    'want to die',
    'wanna die',
    'dont want to be alive',
    'dont want to live',
    'self harm*',
    'hurt myself',
    'hurting myself',
    'cut myself',
    'cutting myself',
    'no reason to live',
    'better off dead',
    'better off without me',
    'overdos*',
    'not safe at home',
    'someone is hurting me',
    'abusing me',
    'abused me'
  ];
  body text := regexp_replace(
    regexp_replace(lower(new.content), '[''’]', '', 'g'),
    '[\s-]+', ' ', 'g');
  p text;
  hits text[] := '{}';
begin
  foreach p in array phrases loop
    if body ~ ('\m' || replace(p, '*', '\w*') || '\M') then
      hits := hits || p;
    end if;
  end loop;
  new.risk_terms := hits;
  new.risk_flag := cardinality(hits) > 0;
  if new.risk_flag then
    new.status := 'flagged';
  elsif new.file_path is not null then
    new.status := 'needs_transcription';
  end if;
  return new;
end;
$$;

revoke all on function public.nlmha_letters_safeguard() from public, anon, authenticated;

-- Runs after nlmha_letters_rate_limit (same timing, triggers fire in name order).
drop trigger if exists nlmha_letters_safeguard on public.nlmha_letters;
create trigger nlmha_letters_safeguard
  before insert on public.nlmha_letters
  for each row execute function public.nlmha_letters_safeguard();

-- 3. Insert policy. RLS WITH CHECK runs on the row AFTER before-insert
--    triggers, so the old `status = 'new'` would reject every typed letter the
--    trigger flags. The new check ties status to risk_flag, which only the
--    trigger can set, so a browser insert still cannot choose its status, and
--    it can never carry a file_path. Every other check is unchanged.
drop policy if exists nlmha_letters_insert on public.nlmha_letters;
create policy nlmha_letters_insert on public.nlmha_letters
  for insert to anon, authenticated
  with check (
    char_length(author_name) between 1 and 100
    and char_length(club_name) between 1 and 100
    and char_length(content) between 50 and 5000
    and status = case when risk_flag then 'flagged' else 'new' end
    and file_path is null
    and reviewed_at is null
  );

-- 4. Storage: uploaded letters. Private (no public URL) and no
--    storage.objects policies, so anon/authenticated cannot read, list or
--    write. /api/letter-upload stores files with the service role at
--    <YYYY-MM-DD>/<uuid>.<ext>; reviewers open them from the dashboard or a
--    signed URL.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'nlmha-letter-uploads',
  'nlmha-letter-uploads',
  false,
  4194304, -- 4 MB
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do nothing;

-- 5. Review queue: unreviewed letters, flagged first, then newest. Service
--    role only (the server and the dashboard SQL editor). Mark a letter done
--    with: update public.nlmha_letters set reviewed_at = now() where id = ...;
create or replace view public.nlmha_letters_review_queue as
  select id, created_at, status, risk_flag, risk_terms, club_name, recipient,
         author_name, file_path, content
  from public.nlmha_letters
  where reviewed_at is null
  order by risk_flag desc, created_at desc;

revoke all on public.nlmha_letters_review_queue from public, anon, authenticated;
grant select on public.nlmha_letters_review_queue to service_role;

comment on view public.nlmha_letters_review_queue is
  'ILMHA safeguarding review queue: unreviewed letters, flagged first, then newest. Service role only. See national-letters-mha docs/safeguarding.md.';

commit;
