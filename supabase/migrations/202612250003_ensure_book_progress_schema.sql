-- Repair/ensure migration for book reading progress.
-- Safe to run multiple times. Fixes missing-table/schema-cache cases when
-- 202612240001_phase1_learning_progress.sql was not applied in the target project.
begin;

create table if not exists public.user_book_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  book_id text not null references public.resources(id) on delete cascade,
  status text not null default 'NOT_STARTED'
    check (status in ('NOT_STARTED', 'CURRENTLY_READING', 'COMPLETED')),
  updated_at timestamptz not null default now(),
  primary key (user_id, book_id)
);

create index if not exists user_book_progress_user_status_idx
  on public.user_book_progress (user_id, status);

alter table public.user_book_progress enable row level security;
grant select, insert, update, delete on public.user_book_progress to authenticated;

drop policy if exists "Users manage own book progress" on public.user_book_progress;
create policy "Users manage own book progress" on public.user_book_progress
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

commit;

-- Ensure PostgREST/Supabase API sees the table immediately.
notify pgrst, 'reload schema';
