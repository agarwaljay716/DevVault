-- Phase 1 follow-up: per-book reading status and per-topic roadmap progress.
-- Additive only: existing bookmarks, stage progress, and content are preserved.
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

create table if not exists public.user_roadmap_topic_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  stage_id text not null references public.roadmap_stages(id) on delete cascade,
  topic text not null check (char_length(btrim(topic)) between 1 and 500),
  completed_at timestamptz not null default now(),
  primary key (user_id, stage_id, topic)
);
create index if not exists user_roadmap_topic_progress_user_idx
  on public.user_roadmap_topic_progress (user_id, stage_id);

alter table public.user_roadmap_topic_progress enable row level security;
grant select, insert, delete on public.user_roadmap_topic_progress to authenticated;
drop policy if exists "Users manage own roadmap topic progress" on public.user_roadmap_topic_progress;
create policy "Users manage own roadmap topic progress" on public.user_roadmap_topic_progress
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create or replace function public.set_roadmap_topic_progress(
  target_stage_id text, target_topic text, completed boolean
)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then raise exception 'Authentication required'; end if;
  if not exists (select 1 from public.roadmap_stages where id = target_stage_id) then
    raise exception 'Unknown roadmap stage';
  end if;
  if completed then
    insert into public.user_roadmap_topic_progress(user_id, stage_id, topic)
    values ((select auth.uid()), target_stage_id, btrim(target_topic))
    on conflict (user_id, stage_id, topic) do nothing;
  else
    delete from public.user_roadmap_topic_progress
    where user_id = (select auth.uid()) and stage_id = target_stage_id and topic = btrim(target_topic);
  end if;
end;
$$;
revoke all on function public.set_roadmap_topic_progress(text, text, boolean) from public, anon;
grant execute on function public.set_roadmap_topic_progress(text, text, boolean) to authenticated;

commit;
