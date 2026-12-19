-- TBR community layer: friends, follows, posts (Scene), ads, coach groups, trial requests.
-- Run AFTER schema.sql (or use setup.sql, which has everything in order).

create table friendships (
  a uuid references profiles on delete cascade,
  b uuid references profiles on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted')),
  created_at timestamptz default now(),
  primary key (a, b), check (a <> b)
);

create table follows (
  follower_id uuid references profiles on delete cascade,
  target_kind text not null check (target_kind in ('academy','coach')),
  target_id uuid not null,
  primary key (follower_id, target_kind, target_id)
);

create table posts (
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
create table campaigns (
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

create table coach_groups (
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
create table group_members (
  group_id uuid references coach_groups on delete cascade,
  player_id uuid references players,
  paid boolean default false,
  primary key (group_id, player_id)
);

create table trial_requests (
  id uuid primary key default gen_random_uuid(),
  academy_id uuid not null references academies,
  player_id uuid not null references players,
  session_label text not null,
  status text not null default 'pending' check (status in ('pending','confirmed','declined')),
  created_at timestamptz default now()
);

-- Row level security
alter table friendships enable row level security;
create policy "see your own friendships" on friendships for select using (a = auth.uid() or b = auth.uid());
create policy "request a friend" on friendships for insert with check (a = auth.uid());
create policy "accept or remove" on friendships for update using (b = auth.uid());
create policy "remove friendship" on friendships for delete using (a = auth.uid() or b = auth.uid());

alter table follows enable row level security;
create policy "manage your follows" on follows for all using (follower_id = auth.uid()) with check (follower_id = auth.uid());

alter table posts enable row level security;
create policy "posts are public" on posts for select using (true);
create policy "post as yourself" on posts for insert with check (author_id = auth.uid());
create policy "edit own posts" on posts for update using (author_id = auth.uid());
create policy "delete own posts" on posts for delete using (author_id = auth.uid());

alter table campaigns enable row level security;
create policy "owners see their campaigns" on campaigns for select using (owner_id = auth.uid());
create policy "owners create campaigns" on campaigns for insert with check (owner_id = auth.uid());
-- Serving ads to players happens in a server function that checks the audience; players never read this table.

alter table coach_groups enable row level security;
create policy "groups are public" on coach_groups for select using (true);
create policy "coaches host groups" on coach_groups for insert with check (exists (select 1 from coaches c where c.id = coach_id and c.profile_id = auth.uid()));
create policy "coaches edit own groups" on coach_groups for update using (exists (select 1 from coaches c where c.id = coach_id and c.profile_id = auth.uid()));

alter table group_members enable row level security;
create policy "member counts are public" on group_members for select using (true);
create policy "join as yourself" on group_members for insert with check (exists (select 1 from players p where p.id = player_id and (p.profile_id = auth.uid() or p.guardian_id = auth.uid())));

alter table trial_requests enable row level security;
create policy "players and academies see trials" on trial_requests for select using (
  exists (select 1 from players p where p.id = player_id and (p.profile_id = auth.uid() or p.guardian_id = auth.uid()))
  or exists (select 1 from academies a where a.id = academy_id and a.owner_id = auth.uid()));
create policy "players request trials" on trial_requests for insert with check (exists (select 1 from players p where p.id = player_id and (p.profile_id = auth.uid() or p.guardian_id = auth.uid())));
create policy "academies answer trials" on trial_requests for update using (exists (select 1 from academies a where a.id = academy_id and a.owner_id = auth.uid()));

-- Video storage: public read, each user uploads only into their own folder (clips/<user id>/file)
insert into storage.buckets (id, name, public) values ('clips', 'clips', true) on conflict do nothing;
create policy "clips are public" on storage.objects for select using (bucket_id = 'clips');
create policy "upload to your own folder" on storage.objects for insert with check (bucket_id = 'clips' and (storage.foldername(name))[1] = auth.uid()::text);
