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
