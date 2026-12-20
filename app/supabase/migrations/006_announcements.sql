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
