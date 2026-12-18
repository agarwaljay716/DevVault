-- DevVault backend schema. Safe to run once in Supabase SQL Editor.
create extension if not exists pgcrypto with schema extensions;
create extension if not exists pg_trgm with schema extensions;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to anon, authenticated;

create table if not exists private.admin_email_allowlist (
  email text primary key check (email = lower(btrim(email))),
  created_at timestamptz not null default now()
);
revoke all on private.admin_email_allowlist from public, anon, authenticated;

insert into private.admin_email_allowlist (email)
values ('agarwaljay716@gmail.com')
on conflict (email) do nothing;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from private.admin_email_allowlist allowlist
    join auth.users auth_user
      on lower(auth_user.email) = allowlist.email
    where auth_user.id = (select auth.uid())
      and auth_user.email_confirmed_at is not null
  );
$$;
revoke all on function private.is_admin() from public;
grant execute on function private.is_admin() to anon, authenticated;

create or replace function public.is_current_user_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$ select private.is_admin(); $$;
revoke all on function public.is_current_user_admin() from public;
grant execute on function public.is_current_user_admin() to authenticated;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  focus_role text not null default 'Full-Stack Developer',
  avatar_color text not null default 'bg-vault-blue',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, focus_role)
  values (
    new.id,
    coalesce(nullif(btrim(new.raw_user_meta_data ->> 'name'), ''), split_part(new.email, '@', 1)),
    coalesce(nullif(btrim(new.raw_user_meta_data ->> 'focus_role'), ''), 'Full-Stack Developer')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_devvault on auth.users;
create trigger on_auth_user_created_devvault
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
revoke all on function public.handle_new_user() from public, anon, authenticated;

create table if not exists public.resources (
  id text primary key check (length(btrim(id)) between 1 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9]+([a-z0-9-]*[a-z0-9])?$'),
  title text not null check (length(btrim(title)) between 2 and 180),
  subtitle text not null default '',
  description text not null default '',
  category text not null check (category in ('roadmap','course-docs','handbook','github-repo','dev-tool','dsa')),
  language text not null default 'Multi-Language',
  languages text[] not null default '{}',
  level text not null default 'All Levels' check (level in ('All Levels','Beginner','Intermediate','Advanced')),
  format text not null default 'External Resource',
  url text,
  storage_path text,
  badge text not null default 'RESOURCE',
  metric text not null default 'Curated resource',
  tags text[] not null default '{}',
  highlights text[] not null default '{}',
  featured boolean not null default false,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint resources_has_source check (
    (url is not null and url ~ '^https?://') or storage_path is not null
  ),
  constraint resources_storage_path_unique unique (storage_path)
);

create index if not exists resources_published_category_idx
  on public.resources (category, updated_at desc) where status = 'published';
create index if not exists resources_published_language_idx
  on public.resources using gin (languages) where status = 'published';
create index if not exists resources_tags_idx on public.resources using gin (tags);
create index if not exists resources_title_trgm_idx on public.resources using gin (title extensions.gin_trgm_ops);
create index if not exists resources_search_idx on public.resources using gin (
  to_tsvector('english'::regconfig, coalesce(title,'') || ' ' || coalesce(subtitle,'') || ' ' || coalesce(description,''))
);

create or replace function public.search_published_resources(search_text text default null)
returns setof public.resources
language sql
stable
security invoker
set search_path = ''
as $$
  select r.*
  from public.resources r
  where r.status = 'published'
    and (
      nullif(btrim(search_text), '') is null
      or to_tsvector('english'::regconfig, coalesce(r.title,'') || ' ' || coalesce(r.subtitle,'') || ' ' || coalesce(r.description,''))
        @@ websearch_to_tsquery('english', search_text)
      or r.title ilike '%' || search_text || '%'
      or exists (
        select 1 from unnest(r.tags) as resource_tag
        where resource_tag ilike '%' || search_text || '%'
      )
    )
  order by r.featured desc, r.title;
$$;
revoke all on function public.search_published_resources(text) from public;
grant execute on function public.search_published_resources(text) to anon, authenticated;

create table if not exists public.saved_resources (
  user_id uuid not null references auth.users(id) on delete cascade,
  resource_id text not null references public.resources(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, resource_id)
);
create index if not exists saved_resources_resource_idx on public.saved_resources (resource_id);

create table if not exists public.roadmap_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  stage_id text not null check (length(btrim(stage_id)) between 1 and 120),
  completed_at timestamptz not null default now(),
  primary key (user_id, stage_id)
);

alter table public.profiles enable row level security;
alter table public.resources enable row level security;
alter table public.saved_resources enable row level security;
alter table public.roadmap_progress enable row level security;

grant select, insert, update on public.profiles to authenticated;
grant select on public.resources to anon, authenticated;
grant insert, update, delete on public.resources to authenticated;
grant select, insert, delete on public.saved_resources to authenticated;
grant select, insert, update, delete on public.roadmap_progress to authenticated;

drop policy if exists "Users read their profile" on public.profiles;
create policy "Users read their profile" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);
drop policy if exists "Users update their profile" on public.profiles;
create policy "Users update their profile" on public.profiles
  for update to authenticated using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "Published resources are readable" on public.resources;
create policy "Published resources are readable" on public.resources
  for select to anon, authenticated using (status = 'published' or (select private.is_admin()));
drop policy if exists "Admins create resources" on public.resources;
create policy "Admins create resources" on public.resources
  for insert to authenticated with check ((select private.is_admin()) and created_by = (select auth.uid()));
drop policy if exists "Admins update resources" on public.resources;
create policy "Admins update resources" on public.resources
  for update to authenticated using ((select private.is_admin()))
  with check ((select private.is_admin()));
drop policy if exists "Admins delete resources" on public.resources;
create policy "Admins delete resources" on public.resources
  for delete to authenticated using ((select private.is_admin()));

drop policy if exists "Users read own saved resources" on public.saved_resources;
create policy "Users read own saved resources" on public.saved_resources
  for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Users save published resources" on public.saved_resources;
create policy "Users save published resources" on public.saved_resources
  for insert to authenticated with check (
    (select auth.uid()) = user_id and exists (
      select 1 from public.resources r where r.id = resource_id and r.status = 'published'
    )
  );
drop policy if exists "Users remove own saved resources" on public.saved_resources;
create policy "Users remove own saved resources" on public.saved_resources
  for delete to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Users manage own roadmap progress" on public.roadmap_progress;
create policy "Users manage own roadmap progress" on public.roadmap_progress
  for all to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'devvault-resource-files',
  'devvault-resource-files',
  false,
  20971520,
  array['application/pdf','text/plain','text/markdown','image/png','image/jpeg','image/webp','application/zip']
)
on conflict (id) do nothing;

drop policy if exists "Admins upload resource files" on storage.objects;
create policy "Admins upload resource files" on storage.objects
  for insert to authenticated with check (bucket_id = 'devvault-resource-files' and (select private.is_admin()));
drop policy if exists "Admins update resource files" on storage.objects;
create policy "Admins update resource files" on storage.objects
  for update to authenticated using (bucket_id = 'devvault-resource-files' and (select private.is_admin()))
  with check (bucket_id = 'devvault-resource-files' and (select private.is_admin()));
drop policy if exists "Admins delete resource files" on storage.objects;
create policy "Admins delete resource files" on storage.objects
  for delete to authenticated using (bucket_id = 'devvault-resource-files' and (select private.is_admin()));
drop policy if exists "Published files are readable" on storage.objects;
create policy "Published files are readable" on storage.objects
  for select to anon, authenticated using (
    bucket_id = 'devvault-resource-files' and (
      (select private.is_admin()) or exists (
        select 1 from public.resources r
        where r.storage_path = name and r.status = 'published'
      )
    )
  );

