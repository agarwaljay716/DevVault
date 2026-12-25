-- Phase 3 foundation: community, career, AI support tables.
-- Additive only. No existing tables/data removed.
begin;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
do $$ begin create type public.content_visibility as enum ('PUBLIC', 'PRIVATE'); exception when duplicate_object then null; end $$;
do $$ begin create type public.showcase_status as enum ('DRAFT', 'PUBLISHED', 'ARCHIVED'); exception when duplicate_object then null; end $$;
do $$ begin create type public.moderation_status as enum ('VISIBLE', 'HIDDEN', 'FLAGGED', 'REMOVED'); exception when duplicate_object then null; end $$;
do $$ begin create type public.report_status as enum ('OPEN', 'REVIEWING', 'RESOLVED', 'DISMISSED'); exception when duplicate_object then null; end $$;
do $$ begin create type public.opportunity_type as enum ('INTERNSHIP','HACKATHON','COMPETITION','OPEN_SOURCE','STUDENT_PROGRAM','EVENT','SCHOLARSHIP'); exception when duplicate_object then null; end $$;
do $$ begin create type public.dsa_progress_status as enum ('NOT_STARTED','IN_PROGRESS','SOLVED','REVISION'); exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- Developer profiles (public-facing, user-owned)
-- ---------------------------------------------------------------------------
create table if not exists public.developer_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 80),
  headline text not null default '' check (char_length(headline) <= 120),
  bio text not null default '' check (char_length(bio) <= 1000),
  avatar_url text check (avatar_url is null or avatar_url ~ '^https://'),
  skills text[] not null default '{}'::text[],
  interests text[] not null default '{}'::text[],
  career_goals text[] not null default '{}'::text[],
  github_url text check (github_url is null or github_url ~ '^https://(www\.)?github\.com/[A-Za-z0-9_.-]+/?$'),
  portfolio_url text check (portfolio_url is null or portfolio_url ~ '^https://'),
  is_public boolean not null default false,
  show_skills boolean not null default true,
  show_projects boolean not null default true,
  show_activity boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists developer_profiles_public_idx on public.developer_profiles (is_public, updated_at desc);
drop trigger if exists developer_profiles_updated_at on public.developer_profiles;
create trigger developer_profiles_updated_at before update on public.developer_profiles
for each row execute function public.touch_updated_at();

alter table public.developer_profiles enable row level security;
grant select on public.developer_profiles to anon, authenticated;
grant insert, update, delete on public.developer_profiles to authenticated;

drop policy if exists "Public developer profiles are readable" on public.developer_profiles;
create policy "Public developer profiles are readable" on public.developer_profiles
for select to anon, authenticated
using (is_public = true or (select auth.uid()) = user_id or (select private.is_admin()));

drop policy if exists "Users create own developer profile" on public.developer_profiles;
create policy "Users create own developer profile" on public.developer_profiles
for insert to authenticated
with check ((select auth.uid()) = user_id);

drop policy if exists "Users update own developer profile" on public.developer_profiles;
create policy "Users update own developer profile" on public.developer_profiles
for update to authenticated
using ((select auth.uid()) = user_id or (select private.is_admin()))
with check ((select auth.uid()) = user_id or (select private.is_admin()));

drop policy if exists "Users delete own developer profile" on public.developer_profiles;
create policy "Users delete own developer profile" on public.developer_profiles
for delete to authenticated
using ((select auth.uid()) = user_id or (select private.is_admin()));

-- ---------------------------------------------------------------------------
-- Project showcase (user-owned, publicly visible when published)
-- ---------------------------------------------------------------------------
create table if not exists public.showcase_projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 3 and 140),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text not null default '' check (char_length(description) <= 3000),
  problem_solved text not null default '' check (char_length(problem_solved) <= 2000),
  technologies text[] not null default '{}'::text[],
  difficulty public.difficulty_level,
  category text not null default 'Software Development' check (char_length(category) <= 60),
  repo_url text check (repo_url is null or repo_url ~ '^https://(www\.)?github\.com/[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+/?$'),
  demo_url text check (demo_url is null or demo_url ~ '^https://'),
  screenshots text[] not null default '{}'::text[],
  key_features text[] not null default '{}'::text[],
  learning_outcomes text[] not null default '{}'::text[],
  status public.showcase_status not null default 'DRAFT',
  moderation_status public.moderation_status not null default 'VISIBLE',
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists showcase_projects_public_idx on public.showcase_projects (status, published_at desc) where moderation_status = 'VISIBLE';
create index if not exists showcase_projects_owner_idx on public.showcase_projects (owner_id, updated_at desc);
drop trigger if exists showcase_projects_updated_at on public.showcase_projects;
create trigger showcase_projects_updated_at before update on public.showcase_projects
for each row execute function public.touch_updated_at();

alter table public.showcase_projects enable row level security;
grant select on public.showcase_projects to anon, authenticated;
grant insert, update, delete on public.showcase_projects to authenticated;

drop policy if exists "Published showcase projects are readable" on public.showcase_projects;
create policy "Published showcase projects are readable" on public.showcase_projects
for select to anon, authenticated
using ((status = 'PUBLISHED' and moderation_status = 'VISIBLE') or (select auth.uid()) = owner_id or (select private.is_admin()));

drop policy if exists "Users create own showcase projects" on public.showcase_projects;
create policy "Users create own showcase projects" on public.showcase_projects
for insert to authenticated
with check ((select auth.uid()) = owner_id);

drop policy if exists "Users update own showcase projects" on public.showcase_projects;
create policy "Users update own showcase projects" on public.showcase_projects
for update to authenticated
using ((select auth.uid()) = owner_id or (select private.is_admin()))
with check ((select auth.uid()) = owner_id or (select private.is_admin()));

drop policy if exists "Users delete own showcase projects" on public.showcase_projects;
create policy "Users delete own showcase projects" on public.showcase_projects
for delete to authenticated
using ((select auth.uid()) = owner_id or (select private.is_admin()));

-- Likes (unique per user/project)
create table if not exists public.project_likes (
  project_id uuid not null references public.showcase_projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (project_id, user_id)
);
create index if not exists project_likes_user_idx on public.project_likes (user_id, created_at desc);
alter table public.project_likes enable row level security;
grant select on public.project_likes to anon, authenticated;
grant insert, delete on public.project_likes to authenticated;

drop policy if exists "Project likes are readable" on public.project_likes;
create policy "Project likes are readable" on public.project_likes for select to anon, authenticated using (true);
drop policy if exists "Users manage own project likes" on public.project_likes;
create policy "Users manage own project likes" on public.project_likes for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Users delete own project likes" on public.project_likes;
create policy "Users delete own project likes" on public.project_likes for delete to authenticated using ((select auth.uid()) = user_id);

-- Comments
create table if not exists public.project_comments (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.showcase_projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  moderation_status public.moderation_status not null default 'VISIBLE',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists project_comments_project_idx on public.project_comments (project_id, created_at desc);
drop trigger if exists project_comments_updated_at on public.project_comments;
create trigger project_comments_updated_at before update on public.project_comments
for each row execute function public.touch_updated_at();
alter table public.project_comments enable row level security;
grant select on public.project_comments to anon, authenticated;
grant insert, update, delete on public.project_comments to authenticated;

drop policy if exists "Visible project comments are readable" on public.project_comments;
create policy "Visible project comments are readable" on public.project_comments for select to anon, authenticated
using (moderation_status = 'VISIBLE' or (select auth.uid()) = user_id or (select private.is_admin()));
drop policy if exists "Users create own project comments" on public.project_comments;
create policy "Users create own project comments" on public.project_comments for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Users update own project comments" on public.project_comments;
create policy "Users update own project comments" on public.project_comments for update to authenticated
using ((select auth.uid()) = user_id or (select private.is_admin()))
with check ((select auth.uid()) = user_id or (select private.is_admin()));
drop policy if exists "Users delete own project comments" on public.project_comments;
create policy "Users delete own project comments" on public.project_comments for delete to authenticated
using ((select auth.uid()) = user_id or (select private.is_admin()));

-- Reports (moderation queue)
create table if not exists public.project_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.showcase_projects(id) on delete cascade,
  comment_id uuid references public.project_comments(id) on delete cascade,
  reason text not null check (char_length(btrim(reason)) between 3 and 120),
  details text not null default '' check (char_length(details) <= 2000),
  status public.report_status not null default 'OPEN',
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id) on delete set null,
  constraint project_reports_target_check check (project_id is not null or comment_id is not null)
);
create index if not exists project_reports_status_idx on public.project_reports (status, created_at desc);
alter table public.project_reports enable row level security;
grant select, insert, update on public.project_reports to authenticated;

drop policy if exists "Users create reports" on public.project_reports;
create policy "Users create reports" on public.project_reports for insert to authenticated with check ((select auth.uid()) = reporter_id);
drop policy if exists "Report owners or admins can read reports" on public.project_reports;
create policy "Report owners or admins can read reports" on public.project_reports for select to authenticated
using ((select auth.uid()) = reporter_id or (select private.is_admin()));
drop policy if exists "Admins manage reports" on public.project_reports;
create policy "Admins manage reports" on public.project_reports for update to authenticated
using ((select private.is_admin())) with check ((select private.is_admin()));

-- Discussions (simple, maintainable)
create table if not exists public.discussion_threads (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 5 and 160),
  body text not null check (char_length(btrim(body)) between 10 and 5000),
  category text not null default 'General' check (char_length(category) <= 60),
  moderation_status public.moderation_status not null default 'VISIBLE',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists discussion_threads_created_idx on public.discussion_threads (created_at desc);
drop trigger if exists discussion_threads_updated_at on public.discussion_threads;
create trigger discussion_threads_updated_at before update on public.discussion_threads
for each row execute function public.touch_updated_at();
alter table public.discussion_threads enable row level security;
grant select on public.discussion_threads to anon, authenticated;
grant insert, update, delete on public.discussion_threads to authenticated;
drop policy if exists "Visible discussion threads are readable" on public.discussion_threads;
create policy "Visible discussion threads are readable" on public.discussion_threads for select to anon, authenticated
using (moderation_status = 'VISIBLE' or (select auth.uid()) = author_id or (select private.is_admin()));
drop policy if exists "Users create own discussion threads" on public.discussion_threads;
create policy "Users create own discussion threads" on public.discussion_threads for insert to authenticated with check ((select auth.uid()) = author_id);
drop policy if exists "Users update own discussion threads" on public.discussion_threads;
create policy "Users update own discussion threads" on public.discussion_threads for update to authenticated
using ((select auth.uid()) = author_id or (select private.is_admin()))
with check ((select auth.uid()) = author_id or (select private.is_admin()));
drop policy if exists "Users delete own discussion threads" on public.discussion_threads;
create policy "Users delete own discussion threads" on public.discussion_threads for delete to authenticated
using ((select auth.uid()) = author_id or (select private.is_admin()));

create table if not exists public.discussion_comments (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.discussion_threads(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  moderation_status public.moderation_status not null default 'VISIBLE',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists discussion_comments_thread_idx on public.discussion_comments (thread_id, created_at asc);
drop trigger if exists discussion_comments_updated_at on public.discussion_comments;
create trigger discussion_comments_updated_at before update on public.discussion_comments
for each row execute function public.touch_updated_at();
alter table public.discussion_comments enable row level security;
grant select on public.discussion_comments to anon, authenticated;
grant insert, update, delete on public.discussion_comments to authenticated;
drop policy if exists "Visible discussion comments are readable" on public.discussion_comments;
create policy "Visible discussion comments are readable" on public.discussion_comments for select to anon, authenticated
using (moderation_status = 'VISIBLE' or (select auth.uid()) = user_id or (select private.is_admin()));
drop policy if exists "Users create own discussion comments" on public.discussion_comments;
create policy "Users create own discussion comments" on public.discussion_comments for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Users update own discussion comments" on public.discussion_comments;
create policy "Users update own discussion comments" on public.discussion_comments for update to authenticated
using ((select auth.uid()) = user_id or (select private.is_admin()))
with check ((select auth.uid()) = user_id or (select private.is_admin()));
drop policy if exists "Users delete own discussion comments" on public.discussion_comments;
create policy "Users delete own discussion comments" on public.discussion_comments for delete to authenticated
using ((select auth.uid()) = user_id or (select private.is_admin()));

-- DSA tracker
create table if not exists public.dsa_topics (
  id text primary key check (id ~ '^[a-z0-9-]+$'),
  title text not null,
  category text not null,
  difficulty public.difficulty_level not null default 'BEGINNER',
  sort_order integer not null default 0,
  summary text not null default '',
  external_url text check (external_url is null or external_url ~ '^https://'),
  created_at timestamptz not null default now()
);
create index if not exists dsa_topics_category_idx on public.dsa_topics (category, sort_order);
alter table public.dsa_topics enable row level security;
grant select on public.dsa_topics to anon, authenticated;
grant insert, update, delete on public.dsa_topics to authenticated;
drop policy if exists "DSA topics are readable" on public.dsa_topics;
create policy "DSA topics are readable" on public.dsa_topics for select to anon, authenticated using (true);
drop policy if exists "Admins manage DSA topics" on public.dsa_topics;
create policy "Admins manage DSA topics" on public.dsa_topics for all to authenticated
using ((select private.is_admin())) with check ((select private.is_admin()));

create table if not exists public.dsa_problem_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  topic_id text not null references public.dsa_topics(id) on delete cascade,
  status public.dsa_progress_status not null default 'NOT_STARTED',
  notes text not null default '' check (char_length(notes) <= 4000),
  solved_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, topic_id)
);
create index if not exists dsa_problem_progress_user_idx on public.dsa_problem_progress (user_id, updated_at desc);
alter table public.dsa_problem_progress enable row level security;
grant select, insert, update, delete on public.dsa_problem_progress to authenticated;
drop policy if exists "Users manage own DSA progress" on public.dsa_problem_progress;
create policy "Users manage own DSA progress" on public.dsa_problem_progress for all to authenticated
using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Interview prep
create table if not exists public.interview_questions (
  id uuid primary key default gen_random_uuid(),
  category text not null,
  difficulty public.difficulty_level not null default 'BEGINNER',
  question text not null check (char_length(btrim(question)) between 10 and 2000),
  options jsonb not null default '[]'::jsonb,
  answer text not null default '',
  explanation text not null default '',
  is_active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists interview_questions_category_idx on public.interview_questions (category, difficulty) where is_active = true;
alter table public.interview_questions enable row level security;
grant select on public.interview_questions to anon, authenticated;
grant insert, update, delete on public.interview_questions to authenticated;
drop policy if exists "Active interview questions are readable" on public.interview_questions;
create policy "Active interview questions are readable" on public.interview_questions for select to anon, authenticated
using (is_active = true or (select private.is_admin()));
drop policy if exists "Admins manage interview questions" on public.interview_questions;
create policy "Admins manage interview questions" on public.interview_questions for all to authenticated
using ((select private.is_admin())) with check ((select private.is_admin()));

create table if not exists public.interview_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  question_id uuid not null references public.interview_questions(id) on delete cascade,
  selected_answer text not null default '',
  is_correct boolean not null default false,
  attempted_at timestamptz not null default now()
);
create index if not exists interview_attempts_user_idx on public.interview_attempts (user_id, attempted_at desc);
alter table public.interview_attempts enable row level security;
grant select, insert, delete on public.interview_attempts to authenticated;
drop policy if exists "Users manage own interview attempts" on public.interview_attempts;
create policy "Users manage own interview attempts" on public.interview_attempts for all to authenticated
using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Resume builder (private)
create table if not exists public.resume_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  title text not null default 'My Resume' check (char_length(title) <= 120),
  template text not null default 'classic' check (char_length(template) <= 40),
  personal_info jsonb not null default '{}'::jsonb,
  education jsonb not null default '[]'::jsonb,
  skills jsonb not null default '[]'::jsonb,
  projects jsonb not null default '[]'::jsonb,
  experience jsonb not null default '[]'::jsonb,
  certifications jsonb not null default '[]'::jsonb,
  achievements jsonb not null default '[]'::jsonb,
  extracurricular jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.resume_profiles enable row level security;
grant select, insert, update, delete on public.resume_profiles to authenticated;
drop policy if exists "Users manage own resume" on public.resume_profiles;
create policy "Users manage own resume" on public.resume_profiles for all to authenticated
using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Opportunity board (admin-managed)
create table if not exists public.opportunity_listings (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 5 and 180),
  organization text not null default '' check (char_length(organization) <= 120),
  description text not null default '' check (char_length(description) <= 4000),
  category public.opportunity_type not null,
  location text not null default '' check (char_length(location) <= 120),
  is_remote boolean not null default false,
  eligibility text not null default '' check (char_length(eligibility) <= 2000),
  application_url text check (application_url is null or application_url ~ '^https://'),
  deadline date,
  is_verified boolean not null default false,
  is_published boolean not null default false,
  last_verified_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists opportunity_listings_public_idx on public.opportunity_listings (is_published, deadline desc nulls last, created_at desc);
drop trigger if exists opportunity_listings_updated_at on public.opportunity_listings;
create trigger opportunity_listings_updated_at before update on public.opportunity_listings
for each row execute function public.touch_updated_at();
alter table public.opportunity_listings enable row level security;
grant select on public.opportunity_listings to anon, authenticated;
grant insert, update, delete on public.opportunity_listings to authenticated;
drop policy if exists "Published opportunities are readable" on public.opportunity_listings;
create policy "Published opportunities are readable" on public.opportunity_listings for select to anon, authenticated
using (is_published = true or (select private.is_admin()));
drop policy if exists "Admins manage opportunities" on public.opportunity_listings;
create policy "Admins manage opportunities" on public.opportunity_listings for all to authenticated
using ((select private.is_admin())) with check ((select private.is_admin()));

-- AI saved generations + usage logs
create table if not exists public.ai_saved_generations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('learning_plan','project_idea','skill_gap','recommendation')),
  input_summary jsonb not null default '{}'::jsonb,
  output jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists ai_saved_generations_user_idx on public.ai_saved_generations (user_id, kind, created_at desc);
alter table public.ai_saved_generations enable row level security;
grant select, insert, delete on public.ai_saved_generations to authenticated;
drop policy if exists "Users manage own AI generations" on public.ai_saved_generations;
create policy "Users manage own AI generations" on public.ai_saved_generations for all to authenticated
using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create table if not exists public.ai_usage_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  feature text not null,
  provider text not null default '',
  model text not null default '',
  status text not null default 'ok',
  prompt_tokens integer,
  completion_tokens integer,
  created_at timestamptz not null default now()
);
create index if not exists ai_usage_logs_user_created_idx on public.ai_usage_logs (user_id, created_at desc);
alter table public.ai_usage_logs enable row level security;
grant insert on public.ai_usage_logs to authenticated;
grant select on public.ai_usage_logs to authenticated;
drop policy if exists "Users can insert own AI usage logs" on public.ai_usage_logs;
create policy "Users can insert own AI usage logs" on public.ai_usage_logs for insert to authenticated
with check ((select auth.uid()) = user_id);
drop policy if exists "Users/admins can read AI usage logs" on public.ai_usage_logs;
create policy "Users/admins can read AI usage logs" on public.ai_usage_logs for select to authenticated
using ((select auth.uid()) = user_id or (select private.is_admin()));

commit;
