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
