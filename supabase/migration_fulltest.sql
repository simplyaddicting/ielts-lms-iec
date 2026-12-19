-- =====================================================================
-- IELTS CÔ HÒA LMS — MIGRATION FULL TEST (CHO PHÉP LƯU FULL TEST TRONG CMS)
-- Chạy file này 1 lần trong Supabase Dashboard -> SQL Editor
-- =====================================================================

alter table public.content_items
  drop constraint if exists content_items_kind_check;

alter table public.content_items
  add constraint content_items_kind_check
  check (
    kind in (
      'reading',
      'listening',
      'writing',
      'speaking',
      'fulltest',
      'vocabulary',
      'dictation',
      'video'
    )
  );
