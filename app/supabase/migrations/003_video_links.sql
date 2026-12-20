-- Video links: posts can point at a YouTube / Vimeo / Instagram / TikTok video instead of storing a file.
-- Those sites host and stream it for free, so it costs nothing here. Safe to run more than once.
alter table public.posts add column if not exists video_url text;
alter table public.posts drop constraint if exists posts_video_url_check;
alter table public.posts add constraint posts_video_url_check check (
  video_url is null or (char_length(video_url) <= 300 and video_url ~* '^https://([a-z0-9-]+\.)?(youtube\.com|youtu\.be|vimeo\.com|instagram\.com|tiktok\.com)/')
);
-- Direct uploads are now short clips only (25 MB), which keeps free storage going much further
update storage.buckets set file_size_limit = 26214400 where id = 'clips';
