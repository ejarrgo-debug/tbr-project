-- TBR full setup. Safe to run more than once: paste into Supabase > SQL Editor > Run.
-- TBR — Supabase schema (Postgres). Run in the Supabase SQL editor.
-- One verified player record (the Passport) at the centre; everything else references it.

create extension if not exists "pgcrypto";

do $$ begin create type app_role as enum ('player', 'parent', 'coach', 'academy', 'scout', 'federation'); exception when duplicate_object then null; end $$;
do $$ begin create type verification as enum ('identity', 'academy', 'registered', 'ai-tracked'); exception when duplicate_object then null; end $$;
do $$ begin create type emirate as enum ('Abu Dhabi', 'Dubai', 'Sharjah', 'Ajman', 'Umm Al Quwain', 'Ras Al Khaimah', 'Fujairah', 'Al Ain'); exception when duplicate_object then null; end $$;

-- Accounts (one auth user can hold several roles, e.g. a parent who is also a coach)
create table if not exists profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text not null,
  roles app_role[] not null default '{player}',
  created_at timestamptz default now()
);

create table if not exists academies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  emirate emirate not null,
  owner_id uuid references profiles,
  licensed boolean default false,
  monthly_fee_aed int,
  created_at timestamptz default now()
);

-- THE PASSPORT
create table if not exists players (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid unique references profiles,          -- null for kids managed by a guardian
  guardian_id uuid references profiles,                 -- parent account for minors
  full_name text not null,
  handle text unique not null,
  birth_date date not null,                             -- verified against ID, drives eligibility
  position text check (position in ('PG','SG','SF','PF','C')),
  height_cm int,
  emirate emirate,
  nationality text,
  academy_id uuid references academies,
  school text,
  rating_1v1 int not null default 1200,
  rating_5v5 int not null default 1200,
  games int not null default 0,
  wins int not null default 0,
  verifications verification[] not null default '{}',
  public boolean not null default true,                 -- minors: guardian controls visibility
  created_at timestamptz default now()
);

create table if not exists player_moves (
  id uuid primary key default gen_random_uuid(),
  player_id uuid references players on delete cascade,
  kind text check (kind in ('academy','school','country')),
  from_name text, to_name text,
  confirmed_by_from boolean default false, confirmed_by_to boolean default false,
  moved_on date
);

create table if not exists courts (
  id uuid primary key default gen_random_uuid(),
  name text not null, area text, emirate emirate,
  lat double precision, lng double precision,
  indoor boolean default false, surface text,
  king_player_id uuid references players, king_defenses int default 0
);

create table if not exists challenges (
  id uuid primary key default gen_random_uuid(),
  from_player uuid references players, to_player uuid references players,
  court_id uuid references courts, scheduled_at timestamptz,
  first_to int default 11, message text,
  status text check (status in ('pending','accepted','declined','played','disputed')) default 'pending',
  created_at timestamptz default now()
);

-- A game only changes ratings once both sides (or an official) confirm it
create table if not exists games (
  id uuid primary key default gen_random_uuid(),
  mode text check (mode in ('1v1','5v5')) not null,
  court_id uuid references courts, challenge_id uuid references challenges, event_id uuid,
  played_at timestamptz default now(),
  home_player uuid references players, away_player uuid references players,
  home_score int, away_score int,
  verified_by text check (verified_by in ('AI referee','Coach','Event official')),
  home_confirmed boolean default false, away_confirmed boolean default false,
  home_delta int, away_delta int,
  vision_session_id text                                -- link to referee clips
);

create table if not exists game_stats (
  game_id uuid references games on delete cascade, player_id uuid references players,
  pts int, fgm int, fga int, tpm int, tpa int, ast int, reb int, stl int,
  primary key (game_id, player_id)
);

create table if not exists runs (
  id uuid primary key default gen_random_uuid(),
  court_id uuid references courts, host_id uuid references players,
  starts_at timestamptz, format text, level text, spots int, min_rating int, fee_aed int
);
create table if not exists run_players (run_id uuid references runs on delete cascade, player_id uuid references players, primary key (run_id, player_id));

create table if not exists coaches (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid unique references profiles,
  verified boolean default false, certs text[], specialties text[], languages text[],
  emirate emirate, rate_aed int, bio text
);

create table if not exists bookings (
  id uuid primary key default gen_random_uuid(),
  kind text check (kind in ('coach','court','event','run')),
  buyer_id uuid references profiles, coach_id uuid references coaches, court_slot_id uuid,
  starts_at timestamptz, amount_aed int,
  payment_ref text, status text check (status in ('held','released','refunded','disputed')) default 'held',
  created_at timestamptz default now()
);

create table if not exists evaluations (
  id uuid primary key default gen_random_uuid(),
  player_id uuid references players on delete cascade, coach_id uuid references coaches,
  scores jsonb not null,                                -- {scoring, handles, shooting, defense, athleticism, iq}
  focus text[], summary text, created_at timestamptz default now()
);

create table if not exists skill_tests (
  id uuid primary key default gen_random_uuid(),
  player_id uuid references players on delete cascade,
  name text, unit text, value numeric, lower_is_better boolean default false,
  recorded_by uuid references profiles, recorded_at timestamptz default now()
);

create table if not exists attendance (
  academy_id uuid references academies, player_id uuid references players, session_date date,
  present boolean, primary key (academy_id, player_id, session_date)
);

create table if not exists court_slots (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid references academies, venue text,
  starts_at timestamptz, duration_h numeric, price_aed int, booked boolean default false
);

create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  name text, kind text, starts_on date, emirate emirate, min_rating int,
  spots int, age_group text, status text, bracket_size int, sanctioned boolean default false
);

create table if not exists registrations (
  id uuid primary key default gen_random_uuid(),
  player_id uuid references players, club_id uuid references academies, season text,
  check_identity boolean, check_age boolean, check_transfer boolean, check_medical boolean,
  status text check (status in ('pending','approved','flagged')) default 'pending',
  decided_by uuid references profiles, created_at timestamptz default now()
);

create table if not exists shortlists (scout_id uuid references profiles, player_id uuid references players, note text, primary key (scout_id, player_id));

-- Row level security: on everywhere. Examples below; extend per table.
alter table players enable row level security;
drop policy if exists "public passports are readable" on players;
create policy "public passports are readable" on players for select using (public or guardian_id = auth.uid() or profile_id = auth.uid());
drop policy if exists "players and guardians edit their own" on players;
create policy "players and guardians edit their own" on players for update using (guardian_id = auth.uid() or profile_id = auth.uid());

alter table evaluations enable row level security;
drop policy if exists "evaluations readable with passport" on evaluations;
create policy "evaluations readable with passport" on evaluations for select using (exists (select 1 from players p where p.id = player_id and (p.public or p.guardian_id = auth.uid() or p.profile_id = auth.uid())));
drop policy if exists "verified coaches write evaluations" on evaluations;
create policy "verified coaches write evaluations" on evaluations for insert with check (exists (select 1 from coaches c where c.id = coach_id and c.profile_id = auth.uid() and c.verified));

-- Courts, runs and events are public to read; signed-in players host runs.
alter table courts enable row level security;
drop policy if exists "courts are public" on courts;
create policy "courts are public" on courts for select using (true);
alter table runs enable row level security;
drop policy if exists "runs are public" on runs;
create policy "runs are public" on runs for select using (true);
drop policy if exists "players host runs" on runs;
create policy "players host runs" on runs for insert with check (exists (select 1 from players p where p.id = host_id and p.profile_id = auth.uid()));
alter table events enable row level security;
drop policy if exists "events are public" on events;
create policy "events are public" on events for select using (true);

-- Every new sign-up gets a profile row.
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name) values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)));
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- TBR community layer: friends, follows, posts (Scene), ads, coach groups, trial requests.
-- Run AFTER schema.sql (or use setup.sql, which has everything in order).

create table if not exists friendships (
  a uuid references profiles on delete cascade,
  b uuid references profiles on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted')),
  created_at timestamptz default now(),
  primary key (a, b), check (a <> b)
);

create table if not exists follows (
  follower_id uuid references profiles on delete cascade,
  target_kind text not null check (target_kind in ('academy','coach')),
  target_id uuid not null,
  primary key (follower_id, target_kind, target_id)
);

create table if not exists posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references profiles on delete cascade,
  author_kind text not null check (author_kind in ('academy','coach','player')),
  academy_id uuid references academies,
  coach_id uuid references coaches,
  kind text not null check (kind in ('run','highlight','clinic','announce')),
  title text not null check (char_length(title) <= 60),
  caption text check (char_length(caption) <= 200),
  video_path text,                 -- Storage object in the 'clips' bucket
  cta_label text, cta_to text,
  created_at timestamptz default now()
);

-- Promoted posts. Players matching the audience see them, always labelled "Sponsored".
create table if not exists campaigns (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references posts on delete cascade,
  owner_id uuid not null references profiles on delete cascade,
  emirate text not null default 'All',
  max_age int not null default 25,
  min_rating int not null default 0,
  budget_per_day_aed int not null check (budget_per_day_aed >= 10),
  days int not null check (days between 1 and 30),
  status text not null default 'pending_payment' check (status in ('pending_payment','live','ended')),
  created_at timestamptz default now()
);

create table if not exists coach_groups (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references coaches,
  title text not null,
  kind text not null,
  court_id uuid references courts,
  starts_at timestamptz,
  when_label text,
  price_aed int not null default 0,
  spots int not null default 8,
  level text default 'All levels',
  blurb text,
  created_at timestamptz default now()
);
create table if not exists group_members (
  group_id uuid references coach_groups on delete cascade,
  player_id uuid references players,
  paid boolean default false,
  primary key (group_id, player_id)
);

create table if not exists trial_requests (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references academies,
  player_id uuid not null references players,
  session_label text not null,
  status text not null default 'pending' check (status in ('pending','confirmed','declined')),
  created_at timestamptz default now()
);

-- Row level security
alter table friendships enable row level security;
drop policy if exists "see your own friendships" on friendships;
create policy "see your own friendships" on friendships for select using (a = auth.uid() or b = auth.uid());
drop policy if exists "request a friend" on friendships;
create policy "request a friend" on friendships for insert with check (a = auth.uid());
drop policy if exists "accept or remove" on friendships;
create policy "accept or remove" on friendships for update using (b = auth.uid());
drop policy if exists "remove friendship" on friendships;
create policy "remove friendship" on friendships for delete using (a = auth.uid() or b = auth.uid());

alter table follows enable row level security;
drop policy if exists "manage your follows" on follows;
create policy "manage your follows" on follows for all using (follower_id = auth.uid()) with check (follower_id = auth.uid());

alter table posts enable row level security;
drop policy if exists "posts are public" on posts;
create policy "posts are public" on posts for select using (true);
drop policy if exists "post as yourself" on posts;
create policy "post as yourself" on posts for insert with check (author_id = auth.uid());
drop policy if exists "edit own posts" on posts;
create policy "edit own posts" on posts for update using (author_id = auth.uid());
drop policy if exists "delete own posts" on posts;
create policy "delete own posts" on posts for delete using (author_id = auth.uid());

alter table campaigns enable row level security;
drop policy if exists "owners see their campaigns" on campaigns;
create policy "owners see their campaigns" on campaigns for select using (owner_id = auth.uid());
drop policy if exists "owners create campaigns" on campaigns;
create policy "owners create campaigns" on campaigns for insert with check (owner_id = auth.uid());
-- Serving ads to players happens in a server function that checks the audience; players never read this table.

alter table coach_groups enable row level security;
drop policy if exists "groups are public" on coach_groups;
create policy "groups are public" on coach_groups for select using (true);
drop policy if exists "coaches host groups" on coach_groups;
create policy "coaches host groups" on coach_groups for insert with check (exists (select 1 from coaches c where c.id = coach_id and c.profile_id = auth.uid()));
drop policy if exists "coaches edit own groups" on coach_groups;
create policy "coaches edit own groups" on coach_groups for update using (exists (select 1 from coaches c where c.id = coach_id and c.profile_id = auth.uid()));

alter table group_members enable row level security;
drop policy if exists "member counts are public" on group_members;
create policy "member counts are public" on group_members for select using (true);
drop policy if exists "join as yourself" on group_members;
create policy "join as yourself" on group_members for insert with check (exists (select 1 from players p where p.id = player_id and (p.profile_id = auth.uid() or p.guardian_id = auth.uid())));

alter table trial_requests enable row level security;
drop policy if exists "players and academies see trials" on trial_requests;
create policy "players and academies see trials" on trial_requests for select using (
  exists (select 1 from players p where p.id = player_id and (p.profile_id = auth.uid() or p.guardian_id = auth.uid()))
  or exists (select 1 from academies a where a.id = academy_id and a.owner_id = auth.uid()));
drop policy if exists "players request trials" on trial_requests;
create policy "players request trials" on trial_requests for insert with check (exists (select 1 from players p where p.id = player_id and (p.profile_id = auth.uid() or p.guardian_id = auth.uid())));
drop policy if exists "academies answer trials" on trial_requests;
create policy "academies answer trials" on trial_requests for update using (exists (select 1 from academies a where a.id = academy_id and a.owner_id = auth.uid()));

-- Video storage: public read, each user uploads only into their own folder (clips/<user id>/file)
insert into storage.buckets (id, name, public) values ('clips', 'clips', true) on conflict do nothing;
drop policy if exists "clips are public" on storage.objects;
create policy "clips are public" on storage.objects for select using (bucket_id = 'clips');
drop policy if exists "upload to your own folder" on storage.objects;
create policy "upload to your own folder" on storage.objects for insert with check (bucket_id = 'clips' and (storage.foldername(name))[1] = auth.uid()::text);

-- DEMO courts so the map isn't empty on day one. These are made-up courts placed at area centres.
-- Delete them and add real courts (name, area, exact lat/lng) before launch:
--   delete from courts where name like '% (demo)';
insert into courts (name, area, emirate, lat, lng, indoor, surface)
select v.name, v.area, v.emirate::emirate, v.lat, v.lng, v.indoor, v.surface from (values
  ('The Cage (demo)', 'Al Barsha', 'Dubai', 25.1136, 55.2003, false, 'Acrylic'),
  ('Marina Rooftop (demo)', 'Dubai Marina', 'Dubai', 25.0805, 55.1403, false, 'Sport tile'),
  ('Creek Park Courts (demo)', 'Oud Metha', 'Dubai', 25.2399, 55.3325, false, 'Asphalt'),
  ('Northside Arena (demo)', 'Al Quoz', 'Dubai', 25.153, 55.242, true, 'Hardwood'),
  ('Corniche Blacktop (demo)', 'Corniche', 'Abu Dhabi', 24.4764, 54.341, false, 'Acrylic'),
  ('Capital Dome (demo)', 'Khalifa City', 'Abu Dhabi', 24.4196, 54.577, true, 'Hardwood'),
  ('Saadiyat Courts (demo)', 'Saadiyat', 'Abu Dhabi', 24.542, 54.433, false, 'Sport tile'),
  ('Al Majaz Hoops (demo)', 'Al Majaz', 'Sharjah', 25.3256, 55.3864, false, 'Acrylic'),
  ('Skills Lab Gym (demo)', 'Muwaileh', 'Sharjah', 25.293, 55.459, true, 'Hardwood'),
  ('Ajman Beach Court (demo)', 'Corniche', 'Ajman', 25.411, 55.438, false, 'Asphalt'),
  ('Oasis Hall (demo)', 'Al Jimi', 'Al Ain', 24.242, 55.736, true, 'Hardwood'),
  ('Mountain Court (demo)', 'Al Hamra', 'Ras Al Khaimah', 25.696, 55.782, false, 'Acrylic'),
  ('East Coast Run (demo)', 'Fujairah City', 'Fujairah', 25.1288, 56.3265, false, 'Asphalt'),
  ('UAQ Waterfront (demo)', 'Old Town', 'Umm Al Quwain', 25.565, 55.555, false, 'Sport tile')
) as v(name, area, emirate, lat, lng, indoor, surface)
where not exists (select 1 from courts c where c.name = v.name);
