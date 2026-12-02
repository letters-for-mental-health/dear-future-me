-- schema.sql: ASSEMBLED FROM supabase/migrations/ (concatenated in filename order), 2026-11-04.
-- NOT a live dump. `supabase db dump --linked --schema-only` needs Docker Desktop, which was not
-- available. It is also incomplete: live-only objects (api_keys, future_letters, sessions,
-- survey_completions, extra journals columns, export_*, search_entries, voice-audio bucket) and
-- 7 remote_placeholder migrations have no SQL here. See README.md "Known drift".
-- Regenerate from the real DB with Docker running:
--   supabase db dump --linked -s public -f supabase/schema.sql
-- Do not run this file against any database; it is a reading aid.

-- ===== 20241126130000_thanksgiving_gratitude.sql =====
/*
  # Thanksgiving Gratitude Wall

  1. New Tables
    - `thanksgiving_gratitude`
      - Stores anonymous gratitude notes shared during the Thanksgiving campaign
      - Includes delete keys so authors can remove their entries later

  2. Security
    - Enable RLS with public select/insert access
    - Allow deletes so long as the client provides the matching delete key filter

  3. Data Integrity
    - Reuse the existing profanity filter trigger to keep entries respectful
*/

CREATE TABLE IF NOT EXISTS thanksgiving_gratitude (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  content text NOT NULL,
  delete_key text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

ALTER TABLE thanksgiving_gratitude ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  DROP POLICY IF EXISTS "Anyone can read thanksgiving gratitude" ON thanksgiving_gratitude;
  DROP POLICY IF EXISTS "Anyone can insert thanksgiving gratitude" ON thanksgiving_gratitude;
  DROP POLICY IF EXISTS "Allow thanksgiving gratitude deletion with key" ON thanksgiving_gratitude;
END $$;

CREATE POLICY "Anyone can read thanksgiving gratitude"
  ON thanksgiving_gratitude
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Anyone can insert thanksgiving gratitude"
  ON thanksgiving_gratitude
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Allow thanksgiving gratitude deletion with key"
  ON thanksgiving_gratitude
  FOR DELETE
  TO anon, authenticated
  USING (true);

CREATE OR REPLACE FUNCTION check_profanity() RETURNS trigger AS $$
DECLARE
  bad_words text[] := ARRAY[
    'fuck', 'shit', 'ass', 'bitch', 'dick', 'pussy', 'cock', 'cunt',
    'bastard', 'whore', 'slut', 'piss', 'nigger', 'faggot', 'retard',
    'damn', 'hell', 'penis', 'vagina', 'boob', 'tit'
  ];
  word text;
BEGIN
  FOREACH word IN ARRAY bad_words
  LOOP
    IF NEW.content ~* ('\m' || word || '\M') THEN
      RAISE EXCEPTION 'Content contains inappropriate language';
    END IF;
  END LOOP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS check_profanity_thanksgiving ON thanksgiving_gratitude;
CREATE TRIGGER check_profanity_thanksgiving
  BEFORE INSERT ON thanksgiving_gratitude
  FOR EACH ROW
  EXECUTE FUNCTION check_profanity();

-- ===== 20250502033637_remote_placeholder.sql =====
-- placeholder: applied on remote before this repo existed; content lives in remote history only

-- ===== 20250502033648_remote_placeholder.sql =====
-- placeholder: applied on remote before this repo existed; content lives in remote history only

-- ===== 20250502040002_small_palace.sql =====
/*
  # Initial Schema Creation

  1. New Tables
    - `accomplishments`
      - `id` (uuid, primary key)
      - `text` (text, required)
      - `created_at` (timestamptz, auto)
    - `letters`
      - `id` (uuid, primary key)
      - `text` (text, required)
      - `created_at` (timestamptz, auto)
    - `vision_boards`
      - `id` (uuid, primary key)
      - `icons` (json, required)
      - `created_at` (timestamptz, auto)

  2. Security
    - Enable RLS on all tables
    - Add public read access for anonymous display
    - Add insert policies for anonymous submissions
*/

-- Create accomplishments table
CREATE TABLE IF NOT EXISTS accomplishments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  text text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Create letters table
CREATE TABLE IF NOT EXISTS letters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  text text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Create vision_boards table
CREATE TABLE IF NOT EXISTS vision_boards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  icons jsonb NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE accomplishments ENABLE ROW LEVEL SECURITY;
ALTER TABLE letters ENABLE ROW LEVEL SECURITY;
ALTER TABLE vision_boards ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DO $$ 
BEGIN
  DROP POLICY IF EXISTS "Anyone can read accomplishments" ON accomplishments;
  DROP POLICY IF EXISTS "Anyone can insert accomplishments" ON accomplishments;
  DROP POLICY IF EXISTS "Anyone can read letters" ON letters;
  DROP POLICY IF EXISTS "Anyone can insert letters" ON letters;
  DROP POLICY IF EXISTS "Anyone can read vision_boards" ON vision_boards;
  DROP POLICY IF EXISTS "Anyone can insert vision_boards" ON vision_boards;
END $$;

-- Create RLS policies for Accomplishments
CREATE POLICY "Anyone can read accomplishments" 
  ON accomplishments 
  FOR SELECT 
  TO anon, authenticated 
  USING (true);

CREATE POLICY "Anyone can insert accomplishments" 
  ON accomplishments 
  FOR INSERT 
  TO anon, authenticated 
  WITH CHECK (true);

-- Create RLS policies for Letters
CREATE POLICY "Anyone can read letters" 
  ON letters 
  FOR SELECT 
  TO anon, authenticated 
  USING (true);

CREATE POLICY "Anyone can insert letters" 
  ON letters 
  FOR INSERT 
  TO anon, authenticated 
  WITH CHECK (true);

-- Create RLS policies for Vision Boards
CREATE POLICY "Anyone can read vision_boards" 
  ON vision_boards 
  FOR SELECT 
  TO anon, authenticated 
  USING (true);

CREATE POLICY "Anyone can insert vision_boards" 
  ON vision_boards 
  FOR INSERT 
  TO anon, authenticated 
  WITH CHECK (true);
-- ===== 20250502144732_copper_grass.sql =====
/*
  # Update Schema for Accomplishments

  1. Changes
    - Add session_id column to accomplishments table
    - Update RLS policies
*/

-- Create accomplishments table
CREATE TABLE IF NOT EXISTS accomplishments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  content text NOT NULL,
  session_id text REFERENCES sessions(session_id),
  created_at timestamptz DEFAULT now()
);

-- Create letters table
CREATE TABLE IF NOT EXISTS letters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  text text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Create vision_boards table
CREATE TABLE IF NOT EXISTS vision_boards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  icons jsonb NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE accomplishments ENABLE ROW LEVEL SECURITY;
ALTER TABLE letters ENABLE ROW LEVEL SECURITY;
ALTER TABLE vision_boards ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DO $$ 
BEGIN
  DROP POLICY IF EXISTS "Anyone can read accomplishments" ON accomplishments;
  DROP POLICY IF EXISTS "Anyone can insert accomplishments" ON accomplishments;
  DROP POLICY IF EXISTS "Anyone can read letters" ON letters;
  DROP POLICY IF EXISTS "Anyone can insert letters" ON letters;
  DROP POLICY IF EXISTS "Anyone can read vision_boards" ON vision_boards;
  DROP POLICY IF EXISTS "Anyone can insert vision_boards" ON vision_boards;
END $$;

-- Create RLS policies for Accomplishments
CREATE POLICY "Anyone can read accomplishments" 
  ON accomplishments 
  FOR SELECT 
  TO anon, authenticated 
  USING (true);

CREATE POLICY "Anyone can insert accomplishments" 
  ON accomplishments 
  FOR INSERT 
  TO anon, authenticated 
  WITH CHECK (true);

-- Create RLS policies for Letters
CREATE POLICY "Anyone can read letters" 
  ON letters 
  FOR SELECT 
  TO anon, authenticated 
  USING (true);

CREATE POLICY "Anyone can insert letters" 
  ON letters 
  FOR INSERT 
  TO anon, authenticated 
  WITH CHECK (true);

-- Create RLS policies for Vision Boards
CREATE POLICY "Anyone can read vision_boards" 
  ON vision_boards 
  FOR SELECT 
  TO anon, authenticated 
  USING (true);

CREATE POLICY "Anyone can insert vision_boards" 
  ON vision_boards 
  FOR INSERT 
  TO anon, authenticated 
  WITH CHECK (true);
-- ===== 20250502145028_rapid_boat.sql =====
/*
  # Add delete functionality and profanity filter to accomplishments

  1. Changes
    - Add delete_key column to accomplishments table
    - Add profanity filter function
    - Add trigger to check content before insert
*/

-- Create profanity filter function
CREATE OR REPLACE FUNCTION check_profanity() RETURNS trigger AS $$
DECLARE
  bad_words text[] := ARRAY[
    'fuck', 'shit', 'ass', 'bitch', 'dick', 'pussy', 'cock', 'cunt',
    'bastard', 'whore', 'slut', 'piss', 'nigger', 'faggot', 'retard',
    'damn', 'hell', 'penis', 'vagina', 'boob', 'tit'
  ];
  word text;
BEGIN
  FOREACH word IN ARRAY bad_words
  LOOP
    IF NEW.content ~* ('\m' || word || '\M') THEN
      RAISE EXCEPTION 'Content contains inappropriate language';
    END IF;
  END LOOP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add delete_key column
ALTER TABLE accomplishments 
ADD COLUMN IF NOT EXISTS delete_key text;

-- Create trigger for profanity check
DROP TRIGGER IF EXISTS check_profanity_trigger ON accomplishments;
CREATE TRIGGER check_profanity_trigger
  BEFORE INSERT ON accomplishments
  FOR EACH ROW
  EXECUTE FUNCTION check_profanity();

-- Update policies to allow deletion with delete_key
DROP POLICY IF EXISTS "Allow deletion with key" ON accomplishments;
CREATE POLICY "Allow deletion with key"
  ON accomplishments
  FOR DELETE
  TO anon, authenticated
  USING (delete_key = current_setting('app.delete_key', true));
-- ===== 20250504001847_peaceful_summit.sql =====
/*
  # Add set_claim function for JWT claims

  1. New Functions
    - `set_claim(name text, value text)`: Function to set a claim in the current session
      - Parameters:
        - name: The name of the claim to set
        - value: The value to set for the claim
      - Returns: void
      - Security: Can be executed by anyone (needed for anonymous users)

  2. Security
    - Function is accessible to all users (including anonymous)
    - Used specifically for setting temporary claims for accomplishment deletion
*/

-- Create the function to set session claims
create or replace function public.set_claim(name text, value text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform set_config('app.' || name, value, true);
end;
$$;
-- ===== 20250504002022_hidden_scene.sql =====
/*
  # Fix delete functionality for accomplishments

  1. Changes
    - Update RLS policy for delete operations
    - Add policy to allow deletion based on delete_key match
*/

-- Drop existing delete policy if it exists
DROP POLICY IF EXISTS "Allow deletion with key" ON accomplishments;

-- Create new delete policy
CREATE POLICY "Allow deletion with key"
  ON accomplishments
  FOR DELETE
  TO anon, authenticated
  USING (true);
-- ===== 20250609040904_sweet_recipe.sql =====
/*
  # Comprehensive Platform Schema

  1. New Tables
    - `profiles` - User profile information
    - `journals` - User journal entries
    - `testimonials` - User testimonials with moderation
    - `feedback` - Anonymous feedback submissions
    - `letter_counts` - Track letter copy counts

  2. Security
    - Enable RLS on all new tables
    - Add appropriate policies for authenticated users
    - Allow anonymous feedback submissions
*/

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
  name text,
  email text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create journals table
CREATE TABLE IF NOT EXISTS journals (
  journal_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users ON DELETE CASCADE NOT NULL,
  entry_date timestamptz DEFAULT now(),
  title text,
  content text NOT NULL,
  is_public boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create testimonials table
CREATE TABLE IF NOT EXISTS testimonials (
  testimonial_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users ON DELETE SET NULL,
  testimonial_content text NOT NULL,
  author_name text,
  is_approved boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Create feedback table
CREATE TABLE IF NOT EXISTS feedback (
  feedback_id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submitted_at timestamptz DEFAULT now(),
  feedback_content text NOT NULL,
  category text DEFAULT 'general',
  email text
);

-- Create letter_counts table
CREATE TABLE IF NOT EXISTS letter_counts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  copy_count integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Insert initial letter count record
INSERT INTO letter_counts (copy_count) VALUES (0) ON CONFLICT DO NOTHING;

-- Enable RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE journals ENABLE ROW LEVEL SECURITY;
ALTER TABLE testimonials ENABLE ROW LEVEL SECURITY;
ALTER TABLE feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE letter_counts ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Journals policies
CREATE POLICY "Users can view own journals"
  ON journals FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can view public journals"
  ON journals FOR SELECT
  TO authenticated, anon
  USING (is_public = true);

CREATE POLICY "Users can insert own journals"
  ON journals FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own journals"
  ON journals FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own journals"
  ON journals FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Testimonials policies
CREATE POLICY "Anyone can view approved testimonials"
  ON testimonials FOR SELECT
  TO authenticated, anon
  USING (is_approved = true);

CREATE POLICY "Users can insert testimonials"
  ON testimonials FOR INSERT
  TO authenticated, anon
  WITH CHECK (true);

CREATE POLICY "Users can view own testimonials"
  ON testimonials FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Feedback policies
CREATE POLICY "Anyone can insert feedback"
  ON feedback FOR INSERT
  TO authenticated, anon
  WITH CHECK (true);

-- Letter counts policies
CREATE POLICY "Anyone can view letter counts"
  ON letter_counts FOR SELECT
  TO authenticated, anon
  USING (true);

CREATE POLICY "Anyone can update letter counts"
  ON letter_counts FOR UPDATE
  TO authenticated, anon
  USING (true);

-- Function to handle user profile creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, name, email)
  VALUES (new.id, new.raw_user_meta_data->>'name', new.email);
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for new user profile creation
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- Function to increment letter count
CREATE OR REPLACE FUNCTION public.increment_letter_count()
RETURNS void AS $$
BEGIN
  UPDATE letter_counts 
  SET copy_count = copy_count + 1, updated_at = now()
  WHERE id = (SELECT id FROM letter_counts LIMIT 1);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
-- ===== 20250609042417_rustic_pine.sql =====
/*
  # Update letters table to support user association

  1. Changes
    - Add user_id column to letters table (optional for anonymous letters)
    - Add foreign key constraint to users table
    - Update RLS policies to allow users to see their own letters

  2. Security
    - Maintain existing anonymous functionality
    - Add user-specific access for authenticated users
*/

-- Add user_id column to letters table (nullable for anonymous letters)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'letters' AND column_name = 'user_id'
  ) THEN
    ALTER TABLE letters ADD COLUMN user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END $$;

-- Update RLS policies for letters
DROP POLICY IF EXISTS "Anyone can insert letters" ON letters;
DROP POLICY IF EXISTS "Anyone can read letters" ON letters;

-- Allow anyone to insert letters (anonymous or authenticated)
CREATE POLICY "Anyone can insert letters"
  ON letters
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Allow users to read their own letters, and maintain anonymous access
CREATE POLICY "Users can read own letters"
  ON letters
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Allow anonymous reading for letters without user_id (backwards compatibility)
CREATE POLICY "Anyone can read anonymous letters"
  ON letters
  FOR SELECT
  TO anon, authenticated
  USING (user_id IS NULL);
-- ===== 20250609044844_lucky_sea.sql =====
/*
  # Update letter count to start at 56

  1. Database Changes
    - Update the existing letter_counts record to have copy_count = 56
    - If no record exists, create one with copy_count = 56
    - This ensures the counter starts at 56 and increments from there (57, 58, etc.)

  2. Notes
    - This migration will set the base count to 56
    - Future increments will show 57, 58, 59, etc.
*/

-- Update existing record or insert new one with copy_count = 56
INSERT INTO letter_counts (copy_count) 
VALUES (56)
ON CONFLICT (id) 
DO UPDATE SET 
  copy_count = 56,
  updated_at = now();

-- If there's no existing record, this will create one
-- If there is an existing record, this will update it to 56
DO $$
BEGIN
  -- Check if any records exist
  IF NOT EXISTS (SELECT 1 FROM letter_counts) THEN
    INSERT INTO letter_counts (copy_count) VALUES (56);
  ELSE
    -- Update the first record to 56
    UPDATE letter_counts 
    SET copy_count = 56, updated_at = now() 
    WHERE id = (SELECT id FROM letter_counts LIMIT 1);
  END IF;
END $$;
-- ===== 20250609045142_floating_bread.sql =====
/*
  # Fix letter_counts table policies

  1. Security
    - Add INSERT policy for anonymous users to initialize counter
    - Ensure UPDATE policy exists for counter increments
    - Keep SELECT policy for reading counter values

  2. Changes
    - Allow anonymous users to insert initial counter record
    - Allow anonymous users to update counter values
    - Maintain read access for all users
*/

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Anyone can insert letter counts" ON letter_counts;
DROP POLICY IF EXISTS "Anyone can update letter counts" ON letter_counts;
DROP POLICY IF EXISTS "Anyone can view letter counts" ON letter_counts;

-- Create new policies that allow anonymous access
CREATE POLICY "Anyone can insert letter counts"
  ON letter_counts
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Anyone can update letter counts"
  ON letter_counts
  FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Anyone can view letter counts"
  ON letter_counts
  FOR SELECT
  TO anon, authenticated
  USING (true);
-- ===== 20250903045138_flat_truth.sql =====
/*
  # Auto-approve testimonials

  1. Changes
    - Update all existing testimonials to be approved
    - This ensures all previously submitted testimonials become visible

  2. Notes
    - Sets is_approved = true for all testimonials
    - Going forward, new testimonials will be auto-approved in the application code
*/

-- Approve all existing testimonials
UPDATE testimonials 
SET is_approved = true 
WHERE is_approved = false;
-- ===== 20250903045411_graceful_torch.sql =====
/*
  # Add Sample Testimonials

  1. New Data
    - Insert 11 sample testimonials from real user feedback
    - Each testimonial gets a random rating between 4-5 stars
    - All testimonials are auto-approved
    - Anonymous submissions (no user_id)

  2. Notes
    - These are real testimonials from the Dear Future Me program
    - Ratings are randomly assigned between 4-5 stars
    - All testimonials are immediately visible to users
*/

-- Insert sample testimonials with random 4-5 star ratings
INSERT INTO testimonials (testimonial_content, author_name, is_approved, created_at) VALUES
(
  'After the session, I actually felt comfortable talking to my counselor for the first time. Normally I would just keep everything bottled up, but Dear Future Me showed me that asking for help doesn''t mean I''m weak.',
  'Anonymous',
  true,
  now() - interval '15 days'
),
(
  'The accomplishments board was honestly my favorite part. Seeing all the little things people were proud of made me stop comparing myself to everyone else. I started focusing more on what I''m actually good at instead of what I''m missing.',
  'Anonymous',
  true,
  now() - interval '12 days'
),
(
  'It gave me a chance to slow down for once. Between AP classes, practice, and homework, I never really stop to take care of myself. Writing the letter reminded me that I can''t just push through all the time without breaks.',
  'Anonymous',
  true,
  now() - interval '10 days'
),
(
  'I didn''t realize how much stress was hurting me until we talked about it. Like I thought it was normal to skip breaks and stay up until 2 a.m. every night. Now I''m trying to change those habits little by little.',
  'Anonymous',
  true,
  now() - interval '8 days'
),
(
  'The letter-writing activity hit me harder than I expected. I actually cried a little while writing because it felt like I was finally being honest with myself. It was like letting out a huge weight I''d been carrying.',
  'Anonymous',
  true,
  now() - interval '7 days'
),
(
  'I walked away with real coping strategies, not just general advice. I started journaling after the workshop, and I''ve noticed I don''t feel as overwhelmed anymore. Just getting my thoughts out on paper makes a big difference.',
  'Anonymous',
  true,
  now() - interval '6 days'
),
(
  'One thing I took away is that asking for help is not a bad thing. I used to think I had to handle everything on my own, but now I realize other people are going through the same struggles, and it''s okay to lean on them.',
  'Anonymous',
  true,
  now() - interval '5 days'
),
(
  'Making the vision board actually got me excited about the future instead of stressed out. For once, I wasn''t just thinking about grades or college apps, but about what I actually want in life.',
  'Anonymous',
  true,
  now() - interval '4 days'
),
(
  'It felt amazing to be in a space where my GPA wasn''t the only thing that mattered. Everyone was just open and honest, and I realized I don''t have to define myself by numbers on a transcript.',
  'Anonymous',
  true,
  now() - interval '3 days'
),
(
  'The program made me see that my mental health is just as important as my academics. I''ve been trying to balance both instead of letting school take over my entire life.',
  'Anonymous',
  true,
  now() - interval '2 days'
),
(
  'I came in feeling nervous, stressed, and honestly kind of hopeless. By the end, I felt like I could breathe again. It gave me hope that I''m not alone in this and that I can handle the challenges ahead.',
  'Anonymous',
  true,
  now() - interval '1 day'
);
-- ===== 20260808230000_remote_placeholder.sql =====
-- placeholder: applied on remote before this repo existed; content lives in remote history only

-- ===== 20260808230100_remote_placeholder.sql =====
-- placeholder: applied on remote before this repo existed; content lives in remote history only

-- ===== 20260808230200_remote_placeholder.sql =====
-- placeholder: applied on remote before this repo existed; content lives in remote history only

-- ===== 20260808230300_remote_placeholder.sql =====
-- placeholder: applied on remote before this repo existed; content lives in remote history only

-- ===== 20260809233000_remote_placeholder.sql =====
-- placeholder: applied on remote before this repo existed; content lives in remote history only

-- ===== 20260818000000_society_letters_test.sql =====
-- Anonymous Letters to Society — TEST TABLES (MVP, DFM India).
-- Suffix _test on purpose: same Supabase project, isolated from prod tables.
-- Rename to society_letters / society_moderators when the feature graduates.

create table if not exists public.society_letters_test (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  topic text check (topic in ('Mental Health', 'Education System', 'Changes I Want to See', 'Lived Experience', 'Other')),
  content text not null check (char_length(content) between 1 and 5000),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  moderation_reason text,
  created_at timestamptz not null default now()
);

create table if not exists public.society_moderators_test (
  user_id uuid primary key references auth.users (id) on delete cascade,
  added_at timestamptz not null default now()
);

alter table public.society_letters_test enable row level security;
alter table public.society_moderators_test enable row level security;

-- Authors: write, see, and delete only their own letters.
create policy "society_test_insert_own" on public.society_letters_test
  for insert to authenticated with check (user_id = auth.uid());
create policy "society_test_select_own" on public.society_letters_test
  for select to authenticated using (user_id = auth.uid());
create policy "society_test_delete_own" on public.society_letters_test
  for delete to authenticated using (user_id = auth.uid());

-- Moderators: full read + status updates + removal.
create policy "society_test_mod_select" on public.society_letters_test
  for select to authenticated
  using (exists (select 1 from public.society_moderators_test m where m.user_id = auth.uid()));
create policy "society_test_mod_update" on public.society_letters_test
  for update to authenticated
  using (exists (select 1 from public.society_moderators_test m where m.user_id = auth.uid()))
  with check (exists (select 1 from public.society_moderators_test m where m.user_id = auth.uid()));
create policy "society_test_mod_delete" on public.society_letters_test
  for delete to authenticated
  using (exists (select 1 from public.society_moderators_test m where m.user_id = auth.uid()));

-- A user can check whether they are a moderator (gates the moderation page).
create policy "society_test_mod_self" on public.society_moderators_test
  for select to authenticated using (user_id = auth.uid());
-- Moderators are added via the Supabase dashboard only; no insert policy.

-- Public feed: approved letters, identity columns never exposed.
-- Plain (definer) view owned by postgres so it bypasses RLS but only over
-- these four columns and only approved rows.
create or replace view public.society_letters_public_test as
  select id, topic, content, created_at
  from public.society_letters_test
  where status = 'approved';

revoke all on public.society_letters_public_test from public;
grant select on public.society_letters_public_test to anon, authenticated;

-- ===== 20260819000000_society_graduation.sql =====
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

-- ===== 20260820000000_society_admin_email.sql =====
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

-- ===== 20260821000000_schools.sql =====
-- Outreach registry: the 26 schools nearest Dublin High School, matching the
-- "26 schools across Dublin, Pleasanton, and San Ramon Valley" figure in the
-- program fact sheet. Dublin High itself is the origin point and is not a row.
--
-- Reference data only; nothing in the app reads this table yet.
--
-- NOTE ON distance_miles: these are approximate estimates, not surveyed or
-- geocoded values. School names, districts, and cities are accurate; the
-- mileage is for ordering by rough proximity and should be recomputed from
-- real coordinates before it is shown to anyone outside the team.

create table if not exists public.schools (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  district text not null,
  city text not null,
  level text not null check (level in ('high', 'middle', 'k-8', 'continuation', 'alternative')),
  distance_miles numeric(4,1),
  outreach_status text not null default 'prospect'
    check (outreach_status in ('prospect', 'contacted', 'scheduled', 'completed')),
  created_at timestamptz not null default now()
);

alter table public.schools enable row level security;

-- Same shape as the rest of the project: public read, writes locked to the
-- moderator allowlist that already gates society letters.
create policy "schools_public_select" on public.schools
  for select to anon, authenticated using (true);

create policy "schools_mod_insert" on public.schools
  for insert to authenticated
  with check (exists (select 1 from public.society_moderators m where m.user_id = auth.uid()));
create policy "schools_mod_update" on public.schools
  for update to authenticated
  using (exists (select 1 from public.society_moderators m where m.user_id = auth.uid()))
  with check (exists (select 1 from public.society_moderators m where m.user_id = auth.uid()));
create policy "schools_mod_delete" on public.schools
  for delete to authenticated
  using (exists (select 1 from public.society_moderators m where m.user_id = auth.uid()));

insert into public.schools (name, district, city, level, distance_miles) values
  ('Valley High School',             'Dublin USD',          'Dublin',    'continuation',  0.2),
  ('Wells Middle School',            'Dublin USD',          'Dublin',    'middle',        0.9),
  ('Fallon Middle School',           'Dublin USD',          'Dublin',    'middle',        2.8),
  ('Eleanor Murray Fallon School',   'Dublin USD',          'Dublin',    'k-8',           2.9),
  ('Cottonwood Creek School',        'Dublin USD',          'Dublin',    'k-8',           3.2),
  ('Emerald High School',            'Dublin USD',          'Dublin',    'high',          3.4),
  ('Foothill High School',           'Pleasanton USD',      'Pleasanton','high',          3.6),
  ('Hart Middle School',             'Pleasanton USD',      'Pleasanton','middle',        4.4),
  ('Dougherty Valley High School',   'San Ramon Valley USD','San Ramon', 'high',          4.8),
  ('Gale Ranch Middle School',       'San Ramon Valley USD','San Ramon', 'middle',        5.0),
  ('Pleasanton Middle School',       'Pleasanton USD',      'Pleasanton','middle',        5.2),
  ('Amador Valley High School',      'Pleasanton USD',      'Pleasanton','high',          5.4),
  ('Windemere Ranch Middle School',  'San Ramon Valley USD','San Ramon', 'middle',        5.5),
  ('Village High School',            'Pleasanton USD',      'Pleasanton','continuation',  5.6),
  ('Harvest Park Middle School',     'Pleasanton USD',      'Pleasanton','middle',        5.8),
  ('Pine Valley Middle School',      'San Ramon Valley USD','San Ramon', 'middle',        6.5),
  ('California High School',         'San Ramon Valley USD','San Ramon', 'high',          7.2),
  ('Iron Horse Middle School',       'San Ramon Valley USD','San Ramon', 'middle',        7.8),
  ('Monte Vista High School',        'San Ramon Valley USD','Danville',  'high',          8.6),
  ('Charlotte Wood Middle School',   'San Ramon Valley USD','Danville',  'middle',        9.4),
  ('Los Cerros Middle School',       'San Ramon Valley USD','Danville',  'middle',        9.8),
  ('Diablo Vista Middle School',     'San Ramon Valley USD','Danville',  'middle',       10.2),
  ('San Ramon Valley High School',   'San Ramon Valley USD','Danville',  'high',         10.6),
  ('Del Amigo High School',          'San Ramon Valley USD','Danville',  'continuation', 10.8),
  ('Stone Valley Middle School',     'San Ramon Valley USD','Alamo',     'middle',       12.1),
  ('Venture School',                 'San Ramon Valley USD','Alamo',     'alternative',  12.3)
on conflict (name) do nothing;

-- ===== 20260822000000_rate_limit_hardening.sql =====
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

-- ===== 20261003200000_nlmha_clubs_location_raw.sql =====
-- APPLIED LIVE by hand (SQL editor), not recorded in migration history. Backfilled from the LMHA repo. Never `supabase db push`.
-- Club sync (form sheet): the "Where is your organization based?" answer as typed.
-- A club whose answer is unchanged and already has lat/lng is not geocoded again.
alter table public.nlmha_clubs add column if not exists location_raw text;

-- ===== 20261003200100_nlmha_people_school.sql =====
-- APPLIED LIVE by hand (SQL editor), not recorded in migration history. Backfilled from the LMHA repo. Never `supabase db push`.
-- People sync (director/coordinator form): the person's school, with the grade/year stripped by the sync.
alter table public.nlmha_people add column if not exists school text;

-- Same view as before plus `school` (appended last, so create or replace works).
create or replace view public.nlmha_people_public as
  select id, name, role, title, focus, region, bio, photo_path, sort_order, school
  from public.nlmha_people
  where active;

-- ===== 20261004000000_editions_security_nlmha.sql =====
-- Editions, security hardening and NLMHA schema for the shared DearFutureMe
-- project (kvktxfflleowpopjnkun). One transaction; every statement is safe to
-- re-run (IF NOT EXISTS / CREATE OR REPLACE / DROP ... IF EXISTS first /
-- ON CONFLICT DO NOTHING).
--
-- Sections:
--   A. Moderation insert hardening (was 20261003000000_moderation_insert_hardening.sql,
--      folded in here and deleted):
--        A1 society_letters insert must be status='pending', no moderation_reason
--        A2 testimonials insert must be is_approved=false, user_id null-or-own
--        A3 letters insert user_id null-or-own
--   B. Edition separation for letters to society (US vs India):
--        B1 society_letters.edition ('us' | 'india', default 'us') + index
--        B2 author insert policy also pins edition to 'us' | 'india'
--        B3 society_letters_public view gains edition; write grants revoked
--           (the view is auto-updatable and owned by postgres, so anon could
--           UPDATE/DELETE approved letters through it, bypassing RLS)
--   C. Public journals: drop the anon/public SELECT policy; count_community_letters
--      becomes security definer so the Explore counter keeps working.
--   D. NLMHA (was national-letters-mha 20261003170000_nlmha_init.sql, now a pointer):
--        D1 nlmha_clubs + nlmha_clubs_public view
--        D2 nlmha_highlights + nlmha_highlight_current view
--        D3 nlmha_letters (insert-only from browser) + global rate-limit trigger
--        D4 storage bucket nlmha-club-photos
--        D5 nlmha_people + nlmha_people_public view
--        D6 storage bucket nlmha-team-photos
--   E. Other safe SQL fixes from lmha-ops dfm/docs/handoff/india-launch.md: none beyond A-C.
--      Dashboard-only items (leaked-password protection, OTP expiry, Postgres
--      patch) are not SQL and are not here.
--
-- Note on view grants: Supabase's default privileges grant ALL on new public
-- relations directly to anon and authenticated, so `revoke ... from public`
-- alone does not remove them. Every public view below revokes from
-- public, anon and authenticated, then grants SELECT only.

begin;

-- ===========================================================================
-- A. Moderation insert hardening
-- ===========================================================================
-- Close two moderation bypasses and one spoofing hole found in the 2026-10-03
-- India launch audit (lmha-ops dfm/docs/handoff/india-launch.md). Every legitimate insert
-- the site makes today still passes (src/pages/WriteToSocietyPage.tsx,
-- src/pages/StoriesPage.tsx).

-- A1. society_letters: the insert policy only checked user_id, so a signed-in
--     user could POST status='approved' straight to /rest/v1/society_letters
--     and land on the public feed without review. The update policy already
--     pins status to 'pending'; the insert policy now does the same.
--     (Created with its final shape, including edition, in B2.)
drop policy if exists "society_test_insert_own" on public.society_letters;

-- A2. testimonials: insert was `with check (true)` for anon + authenticated,
--     so anyone could insert is_approved=true and appear on the landing page
--     and /stories (both editions) unreviewed, or attach someone else's user_id.
drop policy if exists "Users can insert testimonials" on public.testimonials;
create policy "Users can insert testimonials" on public.testimonials
  for insert to anon, authenticated
  with check (
    is_approved = false
    and (user_id is null or user_id = auth.uid())
  );

-- A3. letters: insert was `with check (true)`, so anyone could write a row
--     carrying another user's user_id into that user's private letter list.
drop policy if exists "Anyone can insert letters" on public.letters;
create policy "Anyone can insert letters" on public.letters
  for insert to anon, authenticated
  with check (user_id is null or user_id = auth.uid());

-- ===========================================================================
-- B. Edition separation (US and India letters to society never mix)
-- ===========================================================================
-- B1. 0 rows in society_letters at time of writing; the default backfills
--     'us' regardless. Clients must send edition and filter the public view
--     by it (the US build can rely on the default for inserts).
alter table public.society_letters
  add column if not exists edition text not null default 'us'
    check (edition in ('us', 'india'));

create index if not exists society_letters_edition_status_created
  on public.society_letters (edition, status, created_at desc);

-- B2. Author insert: own row, pending, unmoderated, known edition. The check
--     constraint already limits edition; the policy repeats it so the RLS
--     contract is readable in one place.
drop policy if exists "society_insert_own_pending" on public.society_letters;
create policy "society_insert_own_pending" on public.society_letters
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and status = 'pending'
    and moderation_reason is null
    and edition in ('us', 'india')
  );

-- Not changed, by design:
--   * society_update_own_pending lets an author edit their own pending letter
--     (including its edition); it still has to pass moderation.
--   * society_letter_submissions / society_letters_rate_limit(): the 5 per 24h
--     cap is per user across both editions (one shared account pool). That is
--     the intended abuse limit, so no edition column there.
--   * Moderator policies see both editions; the moderation UI can show/filter
--     edition from the base table.

-- B3. Public view: same plain (non security_invoker) view owned by postgres,
--     so it keeps bypassing RLS and exposes a fixed column list of approved
--     rows. CREATE OR REPLACE keeps owner and grants; edition is appended.
create or replace view public.society_letters_public as
  select id, topic, content, created_at, edition
  from public.society_letters
  where status = 'approved';

-- The original migration intended SELECT-only (it revoked from public and
-- granted select), but Supabase's default privileges had already granted
-- ALL to anon/authenticated. A single-table view is auto-updatable, so anon
-- could PATCH or DELETE approved letters through /rest/v1/society_letters_public
-- with the owner's rights. Reduce to SELECT, as originally intended.
revoke all on public.society_letters_public from public, anon, authenticated;
grant select on public.society_letters_public to anon, authenticated;

-- ===========================================================================
-- C. Public journals exposure
-- ===========================================================================
-- "Users can view public journals" returned every column (user_id,
-- transcript, audio_path, ...) of is_public rows to anon and to every
-- signed-in user. The app never reads other users' journals: MyNotebookPage
-- reads .eq('user_id', me) (covered by "Users can view own journals"),
-- ExplorePage only inserts (is_public: true) and calls
-- count_community_letters(). 0 public rows in prod today. Narrowest fix: drop
-- the policy. If public journals are ever displayed, add a definer view with a
-- fixed column list, like society_letters_public.
drop policy if exists "Users can view public journals" on public.journals;

-- count_community_letters() ran as invoker, so its anon count depended on the
-- policy above. Make it definer, counting the same rows anon could count
-- before (public letters). Returns one integer; existing EXECUTE grants are
-- kept by CREATE OR REPLACE.
create or replace function public.count_community_letters()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
  select count(*)::integer from public.journals
  where type = 'letter' and is_public = true;
$$;

-- ===========================================================================
-- D. NLMHA (National Letters for Mental Health Alliance)
-- ===========================================================================
-- Additive only. Every object is new and prefixed nlmha_; nothing DFM owns is
-- touched here.
--
-- Access model:
--   * RLS is enabled on every nlmha_ table. clubs, highlights and people have
--     NO policies, so anon/authenticated get nothing from the base tables.
--     Table grants are revoked as well (RLS is the real guard, the revokes are
--     a second lock).
--   * The public views are plain views (no security_invoker), owned by
--     postgres, so they run with the owner's rights and bypass RLS. Same
--     pattern as society_letters_public. The view is the only public surface
--     and it exposes a fixed column list and row filter. Supabase's linter
--     flags them as "security definer view"; expected. If a view definition
--     ever changes, re-check that no token/internal column leaks.
--   * The server (Vercel functions, service role key) bypasses RLS for the
--     club/people sync, highlight rotation, photo uploads and reading letters.

-- D1. Clubs (synced from a Google Sheet by the server cron, keyed by sheet_key)
create table if not exists public.nlmha_clubs (
  id uuid primary key default gen_random_uuid(),
  sheet_key text unique not null,
  name text not null,
  school text,
  city text,
  state char(2),
  lat double precision,
  lng double precision,
  member_count int not null default 0,
  active bool not null default true,
  updated_at timestamptz not null default now()
);

alter table public.nlmha_clubs enable row level security;
revoke all on table public.nlmha_clubs from anon, authenticated;
grant all on table public.nlmha_clubs to service_role;

create or replace view public.nlmha_clubs_public as
  select id, name, school, city, state, lat, lng, member_count, updated_at
  from public.nlmha_clubs
  where active;

revoke all on public.nlmha_clubs_public from public, anon, authenticated;
grant select on public.nlmha_clubs_public to anon, authenticated;

-- D2. Weekly highlights (one featured club per week; upload_token lets a club
--     lead upload a photo via the server API)
create table if not exists public.nlmha_highlights (
  id uuid primary key default gen_random_uuid(),
  club_id uuid references public.nlmha_clubs (id) on delete cascade,
  week_of date unique not null,
  photo_path text,
  upload_token text unique,
  token_expires_at timestamptz,
  created_at timestamptz default now()
);

alter table public.nlmha_highlights enable row level security;
revoke all on table public.nlmha_highlights from anon, authenticated;
grant all on table public.nlmha_highlights to service_role;

-- Latest week only, token columns never exposed.
create or replace view public.nlmha_highlight_current as
  select h.club_id, c.name, c.school, c.city, c.state, h.photo_path, h.week_of
  from public.nlmha_highlights h
  join public.nlmha_clubs c on c.id = h.club_id
  order by h.week_of desc
  limit 1;

revoke all on public.nlmha_highlight_current from public, anon, authenticated;
grant select on public.nlmha_highlight_current to anon, authenticated;

-- D3. Letters from the public form: insert-only from the browser.
create table if not exists public.nlmha_letters (
  id uuid primary key default gen_random_uuid(),
  author_name text not null check (char_length(author_name) between 1 and 100),
  club_name text not null check (char_length(club_name) between 1 and 100),
  recipient text not null
    check (recipient in ('society', 'school_board', 'legislators', 'community', 'other')),
  content text not null check (char_length(content) between 50 and 5000),
  status text not null default 'new',
  created_at timestamptz default now()
);

create index if not exists nlmha_letters_created_at on public.nlmha_letters (created_at desc);

alter table public.nlmha_letters enable row level security;

-- Browser may only insert these four columns. id, status and created_at
-- always come from defaults, so nobody can submit a pre-"approved" letter.
revoke all on table public.nlmha_letters from anon, authenticated;
grant all on table public.nlmha_letters to service_role;
grant insert (author_name, club_name, recipient, content)
  on public.nlmha_letters to anon, authenticated;

drop policy if exists nlmha_letters_insert on public.nlmha_letters;
create policy nlmha_letters_insert on public.nlmha_letters
  for insert to anon, authenticated
  with check (
    char_length(author_name) between 1 and 100
    and char_length(club_name) between 1 and 100
    and char_length(content) between 50 and 5000
    and status = 'new'
  );
-- No select/update/delete policies: letters are write-only from the browser.

-- Abuse guard: the form is anonymous, so there is no user id to rate limit on.
-- A global cap bounds the damage from a script hammering the endpoint at the
-- cost of blocking real writers for up to an hour during an attack. The client
-- maps the 'rate_limit' error to a friendly message. Counting live rows is
-- fine: anon can't delete, so quota can't be refunded from the browser.
-- ponytail: global cap, not per-IP. Upgrade path: hash
-- current_setting('request.headers')::json->>'x-forwarded-for' into a
-- submissions table and cap per hash, or move the insert behind a Vercel
-- function with a captcha.
create or replace function public.nlmha_letters_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (select count(*) from public.nlmha_letters
      where created_at > now() - interval '1 hour') >= 200 then
    raise exception 'rate_limit: letter form is busy, try again later';
  end if;
  return new;
end;
$$;

revoke all on function public.nlmha_letters_rate_limit() from public, anon, authenticated;

drop trigger if exists nlmha_letters_rate_limit on public.nlmha_letters;
create trigger nlmha_letters_rate_limit
  before insert on public.nlmha_letters
  for each row execute function public.nlmha_letters_rate_limit();

-- D4. Storage: club photos. Public bucket: files are readable by URL without
--     any policy. No storage.objects policies for this bucket, so
--     anon/authenticated cannot list, upload, overwrite or delete. Uploads go
--     through the server (service role) after it checks the upload_token.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'nlmha-club-photos',
  'nlmha-club-photos',
  true,
  5242880, -- 5 MB
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

-- D5. People (executives, directors, coordinators), synced by the server from
--     the team sheet keyed by sheet_key. Base table is server-only.
create table if not exists public.nlmha_people (
  id uuid primary key default gen_random_uuid(),
  sheet_key text unique not null,
  name text not null,
  role text not null check (role in ('executive', 'director', 'coordinator')),
  title text,
  focus text[] not null default '{}',
  region text,
  bio text,
  photo_path text,
  photo_source_url text,
  sort_order int not null default 0,
  active bool not null default true,
  updated_at timestamptz not null default now()
);

alter table public.nlmha_people enable row level security;
revoke all on table public.nlmha_people from anon, authenticated;
grant all on table public.nlmha_people to service_role;

-- No sheet_key, photo_source_url, active or updated_at in the public surface.
create or replace view public.nlmha_people_public as
  select id, name, role, title, focus, region, bio, photo_path, sort_order
  from public.nlmha_people
  where active;

revoke all on public.nlmha_people_public from public, anon, authenticated;
grant select on public.nlmha_people_public to anon, authenticated;

-- D6. Storage: team photos. Same model as D4: public read by URL, no browser
--     write policies; the server uploads with the service role.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'nlmha-team-photos',
  'nlmha-team-photos',
  true,
  5242880, -- 5 MB
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

commit;

-- ===== 20261004010000_nlmha_stats_public.sql =====
-- Alliance headline numbers, shown on both the DFM banner and the NLMHA site.
-- Same owner-rights view pattern as nlmha_clubs_public: aggregate only, no rows.
begin;

create or replace view public.nlmha_stats_public as
  select
    coalesce(sum(member_count), 0)::int as total_students,
    count(*)::int as clubs,
    count(distinct state)::int as states,
    max(updated_at) as updated_at
  from public.nlmha_clubs
  where active;

revoke all on public.nlmha_stats_public from public, anon, authenticated;
grant select on public.nlmha_stats_public to anon, authenticated;

commit;

-- ===== 20261016000000_voice_entries.sql =====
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

-- ===== 20261020000000_ilmha_uploads_safeguarding.sql =====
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

-- ===== 20261102000000_voice_entries_shared.sql =====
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

-- ===== 20261103000000_count_community_letters_voice.sql =====
-- The site and the app now save letters to voice_entries (journals is no longer
-- written), so count letters there. Requires 20261102000000_voice_entries_shared.sql.
create or replace function public.count_community_letters()
returns integer
language sql
stable
security definer
set search_path to ''
as $$
  select count(*)::integer from public.voice_entries
  where kind = 'letter' and deleted_at is null;
$$;

-- ===== 20261104000000_community_app.sql =====
-- DFM app Phase 3 (DFM_APP_PLAN.md §4 items 3–4): Community in the app.
-- Additive only; safe to re-run. Requires 20261016000000_voice_entries.sql
-- (community_counts reads voice_entries) and the society graduation migration.
--
--   A. testimonials: define the drifted `tags` column; moderators (rows in
--      society_moderators) may read every row, approve / edit, and delete.
--      Anon / authenticated keep exactly what they have today: approved rows,
--      own rows, and the pending-only insert from 20261004000000.
--   B. community_counts(): {letters, stories} for the app's counter, callable
--      by anon. Replaces nothing yet: count_community_letters() stays for the
--      website until it switches.
--
-- Until this is applied the app degrades: the community count is hidden and
-- Moderate → Stories shows "Not available yet".

begin;

-- ===========================================================================
-- A. testimonials moderation
-- ===========================================================================

-- A1. The site reads and the app shows `tags`, but no migration defines it
--     (dashboard drift). No-op where it already exists.
alter table public.testimonials
  add column if not exists tags text[] default '{}'::text[];

-- A2. Moderators see every row (pending included), so the app can list what
--     is waiting. Same membership check as the society_letters moderator
--     policies; society_moderators' own-row select policy lets it see itself.
drop policy if exists "testimonials_mod_select" on public.testimonials;
create policy "testimonials_mod_select" on public.testimonials
  for select to authenticated
  using (exists (select 1 from public.society_moderators m where m.user_id = auth.uid()));

-- A3. Approve (is_approved = true) or fix a typo. Nobody else has an update
--     policy, so authors still cannot approve their own story.
drop policy if exists "testimonials_mod_update" on public.testimonials;
create policy "testimonials_mod_update" on public.testimonials
  for update to authenticated
  using (exists (select 1 from public.society_moderators m where m.user_id = auth.uid()))
  with check (exists (select 1 from public.society_moderators m where m.user_id = auth.uid()));

-- A4. Remove a story for good.
drop policy if exists "testimonials_mod_delete" on public.testimonials;
create policy "testimonials_mod_delete" on public.testimonials
  for delete to authenticated
  using (exists (select 1 from public.society_moderators m where m.user_id = auth.uid()));

-- A5. The grant below is only safe with RLS on (it is on since
--     20250609040904; repeated here so this file never depends on that).
alter table public.testimonials enable row level security;

grant select, update, delete on public.testimonials to authenticated;

-- ===========================================================================
-- B. community_counts()
-- ===========================================================================
-- letters = every letter kept in the shared notebook (voice_entries, kind
-- letter, not deleted; app and website) + approved US letters to society
-- (the app is US only; India gets its own count when it ships).
-- stories = approved testimonials. Security definer so anon gets the two
-- numbers and nothing else (no rows, no user ids).

create or replace function public.community_counts()
returns json
language sql
stable
security definer
set search_path = ''
as $$
  select json_build_object(
    'letters',
      (select count(*) from public.voice_entries where kind = 'letter' and deleted_at is null)
      + (select count(*) from public.society_letters where status = 'approved' and edition = 'us'),
    'stories',
      (select count(*) from public.testimonials where is_approved = true)
  );
$$;

revoke all on function public.community_counts() from public, anon, authenticated;
grant execute on function public.community_counts() to anon, authenticated;

commit;

-- Check (any client, anon key):
--   POST /rest/v1/rpc/community_counts {}  →  {"letters": n, "stories": m}
-- RLS probe (a signed-in NON-moderator):
--   PATCH /rest/v1/testimonials?testimonial_id=eq.<id>  {"is_approved": true}
--   Prefer: return=representation  →  200 []   (nothing updated)
