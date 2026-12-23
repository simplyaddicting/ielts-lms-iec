-- =====================================================================
-- IELTS CÔ HÒA LMS — MIGRATION: VAI TRÒ GIÁO VIÊN, QUẢN LÝ LỚP HỌC & BẢNG ĐIỂM
-- Chạy toàn bộ file này 1 lần trong Supabase Dashboard -> SQL Editor
-- =====================================================================

-- 1. Mở rộng phân quyền trong bảng profiles: thêm vai trò 'teacher'
do $$
declare
  c_name text;
begin
  select conname into c_name
  from pg_constraint
  where conrelid = 'public.profiles'::regclass
    and contype = 'c'
    and pg_get_constraintdef(oid) ilike '%role%';
  if c_name is not null then
    execute format('alter table public.profiles drop constraint %I', c_name);
  end if;
end $$;

alter table public.profiles
  add constraint profiles_role_check
  check (role in ('student', 'teacher', 'admin'));

-- 2. Hàm lấy vai trò hiện tại (SECURITY DEFINER để tránh lỗi đệ quy RLS)
create or replace function public.get_my_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid() limit 1;
$$;

grant execute on function public.get_my_role() to authenticated;

-- 3. Cập nhật RLS cho bảng profiles:
--    - Học viên chỉ xem và sửa tên của chính mình (không tự đổi role)
--    - Giáo viên & Admin xem được toàn bộ danh sách tài khoản
--    - Chỉ Admin được cập nhật vai trò (student / teacher / admin)
drop policy if exists "Users can view own profile" on public.profiles;
drop policy if exists "Staff can view all profiles" on public.profiles;
create policy "Staff can view all profiles"
  on public.profiles for select
  using (
    auth.uid() = id
    or public.get_my_role() in ('teacher', 'admin')
  );

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = public.get_my_role()
  );

drop policy if exists "Admins can update any profile" on public.profiles;
create policy "Admins can update any profile"
  on public.profiles for update
  using (public.get_my_role() = 'admin')
  with check (public.get_my_role() = 'admin');

-- 4. Cập nhật RLS cho bảng user_progress:
--    - Giáo viên & Admin được phép xem điểm và bài làm của mọi học viên
drop policy if exists "Staff can view all user progress" on public.user_progress;
create policy "Staff can view all user progress"
  on public.user_progress for select
  using (
    auth.uid() = user_id
    or public.get_my_role() in ('teacher', 'admin')
  );

-- 5. Bảng Lớp học (classes) và thành viên lớp (class_members)
create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  teacher_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.classes add column if not exists description text not null default '';
alter table public.classes add column if not exists teacher_id uuid references auth.users(id) on delete set null;
alter table public.classes add column if not exists created_at timestamptz not null default now();

alter table public.classes enable row level security;

drop policy if exists "Staff can manage classes" on public.classes;
create policy "Staff can manage classes"
  on public.classes for all
  using (public.get_my_role() in ('teacher', 'admin'))
  with check (public.get_my_role() in ('teacher', 'admin'));

create table if not exists public.class_members (
  class_id uuid not null references public.classes(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (class_id, student_id)
);

alter table public.class_members enable row level security;

drop policy if exists "Staff can manage class members" on public.class_members;
create policy "Staff can manage class members"
  on public.class_members for all
  using (public.get_my_role() in ('teacher', 'admin'))
  with check (public.get_my_role() in ('teacher', 'admin'));

drop policy if exists "Students can view own class memberships" on public.class_members;
create policy "Students can view own class memberships"
  on public.class_members for select
  using (auth.uid() = student_id);

-- 6. Cấp quyền truy cập bảng cho role authenticated và làm mới schema cache của Supabase API
grant select, insert, update, delete on public.classes to authenticated;
grant select, insert, update, delete on public.class_members to authenticated;
notify pgrst, 'reload schema';

-- GỢI Ý: Có thể cấp quyền Giáo viên trực tiếp trên giao diện web (bằng tài khoản Admin),
-- hoặc chạy lệnh SQL thủ công:
-- update public.profiles set role = 'teacher' where email = 'giaovien@ieltscohoa.vn';
