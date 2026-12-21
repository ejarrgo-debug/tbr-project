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
