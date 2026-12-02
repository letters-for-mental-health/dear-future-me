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
