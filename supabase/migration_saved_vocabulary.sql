-- Lưu các flashcard cá nhân do học viên tạo từ Reading/Listening.
alter table public.user_progress
  add column if not exists saved_vocab_cards jsonb not null default '[]'::jsonb;
