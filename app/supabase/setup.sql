-- TBR full setup for a NEW Supabase project. Safe to run more than once. Paste into Supabase > SQL Editor > Run.
-- Existing project that already ran the older setup? Run migrations/002_real_mode.sql instead.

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

-- ===== community =====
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

-- ===== real mode =====
-- TBR 002: real-data mode. Safe to run more than once.
-- Run in Supabase > SQL Editor. It (1) removes the made-up demo courts, (2) adds the columns real
-- accounts need, (3) turns on Row Level Security for EVERY table with explicit policies, and
-- (4) adds the server functions that must not be trusted to the browser (ratings, kings, ads).

-- ---------------------------------------------------------------------------------------------
-- 0. No demo content
-- ---------------------------------------------------------------------------------------------
delete from courts where name like '% (demo)';

-- ---------------------------------------------------------------------------------------------
-- 1. Columns
-- ---------------------------------------------------------------------------------------------
alter table profiles  add column if not exists organization text;
alter table profiles  add column if not exists onboarded boolean not null default false;

alter table academies add column if not exists area text;
alter table academies add column if not exists tagline text;
alter table academies add column if not exists vibes text[] not null default '{}';
alter table academies add column if not exists schedule jsonb not null default '[]';
alter table academies add column if not exists trial_price_aed int not null default 0;
alter table academies add column if not exists trial_note text;
alter table academies add column if not exists facilities text[] not null default '{}';
alter table academies add column if not exists age_groups text[] not null default '{}';
alter table academies add column if not exists founded int;
alter table academies add column if not exists hue int not null default 350;

alter table players   add column if not exists academy_confirmed boolean not null default false;
alter table players   add column if not exists birth_year int generated always as (extract(year from birth_date)::int) stored;

alter table courts    add column if not exists created_by uuid references profiles default auth.uid();

alter table coaches   add column if not exists name text;
alter table coaches   add column if not exists years int;
alter table coaches   add column if not exists headline text;

alter table games     add column if not exists status text not null default 'pending';
alter table games     add column if not exists submitted_by uuid references profiles;
alter table games     drop constraint if exists games_status_check;
alter table games     add constraint games_status_check check (status in ('pending','confirmed','disputed'));
alter table games     drop constraint if exists games_verified_by_check;
alter table games     add constraint games_verified_by_check check (verified_by in ('AI referee','Coach','Event official','Both players'));
alter table games     alter column verified_by set default 'Both players';

alter table bookings  add column if not exists player_id uuid references players;
alter table bookings  add column if not exists note text;
alter table bookings  add column if not exists label text;
alter table bookings  drop constraint if exists bookings_status_check;
alter table bookings  add constraint bookings_status_check check (status in ('requested','confirmed','declined','completed','held','released','refunded','disputed'));
alter table bookings  alter column status set default 'requested';

alter table skill_tests add column if not exists self_reported boolean not null default true;

alter table events    add column if not exists organizer_id uuid references profiles default auth.uid();
alter table events    add column if not exists organizer_name text;
alter table events    add column if not exists description text;
alter table events    add column if not exists prize text;

alter table posts     add column if not exists player_id uuid references players;

alter table campaigns alter column status set default 'live';

-- Friendships are between PLAYERS (so a parent can manage a child's circle).
drop table if exists friendships;
create table friendships (
  a uuid not null references players on delete cascade,      -- who asked
  b uuid not null references players on delete cascade,      -- who was asked
  status text not null default 'pending' check (status in ('pending','accepted')),
  created_at timestamptz default now(),
  primary key (a, b), check (a <> b)
);

create table if not exists event_entries (
  event_id uuid references events on delete cascade,
  player_id uuid references players on delete cascade,
  created_at timestamptz default now(),
  primary key (event_id, player_id)
);
create table if not exists post_likes (
  post_id uuid references posts on delete cascade,
  profile_id uuid references profiles on delete cascade default auth.uid(),
  primary key (post_id, profile_id)
);
create table if not exists ad_impressions (
  campaign_id uuid references campaigns on delete cascade,
  viewer_id uuid references profiles on delete cascade,
  created_at timestamptz default now(),
  primary key (campaign_id, viewer_id)
);

create index if not exists players_rating_idx on players (rating_1v1 desc);
create index if not exists players_academy_idx on players (academy_id);
create index if not exists games_home_idx on games (home_player, played_at desc);
create index if not exists games_away_idx on games (away_player, played_at desc);
create index if not exists posts_created_idx on posts (created_at desc);

-- ---------------------------------------------------------------------------------------------
-- 2. Helper functions (security definer so policies can use them without recursion)
-- ---------------------------------------------------------------------------------------------
create or replace function public.is_system() returns boolean language sql stable as $$
  select coalesce(current_setting('tbr.system', true), '') = '1' or auth.uid() is null
$$;
create or replace function public.owns_player(pid uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from players p where p.id = pid and (p.profile_id = auth.uid() or p.guardian_id = auth.uid()))
$$;
create or replace function public.owns_academy(aid uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from academies a where a.id = aid and a.owner_id = auth.uid())
$$;
create or replace function public.owns_coach(cid uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from coaches c where c.id = cid and c.profile_id = auth.uid())
$$;
create or replace function public.is_public_player(pid uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from players p where p.id = pid and p.public)
$$;
-- A coach may evaluate a player if they are verified, or the player is in one of their groups,
-- or has a confirmed booking with them. Stops strangers writing on a child's Passport.
create or replace function public.can_evaluate(cid uuid, pid uuid) returns boolean language sql stable security definer set search_path = public as $$
  select owns_coach(cid) and (
    exists (select 1 from coaches c where c.id = cid and c.verified)
    or exists (select 1 from group_members gm join coach_groups g on g.id = gm.group_id where g.coach_id = cid and gm.player_id = pid)
    or exists (select 1 from bookings b where b.coach_id = cid and b.player_id = pid and b.status in ('confirmed','completed')))
$$;

-- ---------------------------------------------------------------------------------------------
-- 3. Protection triggers: users can't grant themselves ratings, badges or crowns
-- ---------------------------------------------------------------------------------------------
create or replace function public.protect_players() returns trigger language plpgsql as $$
begin
  if public.is_system() then return new; end if;
  if tg_op = 'INSERT' then
    new.rating_1v1 := 1200; new.rating_5v5 := 1200; new.games := 0; new.wins := 0;
    new.verifications := '{}'; new.academy_confirmed := false;
    return new;
  end if;
  new.rating_1v1 := old.rating_1v1; new.rating_5v5 := old.rating_5v5; new.games := old.games; new.wins := old.wins;
  new.birth_date := old.birth_date; new.profile_id := old.profile_id; new.guardian_id := old.guardian_id;
  new.verifications := old.verifications; new.academy_confirmed := old.academy_confirmed;
  if new.academy_id is distinct from old.academy_id then
    new.academy_confirmed := false;
    new.verifications := array_remove(old.verifications, 'academy'::verification);
  end if;
  return new;
end $$;
drop trigger if exists protect_players_trg on players;
create trigger protect_players_trg before insert or update on players for each row execute function public.protect_players();

create or replace function public.protect_academies() returns trigger language plpgsql as $$
begin
  if public.is_system() then return new; end if;
  if tg_op = 'INSERT' then new.licensed := false; new.owner_id := auth.uid(); return new; end if;
  new.licensed := old.licensed; new.owner_id := old.owner_id; return new;
end $$;
drop trigger if exists protect_academies_trg on academies;
create trigger protect_academies_trg before insert or update on academies for each row execute function public.protect_academies();

create or replace function public.protect_coaches() returns trigger language plpgsql as $$
begin
  if public.is_system() then return new; end if;
  if tg_op = 'INSERT' then new.verified := false; return new; end if;
  new.verified := old.verified; new.profile_id := old.profile_id; return new;
end $$;
drop trigger if exists protect_coaches_trg on coaches;
create trigger protect_coaches_trg before insert or update on coaches for each row execute function public.protect_coaches();

create or replace function public.protect_courts() returns trigger language plpgsql as $$
begin
  if public.is_system() then return new; end if;
  if tg_op = 'INSERT' then new.king_player_id := null; new.king_defenses := 0; new.created_by := auth.uid(); return new; end if;
  new.king_player_id := old.king_player_id; new.king_defenses := old.king_defenses; new.created_by := old.created_by; return new;
end $$;
drop trigger if exists protect_courts_trg on courts;
create trigger protect_courts_trg before insert or update on courts for each row execute function public.protect_courts();

create or replace function public.protect_events() returns trigger language plpgsql as $$
begin
  if public.is_system() then return new; end if;
  new.sanctioned := false;
  if tg_op = 'UPDATE' then new.sanctioned := old.sanctioned; new.organizer_id := old.organizer_id; else new.organizer_id := auth.uid(); end if;
  return new;
end $$;
drop trigger if exists protect_events_trg on events;
create trigger protect_events_trg before insert or update on events for each row execute function public.protect_events();

create or replace function public.protect_profiles() returns trigger language plpgsql as $$
begin
  if public.is_system() then return new; end if;
  if tg_op = 'INSERT' then new.roles := array_remove(new.roles, 'federation'::app_role); return new; end if;
  if 'federation' = any(new.roles) and not ('federation' = any(old.roles)) then
    new.roles := array_remove(new.roles, 'federation'::app_role);
  end if;
  return new;
end $$;
drop trigger if exists protect_profiles_trg on profiles;
create trigger protect_profiles_trg before insert or update on profiles for each row execute function public.protect_profiles();

-- ---------------------------------------------------------------------------------------------
-- 4. Row Level Security on every table
-- ---------------------------------------------------------------------------------------------
do $$ declare t text; begin
  foreach t in array array['profiles','academies','players','player_moves','courts','challenges','games','game_stats','runs','run_players','coaches','bookings','evaluations','skill_tests','attendance','court_slots','events','registrations','shortlists','friendships','follows','posts','campaigns','coach_groups','group_members','trial_requests','event_entries','post_likes','ad_impressions']
  loop execute format('alter table public.%I enable row level security', t); end loop;
end $$;

-- drop every policy we manage so this file can be re-run
do $$ declare r record; begin
  for r in select schemaname, tablename, policyname from pg_policies where schemaname = 'public' loop
    execute format('drop policy if exists %I on %I.%I', r.policyname, r.schemaname, r.tablename);
  end loop;
end $$;

-- profiles: private to the owner (public names live on players / coaches / academies)
create policy profiles_select on profiles for select using (id = auth.uid());
create policy profiles_update on profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy profiles_insert on profiles for insert with check (id = auth.uid());

-- academies
create policy academies_select on academies for select using (true);
create policy academies_insert on academies for insert with check (owner_id = auth.uid());
create policy academies_update on academies for update using (owner_id = auth.uid());
create policy academies_delete on academies for delete using (owner_id = auth.uid());

-- players (the Passport)
create policy players_select on players for select using (public or guardian_id = auth.uid() or profile_id = auth.uid());
create policy players_insert on players for insert with check ((profile_id = auth.uid() and guardian_id is null) or (guardian_id = auth.uid() and profile_id is null));
create policy players_update on players for update using (owns_player(id));
create policy players_delete on players for delete using (owns_player(id));

create policy moves_select on player_moves for select using (is_public_player(player_id) or owns_player(player_id));
create policy moves_write on player_moves for all using (owns_player(player_id)) with check (owns_player(player_id));

-- courts: anyone can read; any signed-in user can add one; only the adder edits it
create policy courts_select on courts for select using (true);
create policy courts_insert on courts for insert with check (auth.uid() is not null);
create policy courts_update on courts for update using (created_by = auth.uid());
create policy courts_delete on courts for delete using (created_by = auth.uid());

-- challenges: only the two players (or their guardians)
create policy challenges_select on challenges for select using (owns_player(from_player) or owns_player(to_player));
create policy challenges_insert on challenges for insert with check (owns_player(from_player) and from_player <> to_player and status = 'pending');
create policy challenges_update on challenges for update using (owns_player(to_player)) with check (owns_player(to_player) and status in ('accepted','declined'));
create policy challenges_delete on challenges for delete using (owns_player(from_player) and status = 'pending');

-- games: readable if either side is public or yours. Written ONLY by submit_game / confirm_game.
create policy games_select on games for select using (is_public_player(home_player) or is_public_player(away_player) or owns_player(home_player) or owns_player(away_player));
create policy gstats_select on game_stats for select using (is_public_player(player_id) or owns_player(player_id));

-- runs
create policy runs_select on runs for select using (true);
create policy runs_insert on runs for insert with check (owns_player(host_id));
create policy runs_update on runs for update using (owns_player(host_id));
create policy runs_delete on runs for delete using (owns_player(host_id));
create policy run_players_select on run_players for select using (true);
create policy run_players_insert on run_players for insert with check (owns_player(player_id));
create policy run_players_delete on run_players for delete using (owns_player(player_id));

-- coaches
create policy coaches_select on coaches for select using (true);
create policy coaches_insert on coaches for insert with check (profile_id = auth.uid());
create policy coaches_update on coaches for update using (profile_id = auth.uid());

-- bookings (session / court requests; no money moves in the app yet)
create policy bookings_select on bookings for select using (
  buyer_id = auth.uid()
  or (coach_id is not null and owns_coach(coach_id))
  or (court_slot_id is not null and exists (select 1 from court_slots s where s.id = court_slot_id and owns_academy(s.academy_id))));
create policy bookings_insert on bookings for insert with check (buyer_id = auth.uid() and status = 'requested');
create policy bookings_update on bookings for update using (
  buyer_id = auth.uid()
  or (coach_id is not null and owns_coach(coach_id))
  or (court_slot_id is not null and exists (select 1 from court_slots s where s.id = court_slot_id and owns_academy(s.academy_id))));

-- evaluations and tests (on the Passport)
create policy evals_select on evaluations for select using (is_public_player(player_id) or owns_player(player_id) or owns_coach(coach_id));
create policy evals_insert on evaluations for insert with check (can_evaluate(coach_id, player_id));
create policy tests_select on skill_tests for select using (is_public_player(player_id) or owns_player(player_id));
create policy tests_insert on skill_tests for insert with check (
  recorded_by = auth.uid() and (
    (self_reported and owns_player(player_id))
    or (not self_reported and exists (select 1 from coaches c where c.profile_id = auth.uid() and can_evaluate(c.id, player_id)))));
create policy tests_delete on skill_tests for delete using (recorded_by = auth.uid());

-- academy operations
create policy attendance_all on attendance for all using (owns_academy(academy_id)) with check (owns_academy(academy_id));
create policy slots_select on court_slots for select using (true);
create policy slots_write on court_slots for all using (owns_academy(academy_id)) with check (owns_academy(academy_id));

-- events
create policy events_select on events for select using (true);
create policy events_insert on events for insert with check (organizer_id = auth.uid() and exists (select 1 from profiles p where p.id = auth.uid() and p.roles && array['academy','coach','scout','federation']::app_role[]));
create policy events_update on events for update using (organizer_id = auth.uid());
create policy events_delete on events for delete using (organizer_id = auth.uid());
create policy entries_select on event_entries for select using (true);
create policy entries_insert on event_entries for insert with check (owns_player(player_id));
create policy entries_delete on event_entries for delete using (owns_player(player_id));

-- scouts
create policy shortlists_all on shortlists for all using (scout_id = auth.uid()) with check (scout_id = auth.uid());

-- federation registrations: no self-serve access yet (TBR staff only, via the SQL editor)
-- (RLS is on and no policy exists, which blocks everyone else.)

-- social
create policy friends_select on friendships for select using (owns_player(a) or owns_player(b));
create policy friends_insert on friendships for insert with check (owns_player(a) and status = 'pending');
create policy friends_update on friendships for update using (owns_player(b)) with check (owns_player(b));
create policy friends_delete on friendships for delete using (owns_player(a) or owns_player(b));
create policy follows_select on follows for select using (follower_id = auth.uid());
create policy follows_write on follows for all using (follower_id = auth.uid()) with check (follower_id = auth.uid());
create policy posts_select on posts for select using (true);
create policy posts_insert on posts for insert with check (
  author_id = auth.uid() and (
    (author_kind = 'academy' and academy_id is not null and owns_academy(academy_id))
    or (author_kind = 'coach' and coach_id is not null and owns_coach(coach_id))
    or (author_kind = 'player' and player_id is not null and owns_player(player_id))));
create policy posts_update on posts for update using (author_id = auth.uid());
create policy posts_delete on posts for delete using (author_id = auth.uid());
create policy likes_select on post_likes for select using (profile_id = auth.uid());
create policy likes_write on post_likes for all using (profile_id = auth.uid()) with check (profile_id = auth.uid());
create policy campaigns_select on campaigns for select using (owner_id = auth.uid());
create policy campaigns_insert on campaigns for insert with check (owner_id = auth.uid() and exists (select 1 from posts p where p.id = post_id and p.author_id = auth.uid()));
create policy campaigns_update on campaigns for update using (owner_id = auth.uid());
create policy impressions_select on ad_impressions for select using (exists (select 1 from campaigns c where c.id = campaign_id and c.owner_id = auth.uid()));
create policy groups_select on coach_groups for select using (true);
create policy groups_insert on coach_groups for insert with check (owns_coach(coach_id));
create policy groups_update on coach_groups for update using (owns_coach(coach_id));
create policy groups_delete on coach_groups for delete using (owns_coach(coach_id));
create policy gmembers_select on group_members for select using (true);
create policy gmembers_insert on group_members for insert with check (owns_player(player_id));
create policy gmembers_delete on group_members for delete using (owns_player(player_id));
create policy trials_select on trial_requests for select using (owns_player(player_id) or owns_academy(academy_id));
create policy trials_insert on trial_requests for insert with check (owns_player(player_id) and status = 'pending');
create policy trials_update on trial_requests for update using (owns_academy(academy_id));

-- storage: public read of clips, each user writes only inside their own folder
insert into storage.buckets (id, name, public) values ('clips', 'clips', true) on conflict (id) do nothing;
update storage.buckets set file_size_limit = 52428800, allowed_mime_types = array['video/mp4','video/quicktime','video/webm'] where id = 'clips';
drop policy if exists "clips are public" on storage.objects;
drop policy if exists "upload to your own folder" on storage.objects;
drop policy if exists "delete your own clips" on storage.objects;
create policy "clips are public" on storage.objects for select using (bucket_id = 'clips');
create policy "upload to your own folder" on storage.objects for insert with check (bucket_id = 'clips' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "delete your own clips" on storage.objects for delete using (bucket_id = 'clips' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------------------------------------------------------------------------------------------
-- 5. Privacy: a player's exact birth date is never readable through the API (only the birth year)
-- ---------------------------------------------------------------------------------------------
revoke select on public.players from anon, authenticated;
grant select (id, profile_id, guardian_id, full_name, handle, birth_year, position, height_cm, emirate, nationality,
              academy_id, academy_confirmed, school, rating_1v1, rating_5v5, games, wins, verifications, public, created_at)
  on public.players to anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- 6. Server functions
-- ---------------------------------------------------------------------------------------------
create or replace function public.elo_delta(a int, b int, won boolean, g int, margin int) returns int language sql immutable as $$
  select round(
    (case when g < 10 then 40 when g < 40 then 28 else 18 end)::numeric
    * (case when won then least(1.25, 1 + log(1 + greatest(0, margin))::numeric * 0.2) else 1 end)
    * ((case when won then 1 else 0 end) - 1 / (1 + power(10::numeric, (b - a) / 400.0)))
  )::int
$$;

-- One player submits a result; the other must confirm before any rating moves.
create or replace function public.submit_game(p_challenge uuid, p_court uuid, p_mode text, p_home uuid, p_away uuid, p_home_score int, p_away_score int)
returns uuid language plpgsql security definer set search_path = public as $$
declare gid uuid; mh boolean; ma boolean; ch challenges%rowtype;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  mh := owns_player(p_home); ma := owns_player(p_away);
  if not (mh or ma) then raise exception 'You can only submit your own games'; end if;
  if mh and ma then raise exception 'A game needs two different players'; end if;
  if p_home = p_away then raise exception 'A game needs two different players'; end if;
  if p_mode not in ('1v1','5v5') then raise exception 'Unknown mode'; end if;
  if p_home_score is null or p_away_score is null or p_home_score < 0 or p_away_score < 0 or p_home_score = p_away_score then
    raise exception 'Scores must be different and not negative';
  end if;
  if p_challenge is not null then
    select * into ch from challenges where id = p_challenge;
    if not found or ch.status <> 'accepted' then raise exception 'That challenge is not ready to play'; end if;
    if not ((ch.from_player = p_home and ch.to_player = p_away) or (ch.from_player = p_away and ch.to_player = p_home)) then raise exception 'Players do not match the challenge'; end if;
    if exists (select 1 from games where challenge_id = p_challenge and status <> 'disputed') then raise exception 'A result was already submitted'; end if;
  end if;
  insert into games (mode, court_id, challenge_id, home_player, away_player, home_score, away_score, verified_by, home_confirmed, away_confirmed, status, submitted_by)
    values (p_mode, p_court, p_challenge, p_home, p_away, p_home_score, p_away_score, 'Both players', mh, ma, 'pending', auth.uid())
    returning id into gid;
  return gid;
end $$;

create or replace function public.confirm_game(p_game uuid, p_accept boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g games%rowtype; hp players%rowtype; ap players%rowtype; rh int; ra int; hwon boolean; margin int; dh int; da int; c courts%rowtype; wid uuid; lid uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  select * into g from games where id = p_game for update;
  if not found then raise exception 'Game not found'; end if;
  if g.status <> 'pending' then raise exception 'This result was already decided'; end if;
  if not ((not g.home_confirmed and owns_player(g.home_player)) or (not g.away_confirmed and owns_player(g.away_player))) then
    raise exception 'Only the other player can confirm this result';
  end if;
  if not p_accept then
    update games set status = 'disputed' where id = g.id;
    if g.challenge_id is not null then update challenges set status = 'disputed' where id = g.challenge_id; end if;
    return jsonb_build_object('status', 'disputed');
  end if;

  perform set_config('tbr.system', '1', true);
  select * into hp from players where id = g.home_player for update;
  select * into ap from players where id = g.away_player for update;
  rh := case when g.mode = '1v1' then hp.rating_1v1 else hp.rating_5v5 end;
  ra := case when g.mode = '1v1' then ap.rating_1v1 else ap.rating_5v5 end;
  hwon := g.home_score > g.away_score;
  margin := abs(g.home_score - g.away_score);
  dh := elo_delta(rh, ra, hwon, hp.games, margin);
  da := elo_delta(ra, rh, not hwon, ap.games, margin);
  update players set
    rating_1v1 = rating_1v1 + case when g.mode = '1v1' then dh else 0 end,
    rating_5v5 = rating_5v5 + case when g.mode = '5v5' then dh else 0 end,
    games = games + 1, wins = wins + case when hwon then 1 else 0 end where id = hp.id;
  update players set
    rating_1v1 = rating_1v1 + case when g.mode = '1v1' then da else 0 end,
    rating_5v5 = rating_5v5 + case when g.mode = '5v5' then da else 0 end,
    games = games + 1, wins = wins + case when hwon then 0 else 1 end where id = ap.id;
  update games set status = 'confirmed', home_confirmed = true, away_confirmed = true, home_delta = dh, away_delta = da where id = g.id;
  if g.challenge_id is not null then update challenges set status = 'played' where id = g.challenge_id; end if;

  -- King of the court: 1v1 at a court. Beat the king to take the crown; the first winner there is crowned.
  if g.mode = '1v1' and g.court_id is not null then
    wid := case when hwon then hp.id else ap.id end; lid := case when hwon then ap.id else hp.id end;
    select * into c from courts where id = g.court_id for update;
    if found then
      if c.king_player_id is null or c.king_player_id = lid then
        update courts set king_player_id = wid, king_defenses = 0 where id = c.id;
      elsif c.king_player_id = wid then
        update courts set king_defenses = coalesce(king_defenses, 0) + 1 where id = c.id;
      end if;
    end if;
  end if;
  return jsonb_build_object('status', 'confirmed', 'home_delta', dh, 'away_delta', da);
end $$;

-- Academy owner answers "I train here" claims.
create or replace function public.decide_member(p_player uuid, p_accept boolean) returns void
language plpgsql security definer set search_path = public as $$
declare p players%rowtype;
begin
  select * into p from players where id = p_player;
  if not found or p.academy_id is null or not owns_academy(p.academy_id) then raise exception 'Not your academy'; end if;
  perform set_config('tbr.system', '1', true);
  if p_accept then
    update players set academy_confirmed = true,
      verifications = case when 'academy'::verification = any(verifications) then verifications else array_append(verifications, 'academy'::verification) end
      where id = p.id;
  else
    update players set academy_id = null, academy_confirmed = false, verifications = array_remove(verifications, 'academy'::verification) where id = p.id;
  end if;
end $$;

-- Ads: only players who match an audience see a promoted post. Advertisers never see who.
create or replace function public.scene_ads() returns table (campaign_id uuid, post_id uuid)
language sql stable security definer set search_path = public as $$
  select c.id, c.post_id
  from campaigns c join players p on p.profile_id = auth.uid()
  where c.status = 'live' and now() < c.created_at + make_interval(days => c.days)
    and (c.emirate = 'All' or c.emirate = p.emirate::text)
    and (extract(year from now())::int - p.birth_year) <= c.max_age
    and p.rating_1v1 >= c.min_rating
    and c.owner_id <> auth.uid()
  order by random() limit 4
$$;
create or replace function public.log_impression(p_campaign uuid) returns void
language sql security definer set search_path = public as $$
  insert into ad_impressions (campaign_id, viewer_id) select p_campaign, auth.uid() where auth.uid() is not null on conflict do nothing
$$;
create or replace function public.audience_size(p_emirate text, p_max_age int, p_min_rating int) returns int
language sql stable security definer set search_path = public as $$
  select count(*)::int from players p
  where p.public and (p_emirate = 'All' or p.emirate::text = p_emirate)
    and (extract(year from now())::int - p.birth_year) <= p_max_age and p.rating_1v1 >= p_min_rating
$$;

-- Counts without exposing who (views run with the owner's rights)
create or replace view public.follow_counts as select target_kind, target_id, count(*)::int as n from follows group by 1, 2;
create or replace view public.like_counts as select post_id, count(*)::int as n from post_likes group by 1;
grant select on public.follow_counts, public.like_counts to anon, authenticated;

grant execute on function public.owns_player(uuid), public.owns_academy(uuid), public.owns_coach(uuid), public.is_public_player(uuid), public.can_evaluate(uuid, uuid),
  public.submit_game(uuid, uuid, text, uuid, uuid, int, int), public.confirm_game(uuid, boolean), public.decide_member(uuid, boolean),
  public.scene_ads(), public.log_impression(uuid), public.audience_size(text, int, int), public.elo_delta(int, int, boolean, int, int) to authenticated;
grant execute on function public.audience_size(text, int, int) to anon;

-- New tables get the same API access Supabase gives every public table (RLS above is what protects them)
grant select, insert, update, delete on public.friendships, public.event_entries, public.post_likes, public.ad_impressions to authenticated;
grant select on public.event_entries to anon;

-- Promotions are free during launch, so a budget of 0 is allowed
alter table public.campaigns drop constraint if exists campaigns_budget_per_day_aed_check;
alter table public.campaigns add constraint campaigns_budget_per_day_aed_check check (budget_per_day_aed >= 0);

-- ===== video links =====
-- Video links: posts can point at a YouTube / Vimeo / Instagram / TikTok video instead of storing a file.
-- Those sites host and stream it for free, so it costs nothing here. Safe to run more than once.
alter table public.posts add column if not exists video_url text;
alter table public.posts drop constraint if exists posts_video_url_check;
alter table public.posts add constraint posts_video_url_check check (
  video_url is null or (char_length(video_url) <= 300 and video_url ~* '^https://([a-z0-9-]+\.)?(youtube\.com|youtu\.be|vimeo\.com|instagram\.com|tiktok\.com)/')
);
-- Direct uploads are now short clips only (25 MB), which keeps free storage going much further
update storage.buckets set file_size_limit = 26214400 where id = 'clips';

-- ===== player follows =====
-- Players can follow each other (and anyone can follow a player's Passport). Safe to run more than once.
alter table public.follows drop constraint if exists follows_target_kind_check;
alter table public.follows add constraint follows_target_kind_check check (target_kind in ('academy','coach','player'));

-- ===== profile photos =====
-- Profile photos for players, coaches and academies (logo).
-- Photos are resized on the phone to 512px JPEG before upload, so they stay small.
alter table public.players   add column if not exists photo_url text;
alter table public.coaches   add column if not exists photo_url text;
alter table public.academies add column if not exists photo_url text;
grant select (photo_url) on public.players to anon, authenticated;
do $$ begin
  alter table public.players   drop constraint if exists players_photo_url_check;
  alter table public.players   add constraint players_photo_url_check   check (photo_url is null or (char_length(photo_url) <= 400 and photo_url like 'https://%' or photo_url like 'http://127.0.0.1%' or photo_url like 'http://localhost%'));
  alter table public.coaches   drop constraint if exists coaches_photo_url_check;
  alter table public.coaches   add constraint coaches_photo_url_check   check (photo_url is null or (char_length(photo_url) <= 400 and photo_url like 'https://%' or photo_url like 'http://127.0.0.1%' or photo_url like 'http://localhost%'));
  alter table public.academies drop constraint if exists academies_photo_url_check;
  alter table public.academies add constraint academies_photo_url_check check (photo_url is null or (char_length(photo_url) <= 400 and photo_url like 'https://%' or photo_url like 'http://127.0.0.1%' or photo_url like 'http://localhost%'));
end $$;

insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true) on conflict (id) do nothing;
update storage.buckets set file_size_limit = 2097152, allowed_mime_types = array['image/jpeg','image/png','image/webp'] where id = 'avatars';
drop policy if exists "avatars are public" on storage.objects;
drop policy if exists "upload your own avatar" on storage.objects;
drop policy if exists "delete your own avatar" on storage.objects;
create policy "avatars are public" on storage.objects for select using (bucket_id = 'avatars');
create policy "upload your own avatar" on storage.objects for insert with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "delete your own avatar" on storage.objects for delete using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- ===== announcements =====
-- Official announcements from Trial by Rim (the app owner) + "new in the community" alerts.
-- Safe to run more than once.

-- 1. App owners (admins). Add yourself with the one-line SQL in SETUP.md after running this file.
create table if not exists public.app_admins (
  user_id uuid primary key references auth.users on delete cascade,
  added_at timestamptz default now()
);
alter table public.app_admins enable row level security;
drop policy if exists app_admins_self on public.app_admins;
create policy app_admins_self on public.app_admins for select using (user_id = auth.uid());
grant select on public.app_admins to authenticated;

create or replace function public.is_app_admin() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.app_admins where user_id = auth.uid());
$$;
grant execute on function public.is_app_admin() to anon, authenticated;

-- 2. Announcements
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'news' check (kind in ('news','event','collab','update','alert','offer')),
  title text not null check (char_length(title) between 3 and 80),
  body text not null default '' check (char_length(body) <= 1000),
  link_url text check (link_url is null or (char_length(link_url) <= 300 and (link_url like 'https://%' or link_url like '/%'))),
  link_label text check (link_label is null or char_length(link_label) <= 30),
  audience text not null default 'all' check (audience in ('all','player','parent','coach','academy','scout')),
  emirate emirate,
  pinned boolean not null default false,
  expires_at timestamptz,
  created_by uuid default auth.uid() references auth.users on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists announcements_created_idx on public.announcements (created_at desc);
alter table public.announcements enable row level security;
drop policy if exists announcements_read on public.announcements;
drop policy if exists announcements_insert on public.announcements;
drop policy if exists announcements_update on public.announcements;
drop policy if exists announcements_delete on public.announcements;
create policy announcements_read   on public.announcements for select using (true);
create policy announcements_insert on public.announcements for insert with check (public.is_app_admin());
create policy announcements_update on public.announcements for update using (public.is_app_admin()) with check (public.is_app_admin());
create policy announcements_delete on public.announcements for delete using (public.is_app_admin());
grant select on public.announcements to anon, authenticated;
grant insert, update, delete on public.announcements to authenticated;

-- 3. When things were created, for "new in the community" alerts
alter table public.runs   add column if not exists created_at timestamptz default now();
alter table public.events add column if not exists created_at timestamptz default now();

-- 4. Numbers for the owner page (only admins get an answer)
create or replace function public.app_stats() returns json language sql stable security definer set search_path = public as $$
  select case when public.is_app_admin() then json_build_object(
    'users', (select count(*) from profiles),
    'new_users_7d', (select count(*) from profiles where created_at > now() - interval '7 days'),
    'players', (select count(*) from players),
    'coaches', (select count(*) from coaches),
    'academies', (select count(*) from academies),
    'courts', (select count(*) from courts),
    'runs', (select count(*) from runs),
    'posts', (select count(*) from posts),
    'games', (select count(*) from games where status = 'confirmed')
  ) else null end;
$$;
grant execute on function public.app_stats() to authenticated;

-- ===== owner dashboard =====
-- Owner dashboard: who uses the app, how much, and what they do.
-- Safe to run more than once. Only app owners (public.app_admins) can read any of it.

-- 1. Make sure every table has a "created at" time, so growth can be counted
alter table public.courts         add column if not exists created_at timestamptz default now();
alter table public.coaches        add column if not exists created_at timestamptz default now();
alter table public.bookings       add column if not exists created_at timestamptz default now();
alter table public.evaluations    add column if not exists created_at timestamptz default now();
alter table public.friendships    add column if not exists created_at timestamptz default now();
alter table public.follows        add column if not exists created_at timestamptz default now();
alter table public.coach_groups   add column if not exists created_at timestamptz default now();
alter table public.group_members  add column if not exists created_at timestamptz default now();
alter table public.trial_requests add column if not exists created_at timestamptz default now();
alter table public.challenges     add column if not exists created_at timestamptz default now();
alter table public.runs           add column if not exists created_at timestamptz default now();
alter table public.events         add column if not exists created_at timestamptz default now();

-- 2. Daily activity: one row per person per day they opened the app (no tracking of what they read)
create table if not exists public.activity_days (
  user_id uuid not null references auth.users on delete cascade,
  day date not null default (now() at time zone 'Asia/Dubai')::date,
  opens int not null default 1,
  last_at timestamptz not null default now(),
  primary key (user_id, day)
);
alter table public.activity_days enable row level security;
drop policy if exists activity_days_admin on public.activity_days;
create policy activity_days_admin on public.activity_days for select using (public.is_app_admin());
grant select on public.activity_days to authenticated;

create or replace function public.touch_seen() returns void language sql security definer set search_path = public as $$
  insert into public.activity_days (user_id) values (auth.uid())
  on conflict (user_id, day) do update set opens = activity_days.opens + 1, last_at = now()
  where auth.uid() is not null;
$$;
grant execute on function public.touch_seen() to authenticated;

-- 3. Which parts of the app get used (page counts per day, not per person)
create table if not exists public.page_views (
  day date not null default (now() at time zone 'Asia/Dubai')::date,
  path text not null check (char_length(path) <= 40),
  views int not null default 1,
  primary key (day, path)
);
alter table public.page_views enable row level security;
drop policy if exists page_views_admin on public.page_views;
create policy page_views_admin on public.page_views for select using (public.is_app_admin());
grant select on public.page_views to authenticated;

create or replace function public.track_page(p text) returns void language sql security definer set search_path = public as $$
  insert into public.page_views (path) select left(p, 40) where auth.uid() is not null and p ~ '^/[a-z0-9/-]*$'
  on conflict (day, path) do update set views = page_views.views + 1;
$$;
grant execute on function public.track_page(text) to authenticated;

-- 4. Everything the owner dashboard shows, in one call. Returns nothing unless you are an owner.
create or replace function public.admin_overview() returns json language plpgsql stable security definer set search_path = public as $$
declare
  today date := (now() at time zone 'Asia/Dubai')::date;
  r json;
begin
  if not public.is_app_admin() then return null; end if;
  select json_build_object(
    'generated_at', now(),
    'totals', json_build_object(
      'users', (select count(*) from profiles),
      'onboarded', (select count(*) from profiles where onboarded),
      'players', (select count(*) from players where guardian_id is null),
      'children', (select count(*) from players where guardian_id is not null),
      'coaches', (select count(*) from coaches),
      'academies', (select count(*) from academies),
      'courts', (select count(*) from courts),
      'runs', (select count(*) from runs),
      'run_joins', (select count(*) from run_players),
      'challenges', (select count(*) from challenges),
      'games', (select count(*) from games where status = 'confirmed'),
      'games_pending', (select count(*) from games where status = 'pending'),
      'posts', (select count(*) from posts),
      'videos', (select count(*) from posts where video_path is not null or video_url is not null),
      'events', (select count(*) from events),
      'event_entries', (select count(*) from registrations),
      'groups', (select count(*) from coach_groups),
      'group_joins', (select count(*) from group_members),
      'trials', (select count(*) from trial_requests),
      'bookings', (select count(*) from bookings),
      'evaluations', (select count(*) from evaluations),
      'friendships', (select count(*) from friendships where status = 'accepted'),
      'follows', (select count(*) from follows),
      'photos', (select count(*) from players where photo_url is not null) + (select count(*) from coaches where photo_url is not null) + (select count(*) from academies where photo_url is not null),
      'announcements', (select count(*) from announcements)
    ),
    'new_users', json_build_object(
      'today', (select count(*) from profiles where (created_at at time zone 'Asia/Dubai')::date = today),
      'd7', (select count(*) from profiles where created_at > now() - interval '7 days'),
      'd30', (select count(*) from profiles where created_at > now() - interval '30 days')
    ),
    'active', json_build_object(
      'today', (select count(*) from activity_days where day = today),
      'd7', (select count(distinct user_id) from activity_days where day > today - 7),
      'd30', (select count(distinct user_id) from activity_days where day > today - 30),
      'opens_today', (select coalesce(sum(opens), 0) from activity_days where day = today)
    ),
    'by_day', (select json_agg(json_build_object('day', d::date, 'signups',
        (select count(*) from profiles where (created_at at time zone 'Asia/Dubai')::date = d::date),
        'active', (select count(*) from activity_days a where a.day = d::date)) order by d)
      from generate_series(today - 29, today, interval '1 day') d),
    'roles', (select coalesce(json_object_agg(role, n), '{}'::json) from (select rr::text as role, count(*) n from profiles, unnest(roles) rr where onboarded group by 1) x),
    'emirates', (select coalesce(json_object_agg(em, n), '{}'::json) from (select coalesce(emirate::text, 'Not set') em, count(*) n from players group by 1) x),
    'pages', (select coalesce(json_agg(json_build_object('path', path, 'views', v) order by v desc), '[]'::json) from (select path, sum(views) v from page_views where day > today - 30 group by path order by v desc limit 12) x),
    'recent_users', (select coalesce(json_agg(u), '[]'::json) from (
        select p.display_name as name, u.email, p.roles, p.onboarded, p.created_at,
          (select max(last_at) from activity_days a where a.user_id = p.id) as last_seen,
          (select coalesce(sum(opens), 0) from activity_days a where a.user_id = p.id) as opens
        from profiles p left join auth.users u on u.id = p.id order by p.created_at desc limit 25) u),
    'top_players', (select coalesce(json_agg(t), '[]'::json) from (
        select id, full_name as name, rating_1v1 as rating, emirate, position,
          (select count(*) from games g where g.status = 'confirmed' and (g.home_player = pl.id or g.away_player = pl.id)) as games
        from players pl order by rating_1v1 desc limit 10) t),
    'feed', (select coalesce(json_agg(f2 order by f2.at desc), '[]'::json) from (select * from (
        (select 'signup' as kind, display_name as text, created_at as at from profiles order by created_at desc limit 10)
        union all (select 'run', coalesce(format, '') || ' run · ' || coalesce((select name from courts c where c.id = runs.court_id), 'court'), created_at from runs order by created_at desc limit 8)
        union all (select 'game', (select full_name from players where id = home_player) || ' ' || home_score || '–' || away_score || ' ' || (select full_name from players where id = away_player), played_at from games where status = 'confirmed' order by played_at desc limit 8)
        union all (select 'post', title, created_at from posts order by created_at desc limit 8)
        union all (select 'event', name, created_at from events order by created_at desc limit 5)
        union all (select 'group', title, created_at from coach_groups order by created_at desc limit 5)
        union all (select 'trial', 'Trial request', created_at from trial_requests order by created_at desc limit 5)
        union all (select 'academy', name, created_at from academies order by created_at desc limit 5)
      ) f where f.at is not null order by f.at desc limit 30) f2)
  ) into r;
  return r;
end $$;
grant execute on function public.admin_overview() to authenticated;

-- 5. Every account, searchable (owner only)
create or replace function public.admin_users(q text default '', lim int default 300) returns json language plpgsql stable security definer set search_path = public as $$
declare r json;
begin
  if not public.is_app_admin() then return null; end if;
  select coalesce(json_agg(x order by x.created_at desc), '[]'::json) into r from (
    select p.id, p.display_name as name, u.email, p.roles, p.onboarded, p.organization, p.created_at,
      u.last_sign_in_at,
      (select max(last_at) from activity_days a where a.user_id = p.id) as last_seen,
      (select coalesce(sum(opens), 0) from activity_days a where a.user_id = p.id) as opens,
      (select count(distinct day) from activity_days a where a.user_id = p.id) as days_active,
      coalesce(
        (select photo_url from players pl where pl.profile_id = p.id and photo_url is not null limit 1),
        (select photo_url from coaches c where c.profile_id = p.id and photo_url is not null limit 1),
        (select photo_url from academies ac where ac.owner_id = p.id and photo_url is not null limit 1)) as photo,
      (select emirate::text from players pl where pl.profile_id = p.id limit 1) as emirate,
      (select count(*) from posts po where po.author_id = p.id) as posts,
      exists (select 1 from app_admins ad where ad.user_id = p.id) as is_owner
    from profiles p left join auth.users u on u.id = p.id
    where q = '' or p.display_name ilike '%' || q || '%' or u.email ilike '%' || q || '%'
      or exists (select 1 from players pl where (pl.profile_id = p.id or pl.guardian_id = p.id) and pl.full_name ilike '%' || q || '%')
    order by p.created_at desc limit greatest(1, least(lim, 1000))
  ) x;
  return r;
end $$;
grant execute on function public.admin_users(text, int) to authenticated;

-- 6. Everything about one account (owner only): profile, players / children, coach and academy pages, uploads, activity
create or replace function public.admin_user(uid uuid) returns json language plpgsql stable security definer set search_path = public as $$
declare r json;
begin
  if not public.is_app_admin() then return null; end if;
  select json_build_object(
    'id', p.id, 'name', p.display_name, 'email', u.email, 'roles', p.roles, 'onboarded', p.onboarded, 'organization', p.organization,
    'created_at', p.created_at, 'last_sign_in_at', u.last_sign_in_at, 'email_confirmed_at', u.email_confirmed_at,
    'is_owner', exists (select 1 from app_admins ad where ad.user_id = p.id),
    'opens', (select coalesce(sum(opens), 0) from activity_days a where a.user_id = p.id),
    'days_active', (select count(*) from activity_days a where a.user_id = p.id),
    'last_seen', (select max(last_at) from activity_days a where a.user_id = p.id),
    'players', (select coalesce(json_agg(json_build_object(
        'id', pl.id, 'name', pl.full_name, 'handle', pl.handle, 'birth_date', pl.birth_date,
        'age', extract(year from age(pl.birth_date))::int, 'position', pl.position, 'height_cm', pl.height_cm,
        'emirate', pl.emirate, 'nationality', pl.nationality, 'school', pl.school, 'photo', pl.photo_url,
        'rating', pl.rating_1v1, 'games', (select count(*) from games g where g.status = 'confirmed' and (g.home_player = pl.id or g.away_player = pl.id)),
        'academy', (select name from academies a where a.id = pl.academy_id), 'academy_confirmed', pl.academy_confirmed,
        'public', pl.public, 'is_child', pl.guardian_id = p.id and pl.profile_id is null, 'created_at', pl.created_at) order by pl.created_at), '[]'::json)
      from players pl where pl.profile_id = p.id or pl.guardian_id = p.id),
    'coach', (select json_build_object('id', c.id, 'name', c.name, 'headline', c.headline, 'emirate', c.emirate, 'rate_aed', c.rate_aed, 'years', c.years,
        'specialties', c.specialties, 'verified', c.verified, 'photo', c.photo_url, 'bio', c.bio,
        'bookings', (select count(*) from bookings b where b.coach_id = c.id), 'groups', (select count(*) from coach_groups g where g.coach_id = c.id))
      from coaches c where c.profile_id = p.id limit 1),
    'academies', (select coalesce(json_agg(json_build_object('id', a.id, 'name', a.name, 'emirate', a.emirate, 'area', a.area, 'licensed', a.licensed, 'photo', a.photo_url,
        'players', (select count(*) from players pl where pl.academy_id = a.id), 'trials', (select count(*) from trial_requests t where t.academy_id = a.id))), '[]'::json)
      from academies a where a.owner_id = p.id),
    'posts', (select coalesce(json_agg(json_build_object('id', po.id, 'kind', po.kind, 'title', po.title, 'caption', po.caption,
        'video_path', po.video_path, 'video_url', po.video_url, 'created_at', po.created_at) order by po.created_at desc), '[]'::json)
      from (select * from posts where author_id = p.id order by created_at desc limit 50) po),
    'courts_added', (select count(*) from courts c where c.created_by = p.id),
    'events_created', (select count(*) from events e where e.organizer_id = p.id)
  ) into r
  from profiles p left join auth.users u on u.id = p.id where p.id = uid;
  return r;
end $$;
grant execute on function public.admin_user(uuid) to authenticated;

-- ===== store safety: reports, blocks, support, delete account =====
-- Store requirements: reporting, blocking, a support inbox, and in-app account deletion.
-- Safe to run more than once.

-- 1. Reports (anyone signed in can report; only the owner can read and act)
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid default auth.uid() references public.profiles on delete set null,
  target_kind text not null check (target_kind in ('post','player','coach','academy','run','event','group','court','user')),
  target_id uuid not null,
  target_label text check (char_length(target_label) <= 120),
  reason text not null check (reason in ('spam','abuse','sexual','violence','hate','minor_safety','fake','other')),
  details text check (char_length(details) <= 500),
  status text not null default 'open' check (status in ('open','closed')),
  created_at timestamptz not null default now()
);
alter table public.reports enable row level security;
drop policy if exists reports_insert on public.reports;
create policy reports_insert on public.reports for insert to authenticated with check (reporter_id = auth.uid());
drop policy if exists reports_admin_read on public.reports;
create policy reports_admin_read on public.reports for select using (public.is_app_admin());
drop policy if exists reports_admin_update on public.reports;
create policy reports_admin_update on public.reports for update using (public.is_app_admin());
drop policy if exists reports_admin_delete on public.reports;
create policy reports_admin_delete on public.reports for delete using (public.is_app_admin());
create index if not exists reports_open_idx on public.reports (status, created_at desc);

-- 2. Blocks (each person manages their own list)
create table if not exists public.blocks (
  blocker_id uuid not null default auth.uid() references public.profiles on delete cascade,
  blocked_id uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
alter table public.blocks enable row level security;
drop policy if exists blocks_own on public.blocks;
create policy blocks_own on public.blocks for all using (blocker_id = auth.uid()) with check (blocker_id = auth.uid());

-- 3. Support inbox (the public support and account-deletion pages post here, no sign-in needed)
create table if not exists public.support_requests (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'help' check (kind in ('help','delete_account','privacy','other')),
  name text check (char_length(name) <= 80),
  email text not null check (char_length(email) between 5 and 120 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  message text not null check (char_length(message) between 3 and 2000),
  status text not null default 'open' check (status in ('open','closed')),
  created_at timestamptz not null default now()
);
alter table public.support_requests enable row level security;
drop policy if exists support_insert on public.support_requests;
create policy support_insert on public.support_requests for insert to anon, authenticated with check (status = 'open');
drop policy if exists support_admin_read on public.support_requests;
create policy support_admin_read on public.support_requests for select using (public.is_app_admin());
drop policy if exists support_admin_update on public.support_requests;
create policy support_admin_update on public.support_requests for update using (public.is_app_admin());
grant insert on public.support_requests to anon;

-- 4. The owner can remove any post (moderation)
drop policy if exists posts_admin_delete on public.posts;
create policy posts_admin_delete on public.posts for delete using (public.is_app_admin());

-- 5. Delete my account and everything that belongs to it
create or replace function public._purge(tbl regclass, ids uuid[], depth int default 0)
returns void language plpgsql security definer set search_path = public as $$
declare fk record; child_ids uuid[]; has_id boolean;
begin
  if ids is null or cardinality(ids) = 0 or depth > 6 then return; end if;
  for fk in
    select c.conrelid::regclass as child, a.attname as col, a.attnotnull as notnull, c.confdeltype as del
    from pg_constraint c
    join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
    where c.contype = 'f' and c.confrelid = tbl and cardinality(c.conkey) = 1
  loop
    if fk.del in ('c','n') then continue; end if; -- the database already cascades or clears these
    if not fk.notnull and fk.col in ('created_by','submitted_by','recorded_by','decided_by','king_player_id','reporter_id','club_id','court_slot_id') then
      execute format('update %s set %I = null where %I = any($1)', fk.child, fk.col, fk.col) using ids;
    else
      select exists (select 1 from pg_attribute where attrelid = fk.child and attname = 'id' and not attisdropped) into has_id;
      if has_id then
        execute format('select coalesce(array_agg(id), ''{}'') from %s where %I = any($1)', fk.child, fk.col) into child_ids using ids;
        perform public._purge(fk.child, child_ids, depth + 1);
      else
        execute format('delete from %s where %I = any($1)', fk.child, fk.col) using ids;
      end if;
    end if;
  end loop;
  execute format('delete from %s where id = any($1)', tbl) using ids;
end $$;
revoke all on function public._purge(regclass, uuid[], int) from public, anon, authenticated;

create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first'; end if;
  perform set_config('tbr.system', '1', true); -- lets the guard triggers clear links to this account
  perform public._purge('public.players'::regclass, (select coalesce(array_agg(id), '{}') from players where profile_id = me or guardian_id = me));
  perform public._purge('public.coaches'::regclass, (select coalesce(array_agg(id), '{}') from coaches where profile_id = me));
  perform public._purge('public.academies'::regclass, (select coalesce(array_agg(id), '{}') from academies where owner_id = me));
  perform public._purge('public.profiles'::regclass, array[me]);
  delete from auth.users where id = me;
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- 6. Owner inbox counts
create or replace function public.admin_inbox()
returns json language sql stable security definer set search_path = public as $$
  select case when not public.is_app_admin() then null else json_build_object(
    'reports', coalesce((select json_agg(r order by r.created_at desc) from (
      select rp.id, rp.target_kind, rp.target_id, rp.target_label, rp.reason, rp.details, rp.status, rp.created_at,
             p.display_name as reporter
      from reports rp left join profiles p on p.id = rp.reporter_id
      order by rp.status = 'open' desc, rp.created_at desc limit 100) r), '[]'),
    'support', coalesce((select json_agg(s order by s.created_at desc) from (
      select id, kind, name, email, message, status, created_at from support_requests
      order by status = 'open' desc, created_at desc limit 100) s), '[]')
  ) end
$$;
grant execute on function public.admin_inbox() to authenticated;

-- ===== follow requests =====
-- Instagram-style follows for players: a follow is a request until the player (or their parent) accepts it.
-- Academies and coaches are followed straight away. Safe to run more than once.

alter table public.follows add column if not exists status text not null default 'accepted';
alter table public.follows add column if not exists accepted_at timestamptz;
alter table public.follows drop constraint if exists follows_status_check;
alter table public.follows add constraint follows_status_check check (status in ('pending','accepted'));
update public.follows set accepted_at = coalesce(accepted_at, created_at, now()) where status = 'accepted';

-- New follows: players start as a request; nobody can follow their own player.
create or replace function public._follow_before_insert() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.target_kind = 'player' then
    if exists (select 1 from players p where p.id = new.target_id and (p.profile_id = new.follower_id or p.guardian_id = new.follower_id)) then
      raise exception 'You cannot follow your own Passport';
    end if;
    new.status := 'pending'; new.accepted_at := null;
  else
    new.status := 'accepted'; new.accepted_at := now();
  end if;
  new.created_at := now();
  return new;
end $$;
drop trigger if exists follows_before_insert on public.follows;
create trigger follows_before_insert before insert on public.follows for each row execute function public._follow_before_insert();

-- Only the player's owner may accept, and accepting is the only change allowed.
create or replace function public._follow_before_update() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.follower_id <> old.follower_id or new.target_kind <> old.target_kind or new.target_id <> old.target_id then
    raise exception 'Follows cannot be moved';
  end if;
  if new.status = 'accepted' and old.status = 'pending' then new.accepted_at := now(); end if;
  if new.status = 'pending' and old.status = 'accepted' then raise exception 'Remove the follower instead'; end if;
  return new;
end $$;
drop trigger if exists follows_before_update on public.follows;
create trigger follows_before_update before update on public.follows for each row execute function public._follow_before_update();

-- Who can see and change follow rows
drop policy if exists "manage your follows" on public.follows;
drop policy if exists follows_select on public.follows;
drop policy if exists follows_write on public.follows;
drop policy if exists follows_insert on public.follows;
drop policy if exists follows_delete on public.follows;
drop policy if exists follows_accept on public.follows;
create policy follows_select on public.follows for select
  using (follower_id = auth.uid() or (target_kind = 'player' and public.owns_player(target_id)));
create policy follows_insert on public.follows for insert with check (follower_id = auth.uid());
create policy follows_delete on public.follows for delete
  using (follower_id = auth.uid() or (target_kind = 'player' and public.owns_player(target_id)));
create policy follows_accept on public.follows for update
  using (target_kind = 'player' and public.owns_player(target_id))
  with check (target_kind = 'player' and public.owns_player(target_id) and status = 'accepted');

-- Counts only count accepted follows
create or replace view public.follow_counts as
  select target_kind, target_id, count(*)::int as n from public.follows where status = 'accepted' group by 1, 2;

-- A follower's public face: their own Passport if they have one, else their account name
create or replace function public._follower_face(uid uuid)
returns table (player_id uuid, name text, photo_url text, handle text) language sql stable security definer set search_path = public as $$
  select pl.id, coalesce(pl.full_name, pr.display_name, 'TBR member'), pl.photo_url, pl.handle
  from profiles pr left join lateral (select * from players p where p.profile_id = pr.id order by p.created_at limit 1) pl on true
  where pr.id = uid
$$;
revoke all on function public._follower_face(uuid) from public, anon, authenticated;

-- Where I stand with a player: my follow (none / pending / accepted), and whether their owner follows me back
create or replace function public.follow_state(pid uuid) returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'mine', coalesce((select status from follows where follower_id = auth.uid() and target_kind = 'player' and target_id = pid), 'none'),
    'theyFollowMe', exists (
      select 1 from follows f join players me on me.id = f.target_id and (me.profile_id = auth.uid() or me.guardian_id = auth.uid())
      join players them on them.id = pid
      where f.target_kind = 'player' and f.status = 'accepted' and f.follower_id in (them.profile_id, them.guardian_id)),
    'followers', (select count(*) from follows where target_kind = 'player' and target_id = pid and status = 'accepted'),
    'following', (select count(*) from follows f join players them on them.id = pid
                   where f.status = 'accepted' and f.follower_id = coalesce(them.profile_id, them.guardian_id))
  )
$$;
grant execute on function public.follow_state(uuid) to authenticated;

-- Followers and following lists of a player (accepted only)
create or replace function public.follow_lists(pid uuid) returns json language sql stable security definer set search_path = public as $$
  with them as (select coalesce(profile_id, guardian_id) as owner from players where id = pid)
  select json_build_object(
    'followers', coalesce((select json_agg(json_build_object('followerId', f.follower_id, 'playerId', ff.player_id, 'name', ff.name, 'photo', ff.photo_url, 'handle', ff.handle, 'at', f.accepted_at) order by f.accepted_at desc)
                  from follows f cross join lateral public._follower_face(f.follower_id) ff
                  where f.target_kind = 'player' and f.target_id = pid and f.status = 'accepted'), '[]'::json),
    'following', coalesce((select json_agg(json_build_object('kind', f.target_kind, 'id', f.target_id,
                    'name', coalesce(p.full_name, c.name, a.name), 'photo', coalesce(p.photo_url, c.photo_url, a.photo_url)) order by f.accepted_at desc)
                  from follows f cross join them
                  left join players p on f.target_kind = 'player' and p.id = f.target_id
                  left join coaches c on f.target_kind = 'coach' and c.id = f.target_id
                  left join academies a on f.target_kind = 'academy' and a.id = f.target_id
                  where f.follower_id = them.owner and f.status = 'accepted'), '[]'::json)
  )
$$;
grant execute on function public.follow_lists(uuid) to authenticated;

-- Requests waiting for me, and my requests that were just accepted (for the bell)
create or replace function public.my_follow_activity() returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'requests', coalesce((select json_agg(json_build_object('followerId', f.follower_id, 'playerId', f.target_id, 'forName', p.full_name,
                    'from', json_build_object('playerId', ff.player_id, 'name', ff.name, 'photo', ff.photo_url, 'handle', ff.handle),
                    'at', f.created_at) order by f.created_at desc)
                  from follows f join players p on p.id = f.target_id and (p.profile_id = auth.uid() or p.guardian_id = auth.uid())
                  cross join lateral public._follower_face(f.follower_id) ff
                  where f.target_kind = 'player' and f.status = 'pending'), '[]'::json),
    'accepted', coalesce((select json_agg(json_build_object('playerId', p.id, 'name', p.full_name, 'photo', p.photo_url, 'at', f.accepted_at) order by f.accepted_at desc)
                  from follows f join players p on p.id = f.target_id
                  where f.follower_id = auth.uid() and f.target_kind = 'player' and f.status = 'accepted' and f.accepted_at > now() - interval '7 days'), '[]'::json),
    'newFollowers', coalesce((select json_agg(json_build_object('playerId', ff.player_id, 'name', ff.name, 'photo', ff.photo_url, 'followerId', f.follower_id, 'at', f.accepted_at) order by f.accepted_at desc)
                  from follows f join players p on p.id = f.target_id and (p.profile_id = auth.uid() or p.guardian_id = auth.uid())
                  cross join lateral public._follower_face(f.follower_id) ff
                  where f.target_kind = 'player' and f.status = 'accepted' and f.accepted_at > now() - interval '7 days'), '[]'::json)
  )
$$;
grant execute on function public.my_follow_activity() to authenticated;

-- ===== find players =====
-- Find players: smart "who to follow" suggestions with the reason for each.
-- Safe to run more than once.

create or replace function public.suggest_players(lim int default 24)
returns json language plpgsql stable security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  res json;
begin
  if me is null then return '[]'::json; end if;
  with
  mine as (select id, emirate, academy_id, rating_1v1 from players where profile_id = me or guardian_id = me),
  my_emirate as (select emirate from mine where emirate is not null limit 1),
  my_rating as (select coalesce(avg(rating_1v1), 1200)::int as r from mine),
  -- players I already follow or asked to follow
  done as (select target_id as id from follows where follower_id = me and target_kind = 'player'),
  -- people I blocked or who blocked me
  blocked as (
    select blocked_id as pid from blocks where blocker_id = me
    union select blocker_id from blocks where blocked_id = me
  ),
  pool as (
    select p.* from players p
    where p.public
      and p.id not in (select id from mine)
      and p.id not in (select id from done)
      and coalesce(p.profile_id, p.guardian_id) not in (select pid from blocked)
  ),
  scored as (
    -- they follow me: follow back
    select p.id, 100 as score, 'Follows you' as reason from pool p
    where exists (select 1 from follows f join players pp on pp.profile_id = f.follower_id or pp.guardian_id = f.follower_id
                  where f.target_kind = 'player' and f.target_id in (select id from mine) and f.status = 'accepted' and pp.id = p.id)
    union all
    -- followed by people I follow
    select p.id, 80 + least(count(*), 5)::int,
           'Followed by ' || min(split_part(fp.full_name, ' ', 1)) || case when count(*) > 1 then ' + ' || (count(*) - 1) || ' more' else '' end
    from pool p
    join follows f2 on f2.target_kind = 'player' and f2.target_id = p.id and f2.status = 'accepted'
    join players fp on (fp.profile_id = f2.follower_id or fp.guardian_id = f2.follower_id)
    where fp.id in (select target_id from follows where follower_id = me and target_kind = 'player' and status = 'accepted')
    group by p.id
    union all
    -- played me in a 1v1
    select p.id, 70, 'You played them' from pool p
    where exists (select 1 from games g where (g.home_player in (select id from mine) and g.away_player = p.id) or (g.away_player in (select id from mine) and g.home_player = p.id))
    union all
    -- same academy
    select p.id, 60, 'Same academy' from pool p
    where p.academy_id is not null and p.academy_id in (select academy_id from mine)
    union all
    -- same emirate and close in rating
    select p.id, 40 + greatest(0, 15 - abs(p.rating_1v1 - (select r from my_rating)) / 10)::int,
           'Near your level in ' || p.emirate from pool p
    where p.emirate = (select emirate from my_emirate) and abs(p.rating_1v1 - (select r from my_rating)) <= 150
    union all
    -- new in my emirate
    select p.id, 30, 'New in ' || p.emirate from pool p
    where p.emirate = (select emirate from my_emirate) and p.created_at > now() - interval '21 days'
    union all
    -- top players everywhere, so the list is never empty
    select p.id, 10 + least(10, greatest(0, (p.rating_1v1 - 1200) / 20))::int, 'Top rated' from pool p
  ),
  best as (
    select distinct on (id) id, score, reason from scored order by id, score desc
  )
  select coalesce(json_agg(json_build_object('id', b.id, 'reason', b.reason) order by b.score desc), '[]'::json) into res
  from (select * from best order by score desc limit greatest(1, least(lim, 60))) b;
  return res;
end $$;

revoke all on function public.suggest_players(int) from public, anon;
grant execute on function public.suggest_players(int) to authenticated;
