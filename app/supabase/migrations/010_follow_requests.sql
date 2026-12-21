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
