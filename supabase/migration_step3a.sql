-- =====================================================================
-- IELTS CÔ HÒA LMS — MIGRATION BƯỚC 3A (LƯU LƯỢT CHẤM AI & BÀI CHẤM WRITING)
-- Chạy file này 1 lần trong Supabase Dashboard -> SQL Editor
-- (An toàn 100%, không làm mất dữ liệu tài khoản hay đề thi cũ)
-- =====================================================================

alter table public.user_progress
  add column if not exists ai_usage jsonb not null default '{"date":"","usedToday":0,"totalUsed":0}'::jsonb;

alter table public.user_progress
  add column if not exists writing_reviews jsonb not null default '{}'::jsonb;
