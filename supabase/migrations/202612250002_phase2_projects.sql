-- Phase 2: Project Hub catalog, admin-managed metadata, project bookmarks,
-- and durable per-user recent views for the personal dashboard.
-- Additive only: preserves all existing Phase 1 tables, data, and policies.
begin;

-- ---------------------------------------------------------------------------
-- Admin-managed project categories and technologies
-- ---------------------------------------------------------------------------
create table if not exists public.project_categories (
  slug text primary key check (slug ~ '^[a-z0-9]+([a-z0-9-]*[a-z0-9])?$'),
  name text not null check (char_length(btrim(name)) between 2 and 80),
  description text not null default '' check (char_length(description) <= 500),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists project_categories_active_idx
  on public.project_categories (sort_order, name) where is_active;
drop trigger if exists project_categories_updated_at on public.project_categories;
create trigger project_categories_updated_at before update on public.project_categories
for each row execute function public.touch_updated_at();

create table if not exists public.project_technologies (
  slug text primary key check (slug ~ '^[a-z0-9+#.]+([a-z0-9+#.-]*[a-z0-9+#.])?$'),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists project_technologies_active_idx
  on public.project_technologies (sort_order, name) where is_active;
drop trigger if exists project_technologies_updated_at on public.project_technologies;
create trigger project_technologies_updated_at before update on public.project_technologies
for each row execute function public.touch_updated_at();

alter table public.project_categories enable row level security;
alter table public.project_technologies enable row level security;

grant select on public.project_categories, public.project_technologies to anon, authenticated;
grant insert, update, delete on public.project_categories, public.project_technologies to authenticated;

drop policy if exists "Project categories are public" on public.project_categories;
create policy "Project categories are public" on public.project_categories
  for select to anon, authenticated
  using (is_active or (select private.is_admin()));
drop policy if exists "Admins manage project categories" on public.project_categories;
create policy "Admins manage project categories" on public.project_categories
  for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "Project technologies are public" on public.project_technologies;
create policy "Project technologies are public" on public.project_technologies
  for select to anon, authenticated
  using (is_active or (select private.is_admin()));
drop policy if exists "Admins manage project technologies" on public.project_technologies;
create policy "Admins manage project technologies" on public.project_technologies
  for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- ---------------------------------------------------------------------------
-- Published platform-wide project catalog
-- ---------------------------------------------------------------------------
create table if not exists public.projects (
  id text primary key check (id ~ '^proj-[a-z0-9]+(-[a-z0-9]+)*$'),
  slug text not null unique check (slug ~ '^[a-z0-9]+([a-z0-9-]*[a-z0-9])?$'),
  title text not null check (char_length(btrim(title)) between 3 and 180),
  short_description text not null check (char_length(btrim(short_description)) between 10 and 400),
  problem_statement text not null default '',
  objectives text[] not null default '{}',
  difficulty public.difficulty_level not null,
  category_slug text not null references public.project_categories(slug),
  required_skills text[] not null default '{}',
  technology_slugs text[] not null default '{}',
  prerequisites text[] not null default '{}',
  core_features text[] not null default '{}',
  advanced_features text[] not null default '{}',
  implementation_steps jsonb not null default '[]'::jsonb
    check (jsonb_typeof(implementation_steps) = 'array'),
  milestones jsonb not null default '[]'::jsonb
    check (jsonb_typeof(milestones) = 'array'),
  learning_outcomes text[] not null default '{}',
  related_resource_ids text[] not null default '{}',
  related_book_ids text[] not null default '{}',
  -- Null unless a real, verified public GitHub repository exists for this project.
  github_url text check (
    github_url is null
    or github_url ~ '^https://github\.com/[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+/?$'
  ),
  is_published boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists projects_published_category_idx
  on public.projects (category_slug, difficulty, updated_at desc) where is_published;
create index if not exists projects_published_difficulty_idx
  on public.projects (difficulty) where is_published;
create index if not exists projects_technology_slugs_idx
  on public.projects using gin (technology_slugs);
create index if not exists projects_title_trgm_idx
  on public.projects using gin (title extensions.gin_trgm_ops);
create index if not exists projects_search_idx
  on public.projects using gin (
    to_tsvector('english'::regconfig, coalesce(title, '') || ' ' || coalesce(short_description, '') || ' ' || coalesce(problem_statement, ''))
  );
drop trigger if exists projects_updated_at on public.projects;
create trigger projects_updated_at before update on public.projects
for each row execute function public.touch_updated_at();

-- Server-side metadata validation: technologies must exist, and related catalog
-- references must be published (and of the right kind for related_book_ids).
create or replace function public.validate_project_references()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  tech text;
  related text;
begin
  foreach tech in array new.technology_slugs loop
    if not exists (select 1 from public.project_technologies t where t.slug = tech) then
      raise exception 'Unknown project technology: %', tech;
    end if;
  end loop;

  foreach related in array new.related_resource_ids loop
    if not exists (
      select 1 from public.resources r
      where r.id = related and r.status = 'published' and r.type <> 'BOOK'
    ) then
      raise exception 'Unknown or unpublished related resource: %', related;
    end if;
  end loop;

  foreach related in array new.related_book_ids loop
    if not exists (
      select 1 from public.resources r
      where r.id = related and r.status = 'published' and r.type = 'BOOK'
    ) then
      raise exception 'Unknown or unpublished related book: %', related;
    end if;
  end loop;

  return new;
end;
$$;
revoke all on function public.validate_project_references() from public, anon, authenticated;
drop trigger if exists projects_validate_references on public.projects;
create trigger projects_validate_references
before insert or update of technology_slugs, related_resource_ids, related_book_ids on public.projects
for each row execute function public.validate_project_references();

alter table public.projects enable row level security;
grant select on public.projects to anon, authenticated;
grant insert, update, delete on public.projects to authenticated;

drop policy if exists "Published projects are readable" on public.projects;
create policy "Published projects are readable" on public.projects
  for select to anon, authenticated
  using (is_published or (select private.is_admin()));
drop policy if exists "Admins create projects" on public.projects;
create policy "Admins create projects" on public.projects
  for insert to authenticated
  with check ((select private.is_admin()) and created_by = (select auth.uid()));
drop policy if exists "Admins update projects" on public.projects;
create policy "Admins update projects" on public.projects
  for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));
drop policy if exists "Admins delete projects" on public.projects;
create policy "Admins delete projects" on public.projects
  for delete to authenticated
  using ((select private.is_admin()));

-- ---------------------------------------------------------------------------
-- User-specific project bookmarks
-- ---------------------------------------------------------------------------
create table if not exists public.project_bookmarks (
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id text not null references public.projects(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, project_id)
);
create index if not exists project_bookmarks_user_created_idx
  on public.project_bookmarks (user_id, created_at desc);

alter table public.project_bookmarks enable row level security;
grant select, insert, delete on public.project_bookmarks to authenticated;

drop policy if exists "Users manage own project bookmarks" on public.project_bookmarks;
create policy "Users manage own project bookmarks" on public.project_bookmarks
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.projects p
      where p.id = project_id and p.is_published
    )
  );

-- ---------------------------------------------------------------------------
-- Durable per-user recent views (resources, books, and projects)
-- ---------------------------------------------------------------------------
create table if not exists public.user_recent_views (
  user_id uuid not null references auth.users(id) on delete cascade,
  item_type text not null check (item_type in ('RESOURCE', 'BOOK', 'PROJECT')),
  item_id text not null,
  viewed_at timestamptz not null default now(),
  primary key (user_id, item_type, item_id)
);
create index if not exists user_recent_views_user_viewed_idx
  on public.user_recent_views (user_id, viewed_at desc);

alter table public.user_recent_views enable row level security;
grant select, insert, update, delete on public.user_recent_views to authenticated;

drop policy if exists "Users manage own recent views" on public.user_recent_views;
create policy "Users manage own recent views" on public.user_recent_views
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Single-call upsert that validates the viewed item exists and is visible.
create or replace function public.record_recent_view(target_type text, target_id text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  viewer uuid := (select auth.uid());
  normalized_type text := upper(btrim(coalesce(target_type, '')));
  normalized_id text := btrim(coalesce(target_id, ''));
  visible boolean := false;
begin
  if viewer is null then
    raise exception 'Authentication required';
  end if;
  if normalized_type not in ('RESOURCE', 'BOOK', 'PROJECT') or normalized_id = '' then
    raise exception 'Invalid recent view';
  end if;

  if normalized_type = 'RESOURCE' then
    select exists (
      select 1 from public.resources r
      where r.id = normalized_id and r.status = 'published' and r.type <> 'BOOK'
    ) into visible;
  elsif normalized_type = 'BOOK' then
    select exists (
      select 1 from public.resources r
      where r.id = normalized_id and r.status = 'published' and r.type = 'BOOK'
    ) into visible;
  else
    select exists (
      select 1 from public.projects p
      where p.id = normalized_id and p.is_published
    ) into visible;
  end if;

  if not visible then
    raise exception 'Item not found or not visible';
  end if;

  insert into public.user_recent_views (user_id, item_type, item_id, viewed_at)
  values (viewer, normalized_type, normalized_id, now())
  on conflict (user_id, item_type, item_id)
  do update set viewed_at = now();
end;
$$;
revoke all on function public.record_recent_view(text, text) from public, anon;
grant execute on function public.record_recent_view(text, text) to authenticated;

commit;
