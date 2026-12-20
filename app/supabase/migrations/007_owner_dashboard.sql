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
