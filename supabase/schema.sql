-- =====================================================================
-- IELTS CÔ HÒA LMS — SUPABASE SCHEMA (BƯỚC 2)
-- Chạy toàn bộ file này 1 lần trong Supabase Dashboard -> SQL Editor
-- =====================================================================

-- 1. Bảng hồ sơ người dùng & phân quyền (student / admin)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default 'Học viên',
  role text not null default 'student' check (role in ('student', 'admin')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- Tự động tạo profile khi user đăng ký mới
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'role', 'student')
  );
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. Bảng lưu tiến trình riêng của từng học viên
create table if not exists public.user_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  goals jsonb not null default '{"overall":7.5,"reading":8.0,"listening":8.0,"writing":7.0,"examDate":"2027-03-15"}'::jsonb,
  streak_days int not null default 1,
  last_study_date text,
  score_history jsonb not null default '[]'::jsonb,
  watched_video_ids jsonb not null default '[]'::jsonb,
  learned_vocab_ids jsonb not null default '[]'::jsonb,
  review_vocab_ids jsonb not null default '[]'::jsonb,
  saved_vocab_cards jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_progress enable row level security;

create policy "Users can manage own progress"
  on public.user_progress for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 3. Bảng kho nội dung do trung tâm đăng tải (Reading, Listening, Writing, Vocab, Dictation, Video)
create table if not exists public.content_items (
  id text primary key,
  kind text not null check (kind in ('reading', 'listening', 'writing', 'vocabulary', 'dictation', 'video')),
  payload jsonb not null,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.content_items enable row level security;

-- Mọi người đều có thể đọc nội dung đề thi / bài học
create policy "Anyone can read content_items"
  on public.content_items for select
  using (true);

-- Chỉ tài khoản role = 'admin' mới được thêm/sửa/xóa nội dung
create policy "Admins can write content_items"
  on public.content_items for all
  using (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid() and profiles.role = 'admin'
    )
  )
  with check (
    exists (
      select 1 from public.profiles
      where profiles.id = auth.uid() and profiles.role = 'admin'
    )
  );

-- 4. Storage Bucket cho file MP3 & ảnh biểu đồ Writing
insert into storage.buckets (id, name, public)
values ('lms-media', 'lms-media', true)
on conflict (id) do nothing;

create policy "Public read lms-media"
  on storage.objects for select
  using (bucket_id = 'lms-media');

create policy "Admins upload lms-media"
  on storage.objects for insert
  with check (
    bucket_id = 'lms-media'
    and exists (
      select 1 from public.profiles
      where profiles.id = auth.uid() and profiles.role = 'admin'
    )
  );

-- 5. Bucket riêng cho video hướng dẫn MP4 (tách khỏi audio/ảnh)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('lms-videos', 'lms-videos', true, 524288000, array['video/mp4'])
on conflict (id) do update
set file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Public read lms-videos"
  on storage.objects for select
  using (bucket_id = 'lms-videos');

create policy "Admins upload lms-videos"
  on storage.objects for insert
  with check (
    bucket_id = 'lms-videos'
    and exists (
      select 1 from public.profiles
      where profiles.id = auth.uid() and profiles.role = 'admin'
    )
  );

-- GỢI Ý: Sau khi đăng ký tài khoản giáo viên trên web, chạy lệnh sau để nâng quyền lên Admin:
-- update public.profiles set role = 'admin' where email = 'admin@ieltscohoa.vn';
