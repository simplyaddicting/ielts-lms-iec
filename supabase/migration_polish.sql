-- =====================================================================
-- IELTS CÔ HÒA LMS — MIGRATION BỔ SUNG (ĐỒNG BỘ BÀI LÀM DỞ LÊN CLOUD)
-- Chạy file này 1 lần trong Supabase Dashboard -> SQL Editor
-- =====================================================================

alter table public.user_progress
  add column if not exists in_progress_attempts jsonb not null default '[]'::jsonb;
