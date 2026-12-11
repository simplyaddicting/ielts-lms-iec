-- Run in Supabase Dashboard > SQL Editor for an existing project.
-- Creates a separate public bucket for uploaded MP4 lessons (max 500 MiB).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('lms-videos', 'lms-videos', true, 524288000, array['video/mp4'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public read lms-videos" on storage.objects;
create policy "Public read lms-videos"
  on storage.objects for select
  using (bucket_id = 'lms-videos');

drop policy if exists "Admins upload lms-videos" on storage.objects;
create policy "Admins upload lms-videos"
  on storage.objects for insert
  with check (
    bucket_id = 'lms-videos'
    and exists (
      select 1 from public.profiles
      where profiles.id = auth.uid() and profiles.role = 'admin'
    )
  );
