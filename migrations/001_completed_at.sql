-- Run only after the project owner approves this migration.
-- Existing completed rows intentionally remain NULL.
alter table public.tasks add column if not exists completed_at timestamptz;
