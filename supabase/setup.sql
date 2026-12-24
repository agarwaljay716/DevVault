-- 202612180001_devvault_backend.sql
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

-- 202612190001_books_library.sql
-- DevVault Books & PDFs library. Safe to run after the core backend migration.
create table if not exists public.book_categories (
  id text primary key check (id ~ '^[a-z0-9-]+$'),
  name text not null unique,
  sort_order integer not null default 0
);

insert into public.book_categories (id, name, sort_order) values
  ('c-programming','C Programming',1), ('cpp','C++',2), ('java','Java',3), ('python','Python',4),
  ('javascript','JavaScript',5), ('web-development','Web Development',6), ('data-structures-algorithms','Data Structures & Algorithms',7),
  ('database-management-systems','Database Management Systems',8), ('operating-systems','Operating Systems',9), ('computer-networks','Computer Networks',10),
  ('artificial-intelligence','Artificial Intelligence',11), ('machine-learning','Machine Learning',12), ('data-science','Data Science',13),
  ('mathematics','Mathematics',14), ('engineering-physics','Engineering Physics',15), ('digital-electronics','Digital Electronics',16),
  ('discrete-mathematics','Discrete Mathematics',17), ('iot-embedded-systems','IoT & Embedded Systems',18), ('cybersecurity','Cybersecurity',19),
  ('software-engineering','Software Engineering',20), ('cloud-computing','Cloud Computing',21), ('devops','DevOps',22),
  ('android-development','Android Development',23), ('computer-science-fundamentals','Computer Science Fundamentals',24), ('interview-preparation','Interview Preparation',25)
on conflict (id) do update set name = excluded.name, sort_order = excluded.sort_order;

create table if not exists public.books (
  id text primary key check (length(btrim(id)) between 1 and 140),
  title text not null check (length(btrim(title)) between 2 and 240),
  author text not null default 'See official source',
  description text not null default '',
  category_id text not null references public.book_categories(id),
  cover_image_url text,
  source_url text not null check (source_url ~ '^https?://'),
  file_url text,
  file_format text not null default 'HTML',
  language text not null default 'English',
  difficulty text not null default 'All Levels' check (difficulty in ('All Levels','Beginner','Intermediate','Advanced')),
  publisher text not null default 'Official source',
  licence text not null default 'See official source',
  file_size bigint check (file_size is null or (file_size >= 0 and file_size <= 20971520)),
  download_allowed boolean not null default false,
  table_of_contents text[] not null default '{}',
  is_featured boolean not null default false,
  is_published boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists books_published_category_idx on public.books (category_id, updated_at desc) where is_published;
create index if not exists books_published_featured_idx on public.books (is_featured desc, updated_at desc) where is_published;
create index if not exists books_language_idx on public.books (language) where is_published;
create index if not exists books_search_idx on public.books using gin (to_tsvector('english'::regconfig, coalesce(title,'') || ' ' || coalesce(author,'') || ' ' || coalesce(description,'')));

create or replace function public.search_published_books(search_text text default null)
returns setof public.books
language sql stable security invoker set search_path = ''
as $$
  select b.* from public.books b
  where b.is_published and (
    nullif(btrim(search_text), '') is null
    or to_tsvector('english'::regconfig, coalesce(b.title,'') || ' ' || coalesce(b.author,'') || ' ' || coalesce(b.description,'')) @@ websearch_to_tsquery('english', search_text)
    or b.title ilike '%' || search_text || '%' or b.author ilike '%' || search_text || '%'
  ) order by b.is_featured desc, b.updated_at desc, b.title;
$$;
revoke all on function public.search_published_books(text) from public;
grant execute on function public.search_published_books(text) to anon, authenticated;

alter table public.book_categories enable row level security;
alter table public.books enable row level security;
grant select on public.book_categories to anon, authenticated;
grant select on public.books to anon, authenticated;
grant insert, update, delete on public.books to authenticated;

drop policy if exists "Book categories are public" on public.book_categories;
create policy "Book categories are public" on public.book_categories for select to anon, authenticated using (true);
drop policy if exists "Published books are readable" on public.books;
create policy "Published books are readable" on public.books for select to anon, authenticated using (is_published or (select private.is_admin()));
drop policy if exists "Admins create books" on public.books;
create policy "Admins create books" on public.books for insert to authenticated with check ((select private.is_admin()) and created_by = (select auth.uid()));
drop policy if exists "Admins update books" on public.books;
create policy "Admins update books" on public.books for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
drop policy if exists "Admins delete books" on public.books;
create policy "Admins delete books" on public.books for delete to authenticated using ((select private.is_admin()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('devvault-book-files', 'devvault-book-files', false, 20971520, array['application/pdf','image/png','image/jpeg','image/webp'])
on conflict (id) do nothing;

drop policy if exists "Admins upload book files" on storage.objects;
create policy "Admins upload book files" on storage.objects for insert to authenticated with check (bucket_id = 'devvault-book-files' and (select private.is_admin()));
drop policy if exists "Admins update book files" on storage.objects;
create policy "Admins update book files" on storage.objects for update to authenticated using (bucket_id = 'devvault-book-files' and (select private.is_admin())) with check (bucket_id = 'devvault-book-files' and (select private.is_admin()));
drop policy if exists "Admins delete book files" on storage.objects;
create policy "Admins delete book files" on storage.objects for delete to authenticated using (bucket_id = 'devvault-book-files' and (select private.is_admin()));
drop policy if exists "Published books files are readable" on storage.objects;
create policy "Published books files are readable" on storage.objects for select to anon, authenticated using (bucket_id = 'devvault-book-files' and ((select private.is_admin()) or exists (select 1 from public.books b where (b.file_url = name or b.cover_image_url = name) and b.is_published)));

-- 202612200001_security_hardening.sql
-- Security hardening for the browser-only SPA.
-- Review this migration and run it in Supabase SQL Editor after the existing migrations.

-- Keep administrator ownership and audit fields server-controlled. RLS decides who may
-- write; these triggers prevent an authorized writer from mass-assigning ownership.
create or replace function public.protect_devvault_resource_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_table_name = 'resources' then
    if tg_op = 'UPDATE' then
      new.created_by := old.created_by;
      new.created_at := old.created_at;
    end if;
    if new.storage_path is not null and (new.storage_path like '/%' or new.storage_path like '%..%' or new.storage_path like '%//%') then
      raise exception 'Invalid storage path';
    end if;
  elsif tg_table_name = 'books' then
    if tg_op = 'UPDATE' then
      new.created_by := old.created_by;
      new.created_at := old.created_at;
    end if;
    if new.file_url is not null and (new.file_url like '/%' or new.file_url like '%..%' or new.file_url like '%//%') then
      raise exception 'Invalid book storage path';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists resources_security_fields on public.resources;
create trigger resources_security_fields
before insert or update on public.resources
for each row execute function public.protect_devvault_resource_fields();

drop trigger if exists books_security_fields on public.books;
create trigger books_security_fields
before insert or update on public.books
for each row execute function public.protect_devvault_resource_fields();

revoke all on function public.protect_devvault_resource_fields() from public, anon, authenticated;

-- Do not expose audit/ownership columns through the public RPC result. The application
-- only needs the curated catalog fields; administrators query their own table directly.
drop function if exists public.search_published_resources(text);
create or replace function public.search_published_resources(search_text text default null)
returns table (
  id text, title text, subtitle text, description text, category text,
  language text, languages text[], level text, format text, url text,
  storage_path text, badge text, metric text, tags text[], highlights text[], featured boolean, status text
)
language sql stable security invoker set search_path = ''
as $$
  select r.id, r.title, r.subtitle, r.description, r.category, r.language,
    r.languages, r.level, r.format, r.url, r.storage_path, r.badge, r.metric,
    r.tags, r.highlights, r.featured, r.status
  from public.resources r
  where r.status = 'published'
    and (nullif(btrim(search_text), '') is null
      or to_tsvector('english'::regconfig, coalesce(r.title,'') || ' ' || coalesce(r.subtitle,'') || ' ' || coalesce(r.description,'')) @@ websearch_to_tsquery('english', search_text)
      or r.title ilike '%' || search_text || '%'
      or exists (select 1 from unnest(r.tags) as resource_tag where resource_tag ilike '%' || search_text || '%'))
  order by r.featured desc, r.title;
$$;
revoke all on function public.search_published_resources(text) from public;
grant execute on function public.search_published_resources(text) to anon, authenticated;

-- RPC for public books omits creator and timestamps. Keep the existing RLS policies as
-- the authorization boundary for direct administrator table operations.
drop function if exists public.search_published_books(text);
create or replace function public.search_published_books(search_text text default null)
returns table (
  id text, title text, author text, description text, category_id text,
  cover_image_url text, source_url text, file_url text, file_format text,
  language text, difficulty text, publisher text, licence text, file_size bigint,
  download_allowed boolean, table_of_contents text[], is_featured boolean, is_published boolean
)
language sql stable security invoker set search_path = ''
as $$
  select b.id, b.title, b.author, b.description, b.category_id, b.cover_image_url,
    b.source_url, b.file_url, b.file_format, b.language, b.difficulty, b.publisher,
    b.licence, b.file_size, b.download_allowed, b.table_of_contents,
    b.is_featured, b.is_published
  from public.books b
  where b.is_published
    and (nullif(btrim(search_text), '') is null
      or to_tsvector('english'::regconfig, coalesce(b.title,'') || ' ' || coalesce(b.author,'') || ' ' || coalesce(b.description,'')) @@ websearch_to_tsquery('english', search_text)
      or b.title ilike '%' || search_text || '%' or b.author ilike '%' || search_text || '%')
  order by b.is_featured desc, b.updated_at desc, b.title;
$$;
revoke all on function public.search_published_books(text) from public;
grant execute on function public.search_published_books(text) to anon, authenticated;

-- 202612220001_google_oauth_profiles.sql
-- Google OAuth profile support.
-- Additive and backward compatible: existing email/password users keep working unchanged.
-- Review this file and back up the database before running it in the Supabase SQL Editor.

begin;

alter table public.profiles add column if not exists avatar_url text;
alter table public.profiles add column if not exists google_id text;

create unique index if not exists profiles_google_id_key
  on public.profiles (google_id)
  where google_id is not null;

-- Google profile data is server-controlled. Signed-in users may still edit their own
-- display fields, but cannot assign a google_id or avatar_url through the browser API.
revoke update on public.profiles from authenticated;
grant update (display_name, focus_role, avatar_color) on public.profiles to authenticated;

create table if not exists private.google_link_intents (
  user_id uuid primary key references auth.users(id) on delete cascade,
  expires_at timestamptz not null
);
revoke all on private.google_link_intents from public, anon, authenticated;

-- Store only the short-lived intent created by an authenticated user who explicitly
-- starts "Link Google". The identity trigger consumes it when Google returns.
create or replace function public.begin_google_link()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;
  insert into private.google_link_intents (user_id, expires_at)
  values ((select auth.uid()), now() + interval '5 minutes')
  on conflict (user_id) do update set expires_at = excluded.expires_at;
end;
$$;
revoke all on function public.begin_google_link() from public, anon;
grant execute on function public.begin_google_link() to authenticated;

create or replace function public.cancel_google_link()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    return;
  end if;
  delete from private.google_link_intents where user_id = (select auth.uid());
end;
$$;
revoke all on function public.cancel_google_link() from public, anon;
grant execute on function public.cancel_google_link() to authenticated;

-- New Google users get their name, avatar, and Google subject (sub) from verified
-- Google claims. Existing rows are untouched by this trigger.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, focus_role, avatar_url, google_id)
  values (
    new.id,
    coalesce(
      nullif(btrim(coalesce(new.raw_user_meta_data ->> 'name', new.raw_user_meta_data ->> 'full_name')), ''),
      split_part(coalesce(new.email, ''), '@', 1)
    ),
    coalesce(nullif(btrim(new.raw_user_meta_data ->> 'focus_role'), ''), 'Full-Stack Developer'),
    nullif(btrim(coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture')), ''),
    case
      when coalesce(new.raw_app_meta_data ->> 'provider', '') = 'google'
        then nullif(btrim(coalesce(new.raw_user_meta_data ->> 'sub', new.raw_user_meta_data ->> 'provider_id')), '')
      else null
    end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
revoke all on function public.handle_new_user() from public, anon, authenticated;

-- Capture the Google sub/avatar reliably from the identity row, and require existing
-- email/password accounts to link from an authenticated session (the intent row can
-- only be created by an authenticated user). This blocks passwordless auto-linking.
create or replace function public.handle_google_identity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  google_sub text;
  google_email text;
  google_verified boolean;
  google_name text;
  google_avatar text;
  account_email text;
  existing_google_id text;
  has_email_identity boolean;
  has_link_intent boolean;
begin
  if new.provider is distinct from 'google' then
    return new;
  end if;

  google_sub := nullif(btrim(coalesce(
    new.provider_id,
    new.identity_data ->> 'sub',
    new.identity_data ->> 'provider_id'
  )), '');
  if google_sub is null then
    raise exception 'Google identity is missing a subject identifier' using errcode = '23514';
  end if;

  google_email := lower(nullif(btrim(coalesce(new.identity_data ->> 'email', '')), ''));
  google_verified := lower(coalesce(new.identity_data ->> 'email_verified', 'false')) in ('true', 't', '1');
  google_name := nullif(btrim(coalesce(new.identity_data ->> 'name', new.identity_data ->> 'full_name')), '');
  google_avatar := nullif(btrim(coalesce(new.identity_data ->> 'avatar_url', new.identity_data ->> 'picture')), '');

  if not google_verified or google_email is null then
    raise exception 'Google account email must be verified before linking' using errcode = '23514';
  end if;

  select p.google_id into existing_google_id
  from public.profiles p
  where p.id = new.user_id;

  if existing_google_id is not null and existing_google_id <> google_sub then
    raise exception 'This DevVault account is already linked to a different Google account'
      using errcode = '23505';
  end if;

  select exists (
    select 1 from auth.identities i
    where i.user_id = new.user_id and i.provider = 'email'
  ) into has_email_identity;

  if existing_google_id is null and has_email_identity then
    select exists (
      select 1 from private.google_link_intents l
      where l.user_id = new.user_id and l.expires_at > now()
    ) into has_link_intent;

    if not has_link_intent then
      raise exception 'Existing email accounts must sign in with their password before linking Google'
        using errcode = '42501';
    end if;
  end if;

  select lower(nullif(btrim(coalesce(u.email, '')), '')) into account_email
  from auth.users u
  where u.id = new.user_id;

  if account_email is null then
    raise exception 'DevVault account is missing an email address' using errcode = '23514';
  end if;

  delete from private.google_link_intents where user_id = new.user_id;

  insert into public.profiles (id, display_name, avatar_url, google_id)
  values (
    new.user_id,
    coalesce(google_name, split_part(account_email, '@', 1)),
    google_avatar,
    google_sub
  )
  on conflict (id) do update
    set google_id = excluded.google_id,
        avatar_url = coalesce(public.profiles.avatar_url, excluded.avatar_url),
        display_name = coalesce(nullif(btrim(public.profiles.display_name), ''), excluded.display_name),
        updated_at = now()
    where public.profiles.google_id is null or public.profiles.google_id = excluded.google_id;

  return new;
end;
$$;
revoke all on function public.handle_google_identity() from public, anon, authenticated;

drop trigger if exists on_auth_identity_google_devvault on auth.identities;
create trigger on_auth_identity_google_devvault
  after insert or update of identity_data, provider_id on auth.identities
  for each row execute function public.handle_google_identity();

commit;

-- 202612220002_google_auto_link.sql
-- Allow verified Google sign-in to link automatically to an existing same-email
-- DevVault account. Replaces the manual link-intent flow from
-- 202612220001_google_oauth_profiles.sql.

begin;

create or replace function public.handle_google_identity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  google_sub text;
  google_email text;
  google_verified boolean;
  google_name text;
  google_avatar text;
  account_email text;
  email_account_confirmed boolean;
  existing_google_id text;
  existing_identity_sub text;
begin
  if new.provider is distinct from 'google' then
    return new;
  end if;

  google_sub := nullif(btrim(coalesce(
    new.provider_id,
    new.identity_data ->> 'sub',
    new.identity_data ->> 'provider_id'
  )), '');
  if google_sub is null then
    raise exception 'Google identity is missing a subject identifier' using errcode = '23514';
  end if;

  google_email := lower(nullif(btrim(coalesce(new.identity_data ->> 'email', '')), ''));
  google_verified := lower(coalesce(new.identity_data ->> 'email_verified', 'false')) in ('true', 't', '1');
  google_name := nullif(btrim(coalesce(new.identity_data ->> 'name', new.identity_data ->> 'full_name')), '');
  google_avatar := nullif(btrim(coalesce(new.identity_data ->> 'avatar_url', new.identity_data ->> 'picture')), '');

  if not google_verified or google_email is null then
    raise exception 'Google account email must be verified before signing in' using errcode = '23514';
  end if;

  select lower(nullif(btrim(coalesce(u.email, '')), '')),
         u.email_confirmed_at is not null
  into account_email, email_account_confirmed
  from auth.users u
  where u.id = new.user_id;

  if account_email is null then
    raise exception 'DevVault account is missing an email address' using errcode = '23514';
  end if;

  if google_email <> account_email then
    raise exception 'Google account email does not match the DevVault account email' using errcode = '23514';
  end if;

  select p.google_id into existing_google_id
  from public.profiles p
  where p.id = new.user_id;

  if existing_google_id is not null and existing_google_id <> google_sub then
    raise exception 'This DevVault account is already linked to a different Google account'
      using errcode = '23505';
  end if;

  select i.provider_id into existing_identity_sub
  from auth.identities i
  where i.user_id = new.user_id
    and i.provider = 'google'
    and i.id <> new.id
  limit 1;

  if existing_identity_sub is not null and existing_identity_sub <> google_sub then
    raise exception 'This DevVault account is already linked to a different Google account'
      using errcode = '23505';
  end if;

  -- A verified Google identity proves ownership of the email. If the existing
  -- account's email was never confirmed, revoke any lingering password credentials
  -- so an unconfirmed password signup cannot retain access after Google succeeds.
  if existing_google_id is null and not email_account_confirmed then
    delete from auth.identities i
    where i.user_id = new.user_id and i.provider = 'email';

    update auth.users u
    set encrypted_password = null,
        email_confirmed_at = coalesce(u.email_confirmed_at, now())
    where u.id = new.user_id;
  end if;

  insert into public.profiles (id, display_name, avatar_url, google_id)
  values (
    new.user_id,
    coalesce(google_name, split_part(account_email, '@', 1)),
    google_avatar,
    google_sub
  )
  on conflict (id) do update
    set google_id = excluded.google_id,
        avatar_url = coalesce(public.profiles.avatar_url, excluded.avatar_url),
        display_name = coalesce(nullif(btrim(public.profiles.display_name), ''), excluded.display_name),
        updated_at = now()
    where public.profiles.google_id is null or public.profiles.google_id = excluded.google_id;

  return new;
end;
$$;
revoke all on function public.handle_google_identity() from public, anon, authenticated;

drop function if exists public.cancel_google_link();
drop function if exists public.begin_google_link();
drop table if exists private.google_link_intents;

commit;

-- 202612230001_phase1_data_model.sql
-- Phase 1: unified catalog, roadmap data, bookmarks, flags, tags, roadmap views, and teams.
-- Additive where possible. Review and back up the database before applying to an existing project.
-- Fresh projects can run this as part of supabase/setup.sql.

begin;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
do $$ begin
  create type public.user_role as enum ('USER', 'ADMIN');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.resource_type as enum ('REPO', 'BOOK', 'ROADMAP', 'TOOL', 'DOC');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.difficulty_level as enum ('BEGINNER', 'INTERMEDIATE', 'ADVANCED');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.resource_format as enum ('PDF', 'WEB', 'INTERACTIVE', 'VIDEO');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.flag_reason as enum ('BROKEN_LINK', 'SPAM', 'INAPPROPRIATE', 'OUTDATED', 'OTHER');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.flag_status as enum ('OPEN', 'REVIEWING', 'RESOLVED', 'DISMISSED');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.team_role as enum ('OWNER', 'MEMBER');
exception when duplicate_object then null; end $$;

-- Existing search functions reference columns/tables that are being changed.
drop function if exists public.search_published_resources(text);
drop function if exists public.search_published_resources(text, text, text, text, text[], text, integer, integer);
drop function if exists public.search_published_books(text);

-- ---------------------------------------------------------------------------
-- Profiles, roles, and a safe public.users projection (never password hashes)
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists role public.user_role not null default 'USER';

update public.profiles p
set role = 'ADMIN'::public.user_role
from auth.users u
where u.id = p.id
  and exists (
    select 1
    from private.admin_email_allowlist allowlist
    where allowlist.email = lower(coalesce(u.email, ''))
  );

-- Role is server-controlled. Users may only update their display fields.
revoke update on public.profiles from authenticated;
grant update (display_name, focus_role, avatar_color) on public.profiles to authenticated;

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles profile
    where profile.id = (select auth.uid())
      and profile.role = 'ADMIN'
  ) or exists (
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

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, focus_role, avatar_url, google_id, role)
  values (
    new.id,
    coalesce(
      nullif(btrim(coalesce(new.raw_user_meta_data ->> 'name', new.raw_user_meta_data ->> 'full_name')), ''),
      split_part(coalesce(new.email, ''), '@', 1)
    ),
    coalesce(nullif(btrim(new.raw_user_meta_data ->> 'focus_role'), ''), 'Full-Stack Developer'),
    nullif(btrim(coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture')), ''),
    case
      when coalesce(new.raw_app_meta_data ->> 'provider', '') = 'google'
        then nullif(btrim(coalesce(new.raw_user_meta_data ->> 'sub', new.raw_user_meta_data ->> 'provider_id')), '')
      else null
    end,
    case
      when exists (
        select 1
        from private.admin_email_allowlist allowlist
        where allowlist.email = lower(coalesce(new.email, ''))
      ) then 'ADMIN'::public.user_role
      else 'USER'::public.user_role
    end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
revoke all on function public.handle_new_user() from public, anon, authenticated;

create or replace view public.users
with (security_barrier = true)
as
select
  p.id,
  u.email,
  p.role,
  p.display_name,
  p.focus_role,
  p.avatar_url,
  p.google_id,
  p.created_at,
  p.updated_at
from public.profiles p
join auth.users u on u.id = p.id
where p.id = (select auth.uid())
   or (select private.is_admin());

revoke all on public.users from public, anon, authenticated;
grant select on public.users to authenticated;
comment on view public.users is 'Safe user projection for the signed-in user and administrators. Never includes auth.users.encrypted_password.';

-- ---------------------------------------------------------------------------
-- Resources: canonical type/difficulty/format fields + book unification
-- ---------------------------------------------------------------------------
do $$ begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'resources' and column_name = 'featured'
  ) then
    alter table public.resources rename column featured to is_featured;
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'resources' and column_name = 'format'
  ) and not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'resources' and column_name = 'format_label'
  ) then
    alter table public.resources rename column format to format_label;
  end if;
end $$;

alter table public.resources
  add column if not exists format_label text not null default 'External Resource',
  add column if not exists type public.resource_type not null default 'DOC',
  add column if not exists difficulty public.difficulty_level,
  add column if not exists format public.resource_format,
  add column if not exists author text,
  add column if not exists stars integer,
  add column if not exists last_updated date,
  add column if not exists normalized_url text generated always as (
    lower(rtrim(btrim(url), '/'))
  ) stored;

do $$ begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'resources_stars_nonnegative' and conrelid = 'public.resources'::regclass
  ) then
    alter table public.resources
      add constraint resources_stars_nonnegative check (stars is null or stars >= 0);
  end if;
end $$;

update public.resources
set type = case category
  when 'roadmap' then 'ROADMAP'::public.resource_type
  when 'github-repo' then 'REPO'::public.resource_type
  when 'dev-tool' then 'TOOL'::public.resource_type
  else 'DOC'::public.resource_type
end
where type = 'DOC'::public.resource_type
  and category in ('roadmap', 'github-repo', 'dev-tool');

-- Existing PDF rows were stored twice (resources + books). Mark the resource rows as BOOK
-- before the legacy books table is folded into book_details.
update public.resources r
set type = 'BOOK'::public.resource_type
where r.category = 'handbook'
  and (
    exists (select 1 from public.books b where b.id = r.id)
    or (
      r.url is not null
      and exists (
        select 1 from public.books b
        where b.source_url is not null
          and lower(rtrim(btrim(b.source_url), '/')) = lower(rtrim(btrim(r.url), '/'))
      )
    )
  );

-- Preserve any admin-created books that do not yet have a unified resource row.
insert into public.resources (
  id, slug, title, subtitle, description, category, type, language, languages,
  level, difficulty, format, format_label, url, badge, metric, tags, highlights,
  author, stars, last_updated, is_featured, status, created_by, created_at, updated_at
)
select
  b.id,
  trim(both '-' from left(regexp_replace(lower('book-' || b.id), '[^a-z0-9]+', '-', 'g'), 100))
    || '-' || substr(md5(b.id), 1, 8),
  b.title,
  '',
  b.description,
  'handbook',
  'BOOK'::public.resource_type,
  b.language,
  array[b.language],
  b.difficulty,
  case b.difficulty
    when 'Beginner' then 'BEGINNER'::public.difficulty_level
    when 'Intermediate' then 'INTERMEDIATE'::public.difficulty_level
    when 'Advanced' then 'ADVANCED'::public.difficulty_level
    else null
  end,
  case when lower(b.file_format) like '%pdf%' then 'PDF'::public.resource_format else 'WEB'::public.resource_format end,
  b.file_format,
  b.source_url,
  'BOOK',
  case when b.file_size is null then 'Free access' else round(b.file_size / 1048576.0, 1)::text || ' MB' end,
  array['Books & PDFs', b.category_id, b.publisher],
  array[
    'Free access from the official source',
    b.licence,
    case when b.download_allowed then 'Download permitted' else 'Read online' end
  ],
  case when lower(btrim(b.author)) in ('', 'see official source') then null else btrim(b.author) end,
  null,
  null,
  b.is_featured,
  case when b.is_published then 'published' else 'draft' end,
  b.created_by,
  b.created_at,
  b.updated_at
from public.books b
where not exists (select 1 from public.resources r where r.id = b.id);

update public.resources r
set author = case
  when lower(btrim(b.author)) in ('', 'see official source') then null
  else btrim(b.author)
end
from public.books b
where b.id = r.id
  and r.author is null;

update public.resources
set difficulty = case level
  when 'Beginner' then 'BEGINNER'::public.difficulty_level
  when 'Intermediate' then 'INTERMEDIATE'::public.difficulty_level
  when 'Advanced' then 'ADVANCED'::public.difficulty_level
  else null
end
where difficulty is null;

update public.resources
set format = case
  when type = 'BOOK'::public.resource_type or lower(format_label) like '%pdf%' then 'PDF'::public.resource_format
  when lower(format_label) like '%youtube%' or lower(format_label) like '%video%' then 'VIDEO'::public.resource_format
  when lower(format_label) ~ '(interactive|playground|practice|visualizer|web editor|visual| lab|sandbox)' then 'INTERACTIVE'::public.resource_format
  else 'WEB'::public.resource_format
end
where format is null;

-- ---------------------------------------------------------------------------
-- Book details (unified resources with type = BOOK)
-- ---------------------------------------------------------------------------
create table if not exists public.book_details (
  id text primary key references public.resources(id) on delete cascade,
  category_id text not null references public.book_categories(id),
  cover_image_url text,
  source_url text not null check (source_url ~ '^https?://'),
  file_url text,
  file_format text not null default 'PDF',
  publisher text not null default 'Official source',
  licence text not null default 'See official source',
  file_size bigint check (file_size is null or (file_size >= 0 and file_size <= 20971520)),
  download_allowed boolean not null default false,
  table_of_contents text[] not null default '{}',
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists book_details_category_idx on public.book_details (category_id);
create index if not exists book_details_search_idx on public.book_details using gin (
  to_tsvector('english'::regconfig, coalesce(publisher, '') || ' ' || coalesce(licence, ''))
);

insert into public.book_details (
  id, category_id, cover_image_url, source_url, file_url, file_format,
  publisher, licence, file_size, download_allowed, table_of_contents,
  created_by, created_at, updated_at
)
select
  b.id, b.category_id, b.cover_image_url, b.source_url, b.file_url, b.file_format,
  b.publisher, b.licence, b.file_size, b.download_allowed, b.table_of_contents,
  b.created_by, b.created_at, b.updated_at
from public.books b
on conflict (id) do nothing;

-- The legacy books table and its storage policy are replaced by book_details + resources.
drop policy if exists "Published books files are readable" on storage.objects;
drop policy if exists "Admins upload book files" on storage.objects;
drop policy if exists "Admins update book files" on storage.objects;
drop policy if exists "Admins delete book files" on storage.objects;
drop table if exists public.books;

-- Keep administrator ownership/audit fields server-controlled for both resources and book details.
create or replace function public.protect_devvault_resource_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_table_name = 'resources' then
    if tg_op = 'UPDATE' then
      new.created_by := old.created_by;
      new.created_at := old.created_at;
    end if;
    if new.storage_path is not null and (new.storage_path like '/%' or new.storage_path like '%..%' or new.storage_path like '%//%') then
      raise exception 'Invalid storage path';
    end if;
  elsif tg_table_name in ('books', 'book_details') then
    if tg_op = 'UPDATE' then
      new.created_by := old.created_by;
      new.created_at := old.created_at;
    end if;
    if new.file_url is not null and (new.file_url like '/%' or new.file_url like '%..%' or new.file_url like '%//%') then
      raise exception 'Invalid book storage path';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function public.protect_devvault_resource_fields() from public, anon, authenticated;

drop trigger if exists book_details_security_fields on public.book_details;
create trigger book_details_security_fields
before insert or update on public.book_details
for each row execute function public.protect_devvault_resource_fields();

alter table public.book_details enable row level security;

grant select on public.book_details to anon, authenticated;
grant insert, update, delete on public.book_details to authenticated;

drop policy if exists "Published book details are readable" on public.book_details;
create policy "Published book details are readable" on public.book_details
  for select to anon, authenticated using (
    exists (
      select 1 from public.resources r
      where r.id = book_details.id and r.status = 'published'
    )
    or (select private.is_admin())
  );
drop policy if exists "Admins create book details" on public.book_details;
create policy "Admins create book details" on public.book_details
  for insert to authenticated with check ((select private.is_admin()) and created_by = (select auth.uid()));
drop policy if exists "Admins update book details" on public.book_details;
create policy "Admins update book details" on public.book_details
  for update to authenticated using ((select private.is_admin()))
  with check ((select private.is_admin()));
drop policy if exists "Admins delete book details" on public.book_details;
create policy "Admins delete book details" on public.book_details
  for delete to authenticated using ((select private.is_admin()));

drop policy if exists "Published books files are readable" on storage.objects;
create policy "Published books files are readable" on storage.objects
  for select to anon, authenticated using (
    bucket_id = 'devvault-book-files' and (
      (select private.is_admin()) or exists (
        select 1
        from public.book_details bd
        join public.resources r on r.id = bd.id
        where (bd.file_url = name or bd.cover_image_url = name)
          and r.status = 'published'
      )
    )
  );
drop policy if exists "Admins upload book files" on storage.objects;
create policy "Admins upload book files" on storage.objects
  for insert to authenticated with check (bucket_id = 'devvault-book-files' and (select private.is_admin()));
drop policy if exists "Admins update book files" on storage.objects;
create policy "Admins update book files" on storage.objects
  for update to authenticated using (bucket_id = 'devvault-book-files' and (select private.is_admin()))
  with check (bucket_id = 'devvault-book-files' and (select private.is_admin()));
drop policy if exists "Admins delete book files" on storage.objects;
create policy "Admins delete book files" on storage.objects
  for delete to authenticated using (bucket_id = 'devvault-book-files' and (select private.is_admin()));

-- ---------------------------------------------------------------------------
-- Resource aliases + deduplication
-- ---------------------------------------------------------------------------
create table if not exists public.resource_aliases (
  alias_id text primary key check (length(btrim(alias_id)) between 1 and 120),
  resource_id text not null references public.resources(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists resource_aliases_resource_idx on public.resource_aliases (resource_id);

alter table public.resource_aliases enable row level security;
grant select on public.resource_aliases to anon, authenticated;
grant insert, update, delete on public.resource_aliases to authenticated;

drop policy if exists "Resource aliases are public" on public.resource_aliases;
create policy "Resource aliases are public" on public.resource_aliases
  for select to anon, authenticated using (true);
drop policy if exists "Admins manage resource aliases" on public.resource_aliases;
create policy "Admins manage resource aliases" on public.resource_aliases
  for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

-- Known duplicate IDs from the curated catalog. Insert only when the canonical row exists,
-- so this migration remains safe when it runs before the seed on a fresh project.
insert into public.resource_aliases (alias_id, resource_id)
select v.alias_id, v.resource_id
from (values
  ('res-learn-roadmap-sh', 'res-roadmap-sh'),
  ('res-extra-fullstack-open', 'res-fullstack-open'),
  ('res-learn-c', 'res-cs50'),
  ('res-extra-learn-html-css', 'res-web-dev'),
  ('res-extra-fastai-course', 'res-fastai'),
  ('res-extra-rust-book', 'res-rust-book'),
  ('res-extra-javascript-info', 'res-js-info'),
  ('res-extra-ostep', 'res-ostep'),
  ('res-extra-git-book', 'res-pro-git'),
  ('res-extra-eloquent-javascript', 'res-eloquent-js'),
  ('res-learn-free-programming-books', 'res-free-books'),
  ('res-dsa-mit-youtube', 'res-dsa-mit-6006')
) as v(alias_id, resource_id)
join public.resources r on r.id = v.resource_id
on conflict (alias_id) do update set resource_id = excluded.resource_id;

create or replace function public.canonicalize_bookmark_resource()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  canonical_id text;
begin
  select a.resource_id into canonical_id
  from public.resource_aliases a
  where a.alias_id = new.resource_id;

  if canonical_id is not null then
    new.resource_id := canonical_id;
  end if;
  return new;
end;
$$;
revoke all on function public.canonicalize_bookmark_resource() from public, anon, authenticated;

-- Move existing bookmarks from duplicate IDs to their canonical rows, then remove duplicates.
insert into public.saved_resources (user_id, resource_id, created_at)
select s.user_id, a.resource_id, s.created_at
from public.saved_resources s
join public.resource_aliases a on a.alias_id = s.resource_id
on conflict (user_id, resource_id) do nothing;

delete from public.saved_resources s
using public.resource_aliases a
where s.resource_id = a.alias_id;

delete from public.resources r
using public.resource_aliases a
where r.id = a.alias_id;

do $$ begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'resources_type_normalized_url_key' and conrelid = 'public.resources'::regclass
  ) then
    alter table public.resources
      add constraint resources_type_normalized_url_key unique (type, normalized_url);
  end if;
end $$;

drop trigger if exists saved_resources_canonicalize on public.saved_resources;
create trigger saved_resources_canonicalize
before insert or update of resource_id on public.saved_resources
for each row execute function public.canonicalize_bookmark_resource();

-- ---------------------------------------------------------------------------
-- Updated public search RPCs
-- ---------------------------------------------------------------------------
create or replace function public.search_published_resources(
  search_text text default null,
  type_filter text default null,
  difficulty_filter text default null,
  format_filter text default null,
  tag_filters text[] default '{}',
  sort_by text default 'relevance',
  page_number integer default 1,
  page_size integer default 24
)
returns table (
  id text, title text, subtitle text, description text, category text,
  type text, language text, languages text[], level text, difficulty text,
  format text, format_label text, url text, storage_path text, badge text,
  metric text, tags text[], highlights text[], author text, stars integer,
  last_updated date, is_featured boolean, status text, total_count bigint
)
language sql stable security invoker set search_path = ''
as $$
  with alias_map(alias, replacement) as (
    values
      ('ts', 'typescript'),
      ('js', 'javascript'),
      ('jsx', 'react javascript'),
      ('k8s', 'kubernetes'),
      ('db', 'database'),
      ('dsa', 'data structures algorithms'),
      ('be', 'backend')
  ),
  expanded_query as (
    select nullif(string_agg(coalesce(alias_map.replacement, token), ' '), '') as query
    from regexp_split_to_table(lower(btrim(coalesce(search_text, ''))), '\s+') as token
    left join alias_map on alias_map.alias = token
  ),
  matched as (
    select
      r.*,
      count(*) over () as matched_count,
      case
        when nullif(btrim(search_text), '') is null then 0::real
        else greatest(
          ts_rank(
            to_tsvector('english'::regconfig, coalesce(r.title,'') || ' ' || coalesce(r.subtitle,'') || ' ' || coalesce(r.description,'') || ' ' || array_to_string(r.tags, ' ')),
            plainto_tsquery('english'::regconfig, expanded_query.query)
          ),
          extensions.similarity(lower(r.title || ' ' || coalesce(r.author, '')), lower(search_text))
        )
      end as relevance
    from public.resources r
    cross join expanded_query
    where r.status = 'published'
      and (nullif(btrim(type_filter), '') is null or r.type::text = upper(btrim(type_filter)))
      and (nullif(btrim(difficulty_filter), '') is null or r.difficulty::text = upper(btrim(difficulty_filter)))
      and (nullif(btrim(format_filter), '') is null or r.format::text = upper(btrim(format_filter)))
      and (coalesce(cardinality(tag_filters), 0) = 0 or r.tags && tag_filters)
      and (
        nullif(btrim(search_text), '') is null
        or to_tsvector('english'::regconfig, coalesce(r.title,'') || ' ' || coalesce(r.subtitle,'') || ' ' || coalesce(r.description,'') || ' ' || array_to_string(r.tags, ' '))
          @@ plainto_tsquery('english'::regconfig, expanded_query.query)
        or lower(r.title || ' ' || coalesce(r.author, '') || ' ' || array_to_string(r.tags, ' ')) like '%' || lower(search_text) || '%'
        or extensions.similarity(lower(r.title || ' ' || coalesce(r.author, '') || ' ' || array_to_string(r.tags, ' ')), lower(search_text)) >= 0.22
      )
  )
  select
    r.id, r.title, r.subtitle, r.description, r.category,
    r.type::text, r.language, r.languages, r.level, r.difficulty::text,
    r.format::text, r.format_label, r.url, r.storage_path, r.badge,
    r.metric, r.tags, r.highlights, r.author, r.stars,
    r.last_updated, r.is_featured, r.status, r.matched_count
  from matched r
  order by
    case when lower(coalesce(sort_by, 'relevance')) = 'relevance' then r.relevance end desc nulls last,
    case when lower(coalesce(sort_by, 'relevance')) = 'stars' then r.stars end desc nulls last,
    case when lower(coalesce(sort_by, 'relevance')) = 'lastupdated' then r.last_updated end desc nulls last,
    r.is_featured desc,
    r.title
  offset greatest(coalesce(page_number, 1) - 1, 0) * least(greatest(coalesce(page_size, 24), 1), 100)
  limit least(greatest(coalesce(page_size, 24), 1), 100);
$$;
revoke all on function public.search_published_resources(text, text, text, text, text[], text, integer, integer) from public;
grant execute on function public.search_published_resources(text, text, text, text, text[], text, integer, integer) to anon, authenticated;

create or replace function public.search_published_books(search_text text default null)
returns table (
  id text, title text, author text, description text, category_id text,
  cover_image_url text, source_url text, file_url text, file_format text,
  language text, difficulty text, publisher text, licence text, file_size bigint,
  download_allowed boolean, table_of_contents text[], is_featured boolean, is_published boolean
)
language sql stable security invoker set search_path = ''
as $$
  select
    r.id, r.title,
    coalesce(nullif(btrim(r.author), ''), 'See official source'),
    r.description, bd.category_id, bd.cover_image_url, bd.source_url, bd.file_url,
    bd.file_format, r.language,
    case r.difficulty
      when 'BEGINNER' then 'Beginner'
      when 'INTERMEDIATE' then 'Intermediate'
      when 'ADVANCED' then 'Advanced'
      else 'All Levels'
    end,
    bd.publisher, bd.licence, bd.file_size, bd.download_allowed, bd.table_of_contents,
    r.is_featured, true
  from public.resources r
  join public.book_details bd on bd.id = r.id
  where r.type = 'BOOK'::public.resource_type
    and r.status = 'published'
    and (
      nullif(btrim(search_text), '') is null
      or to_tsvector('english'::regconfig, coalesce(r.title,'') || ' ' || coalesce(r.author,'') || ' ' || coalesce(r.description,'')) @@ websearch_to_tsquery('english', search_text)
      or r.title ilike '%' || search_text || '%'
      or coalesce(r.author, '') ilike '%' || search_text || '%'
      or exists (select 1 from unnest(r.tags) as resource_tag where resource_tag ilike '%' || search_text || '%')
    )
  order by r.is_featured desc, r.updated_at desc, r.title;
$$;
revoke all on function public.search_published_books(text) from public;
grant execute on function public.search_published_books(text) to anon, authenticated;

-- Bookmarks view over the existing saved_resources table (RLS stays on the table).
drop view if exists public.bookmarks;
create view public.bookmarks
with (security_invoker = true)
as
select user_id, resource_id, created_at
from public.saved_resources;

revoke all on public.bookmarks from public, anon, authenticated;
grant select, insert, delete on public.bookmarks to authenticated;

-- ---------------------------------------------------------------------------
-- Roadmaps, stages, and recommended resources
-- ---------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function public.touch_updated_at() from public, anon, authenticated;

create table if not exists public.roadmaps (
  id text primary key check (length(btrim(id)) between 1 and 120),
  name text not null check (length(btrim(name)) between 2 and 180),
  tagline text not null default '',
  level_range text not null default '',
  total_hours numeric(6, 1),
  total_hours_label text not null default '',
  badge_color text not null default 'bg-vault-blue',
  gradient_class text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.roadmap_stages (
  id text primary key check (length(btrim(id)) between 1 and 120),
  roadmap_id text not null references public.roadmaps(id) on delete cascade,
  step_number integer not null check (step_number > 0),
  title text not null check (length(btrim(title)) between 2 and 240),
  summary text not null default '',
  estimated_hours numeric(6, 1),
  estimated_hours_label text not null default '',
  topics text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (roadmap_id, step_number)
);
create index if not exists roadmap_stages_roadmap_idx on public.roadmap_stages (roadmap_id, step_number);

create table if not exists public.roadmap_stage_resources (
  id uuid primary key default gen_random_uuid(),
  stage_id text not null references public.roadmap_stages(id) on delete cascade,
  resource_id text references public.resources(id) on delete set null,
  title text not null,
  type text not null default '',
  url text not null check (url ~ '^https?://'),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (stage_id, url)
);
create index if not exists roadmap_stage_resources_stage_idx on public.roadmap_stage_resources (stage_id, sort_order);
create index if not exists roadmap_stage_resources_resource_idx on public.roadmap_stage_resources (resource_id);

drop trigger if exists roadmaps_updated_at on public.roadmaps;
create trigger roadmaps_updated_at before update on public.roadmaps
for each row execute function public.touch_updated_at();
drop trigger if exists roadmap_stages_updated_at on public.roadmap_stages;
create trigger roadmap_stages_updated_at before update on public.roadmap_stages
for each row execute function public.touch_updated_at();

alter table public.roadmaps enable row level security;
alter table public.roadmap_stages enable row level security;
alter table public.roadmap_stage_resources enable row level security;

grant select on public.roadmaps, public.roadmap_stages, public.roadmap_stage_resources to anon, authenticated;
grant insert, update, delete on public.roadmaps, public.roadmap_stages, public.roadmap_stage_resources to authenticated;

drop policy if exists "Roadmaps are public" on public.roadmaps;
create policy "Roadmaps are public" on public.roadmaps
  for select to anon, authenticated using (true);
drop policy if exists "Admins manage roadmaps" on public.roadmaps;
create policy "Admins manage roadmaps" on public.roadmaps
  for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

drop policy if exists "Roadmap stages are public" on public.roadmap_stages;
create policy "Roadmap stages are public" on public.roadmap_stages
  for select to anon, authenticated using (true);
drop policy if exists "Admins manage roadmap stages" on public.roadmap_stages;
create policy "Admins manage roadmap stages" on public.roadmap_stages
  for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

drop policy if exists "Roadmap stage resources are public" on public.roadmap_stage_resources;
create policy "Roadmap stage resources are public" on public.roadmap_stage_resources
  for select to anon, authenticated using (true);
drop policy if exists "Admins manage roadmap stage resources" on public.roadmap_stage_resources;
create policy "Admins manage roadmap stage resources" on public.roadmap_stage_resources
  for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

alter table public.roadmap_progress
  add column if not exists is_completed boolean not null default true,
  add column if not exists updated_at timestamptz not null default now();

alter table public.roadmap_progress
  drop constraint if exists roadmap_progress_stage_id_fkey;
alter table public.roadmap_progress
  add constraint roadmap_progress_stage_id_fkey
  foreign key (stage_id) references public.roadmap_stages(id) on delete cascade not valid;

create index if not exists roadmap_progress_stage_idx on public.roadmap_progress (stage_id);

drop trigger if exists roadmap_progress_updated_at on public.roadmap_progress;
create trigger roadmap_progress_updated_at before update on public.roadmap_progress
for each row execute function public.touch_updated_at();

create or replace function public.set_roadmap_stage_progress(target_stage_id text, completed boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_roadmap_id text;
  target_position integer;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required';
  end if;

  select stage.roadmap_id, stage.step_number
  into target_roadmap_id, target_position
  from public.roadmap_stages stage
  where stage.id = target_stage_id;

  if target_roadmap_id is null then
    raise exception 'Unknown roadmap stage';
  end if;

  if completed and exists (
    select 1
    from public.roadmap_stages previous_stage
    where previous_stage.roadmap_id = target_roadmap_id
      and previous_stage.step_number < target_position
      and not exists (
        select 1
        from public.roadmap_progress progress
        where progress.user_id = (select auth.uid())
          and progress.stage_id = previous_stage.id
          and progress.is_completed
      )
  ) then
    raise exception 'Complete the previous roadmap stage first';
  end if;

  if completed then
    insert into public.roadmap_progress (user_id, stage_id, is_completed, completed_at, updated_at)
    values ((select auth.uid()), target_stage_id, true, now(), now())
    on conflict (user_id, stage_id) do update
      set is_completed = true, completed_at = now(), updated_at = now();
  else
    delete from public.roadmap_progress
    where user_id = (select auth.uid()) and stage_id = target_stage_id;
  end if;
end;
$$;
revoke all on function public.set_roadmap_stage_progress(text, boolean) from public, anon;
grant execute on function public.set_roadmap_stage_progress(text, boolean) to authenticated;

-- ---------------------------------------------------------------------------
-- Flags (reports)
-- ---------------------------------------------------------------------------
create table if not exists public.flags (
  id uuid primary key default gen_random_uuid(),
  resource_id text not null references public.resources(id) on delete cascade,
  reported_by uuid references auth.users(id) on delete set null,
  reason public.flag_reason not null,
  details text not null default '' check (char_length(details) <= 1000),
  status public.flag_status not null default 'OPEN',
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists flags_status_created_idx on public.flags (status, created_at desc);
create index if not exists flags_resource_idx on public.flags (resource_id);
create unique index if not exists flags_reported_resource_unique
  on public.flags (reported_by, resource_id)
  where reported_by is not null;

drop trigger if exists flags_updated_at on public.flags;
create trigger flags_updated_at before update on public.flags
for each row execute function public.touch_updated_at();
drop trigger if exists flags_canonicalize on public.flags;
create trigger flags_canonicalize
before insert or update of resource_id on public.flags
for each row execute function public.canonicalize_bookmark_resource();

alter table public.flags enable row level security;
grant select, insert, update, delete on public.flags to authenticated;

drop policy if exists "Users read own flags" on public.flags;
create policy "Users read own flags" on public.flags
  for select to authenticated using (
    reported_by = (select auth.uid()) or (select private.is_admin())
  );
drop policy if exists "Users create flags" on public.flags;
create policy "Users create flags" on public.flags
  for insert to authenticated with check (
    reported_by = (select auth.uid())
    and status = 'OPEN'::public.flag_status
    and reviewed_by is null
    and reviewed_at is null
  );
drop policy if exists "Admins review flags" on public.flags;
create policy "Admins review flags" on public.flags
  for update to authenticated using ((select private.is_admin()))
  with check ((select private.is_admin()));
drop policy if exists "Admins delete flags" on public.flags;
create policy "Admins delete flags" on public.flags
  for delete to authenticated using ((select private.is_admin()));

-- ---------------------------------------------------------------------------
-- User-defined tags on bookmarks
-- ---------------------------------------------------------------------------
create table if not exists public.saved_tags (
  user_id uuid not null references auth.users(id) on delete cascade,
  resource_id text not null references public.resources(id) on delete cascade,
  tag text not null check (
    char_length(btrim(tag)) between 1 and 40
    and tag = lower(btrim(tag))
  ),
  created_at timestamptz not null default now(),
  primary key (user_id, resource_id, tag)
);
create index if not exists saved_tags_resource_idx on public.saved_tags (resource_id);

drop trigger if exists saved_tags_canonicalize on public.saved_tags;
create trigger saved_tags_canonicalize
before insert or update of resource_id on public.saved_tags
for each row execute function public.canonicalize_bookmark_resource();

alter table public.saved_tags enable row level security;
grant select, insert, update, delete on public.saved_tags to authenticated;

drop policy if exists "Users manage own saved tags" on public.saved_tags;
create policy "Users manage own saved tags" on public.saved_tags
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- Roadmap views
-- ---------------------------------------------------------------------------
create table if not exists public.roadmap_views (
  id uuid primary key default gen_random_uuid(),
  roadmap_id text not null references public.roadmaps(id) on delete cascade,
  viewer_id uuid references auth.users(id) on delete set null,
  viewed_at timestamptz not null default now()
);
create index if not exists roadmap_views_roadmap_viewed_idx on public.roadmap_views (roadmap_id, viewed_at desc);
create index if not exists roadmap_views_viewer_idx on public.roadmap_views (viewer_id);

alter table public.roadmap_views enable row level security;
grant insert on public.roadmap_views to anon, authenticated;
grant select on public.roadmap_views to authenticated;

drop policy if exists "Anyone can record roadmap views" on public.roadmap_views;
create policy "Anyone can record roadmap views" on public.roadmap_views
  for insert to anon, authenticated with check (
    viewer_id is null or viewer_id = (select auth.uid())
  );
drop policy if exists "Users read own roadmap views" on public.roadmap_views;
create policy "Users read own roadmap views" on public.roadmap_views
  for select to authenticated using (viewer_id = (select auth.uid()) or (select private.is_admin()));

-- ---------------------------------------------------------------------------
-- Teams
-- ---------------------------------------------------------------------------
create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null check (
    char_length(btrim(name)) between 2 and 80
    and name = btrim(name)
  ),
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.team_members (
  team_id uuid not null references public.teams(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.team_role not null default 'MEMBER',
  joined_at timestamptz not null default now(),
  primary key (team_id, user_id)
);
create index if not exists team_members_user_idx on public.team_members (user_id);

create table if not exists public.team_resources (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  resource_id text not null references public.resources(id) on delete cascade,
  added_by uuid references auth.users(id) on delete set null,
  note text not null default '' check (char_length(note) <= 500),
  created_at timestamptz not null default now(),
  unique (team_id, resource_id)
);
create index if not exists team_resources_team_idx on public.team_resources (team_id);
create index if not exists team_resources_resource_idx on public.team_resources (resource_id);

create or replace function private.is_team_member(target_team_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.team_members member
    where member.team_id = target_team_id
      and member.user_id = (select auth.uid())
  );
$$;
revoke all on function private.is_team_member(uuid) from public;
grant execute on function private.is_team_member(uuid) to authenticated;

create or replace function private.is_team_owner(target_team_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.team_members member
    where member.team_id = target_team_id
      and member.user_id = (select auth.uid())
      and member.role = 'OWNER'::public.team_role
  );
$$;
revoke all on function private.is_team_owner(uuid) from public;
grant execute on function private.is_team_owner(uuid) to authenticated;

create or replace function public.handle_new_team()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.team_members (team_id, user_id, role)
  values (new.id, new.created_by, 'OWNER'::public.team_role)
  on conflict (team_id, user_id) do nothing;
  return new;
end;
$$;
revoke all on function public.handle_new_team() from public, anon, authenticated;

drop trigger if exists teams_updated_at on public.teams;
create trigger teams_updated_at before update on public.teams
for each row execute function public.touch_updated_at();
drop trigger if exists on_team_created on public.teams;
create trigger on_team_created after insert on public.teams
for each row execute function public.handle_new_team();

drop trigger if exists team_resources_canonicalize on public.team_resources;
create trigger team_resources_canonicalize
before insert or update of resource_id on public.team_resources
for each row execute function public.canonicalize_bookmark_resource();

alter table public.teams enable row level security;
alter table public.team_members enable row level security;
alter table public.team_resources enable row level security;

grant select, delete on public.teams to authenticated;
grant insert (name, created_by) on public.teams to authenticated;
grant update (name) on public.teams to authenticated;

grant select, insert, update, delete on public.team_members, public.team_resources to authenticated;

drop policy if exists "Team members read teams" on public.teams;
create policy "Team members read teams" on public.teams
  for select to authenticated using (
    (select private.is_team_member(id)) or (select private.is_admin())
  );
drop policy if exists "Users create teams" on public.teams;
create policy "Users create teams" on public.teams
  for insert to authenticated with check (created_by = (select auth.uid()));
drop policy if exists "Team owners update teams" on public.teams;
create policy "Team owners update teams" on public.teams
  for update to authenticated
  using ((select private.is_team_owner(id)) or (select private.is_admin()))
  with check ((select private.is_team_owner(id)) or (select private.is_admin()));
drop policy if exists "Team owners delete teams" on public.teams;
create policy "Team owners delete teams" on public.teams
  for delete to authenticated
  using ((select private.is_team_owner(id)) or (select private.is_admin()));

drop policy if exists "Team members read team membership" on public.team_members;
create policy "Team members read team membership" on public.team_members
  for select to authenticated using (
    (select private.is_team_member(team_id))
    or user_id = (select auth.uid())
    or (select private.is_admin())
  );
drop policy if exists "Team owners add members" on public.team_members;
create policy "Team owners add members" on public.team_members
  for insert to authenticated with check (
    (select private.is_team_owner(team_id)) or (select private.is_admin())
  );
drop policy if exists "Team owners update members" on public.team_members;
create policy "Team owners update members" on public.team_members
  for update to authenticated
  using ((select private.is_team_owner(team_id)) or (select private.is_admin()))
  with check ((select private.is_team_owner(team_id)) or (select private.is_admin()));
drop policy if exists "Team owners remove members" on public.team_members;
create policy "Team owners remove members" on public.team_members
  for delete to authenticated
  using ((select private.is_team_owner(team_id)) or (select private.is_admin()));

drop policy if exists "Team members read team resources" on public.team_resources;
create policy "Team members read team resources" on public.team_resources
  for select to authenticated using (
    (select private.is_team_member(team_id)) or (select private.is_admin())
  );
drop policy if exists "Team members add team resources" on public.team_resources;
create policy "Team members add team resources" on public.team_resources
  for insert to authenticated with check (
    (select private.is_team_member(team_id))
    and added_by = (select auth.uid())
  );
drop policy if exists "Team members update team resources" on public.team_resources;
create policy "Team members update team resources" on public.team_resources
  for update to authenticated
  using ((select private.is_team_member(team_id)) or (select private.is_admin()))
  with check ((select private.is_team_member(team_id)) or (select private.is_admin()));
drop policy if exists "Team members remove team resources" on public.team_resources;
create policy "Team members remove team resources" on public.team_resources
  for delete to authenticated using (
    (select private.is_team_member(team_id)) or (select private.is_admin())
  );

commit;

-- 202612230002_skill_level_preferences.sql
-- Persist the learner's optional current skill level without changing resource difficulty values.
begin;

alter table public.profiles
  add column if not exists skill_level text not null default 'Not sure yet';

alter table public.profiles
  drop constraint if exists profiles_skill_level_check;

alter table public.profiles
  add constraint profiles_skill_level_check
  check (skill_level in ('Beginner', 'Intermediate', 'Advanced', 'Not sure yet'));

revoke update on public.profiles from authenticated;
grant update (display_name, focus_role, avatar_color, skill_level) on public.profiles to authenticated;

commit;

-- 202612240001_phase1_learning_progress.sql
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

-- 202612250001_phase2_collections.sql
-- Phase 2: user-owned collections and collection items.
-- Additive only: preserves all existing Phase 1 tables, data, and policies.
-- Books are unified with resources in Phase 1 (public.resources with type = 'BOOK'),
-- so both RESOURCE and BOOK collection items reference public.resources(id).
begin;

create table if not exists public.collections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  description text not null default '' check (char_length(description) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint collections_owner_name_unique unique (user_id, lower(btrim(name)))
);
create index if not exists collections_user_updated_idx
  on public.collections (user_id, updated_at desc);

drop trigger if exists collections_updated_at on public.collections;
create trigger collections_updated_at before update on public.collections
for each row execute function public.touch_updated_at();

create table if not exists public.collection_items (
  collection_id uuid not null references public.collections(id) on delete cascade,
  item_type text not null check (item_type in ('RESOURCE', 'BOOK')),
  item_id text not null references public.resources(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (collection_id, item_type, item_id)
);
create index if not exists collection_items_collection_idx
  on public.collection_items (collection_id, created_at desc);
create index if not exists collection_items_item_idx
  on public.collection_items (item_type, item_id);

-- Defense in depth: even if a caller bypasses RLS, an item can only be added to
-- the caller's own collection, must reference a published catalog row, and the
-- declared item_type must agree with the underlying resource type.
create or replace function public.validate_collection_item()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  collection_owner uuid;
  target_type text;
  target_status text;
begin
  select c.user_id into collection_owner
  from public.collections c
  where c.id = new.collection_id;

  if collection_owner is null or collection_owner <> (select auth.uid()) then
    raise exception 'Collection not found or not owned by the current user';
  end if;

  select r.type::text, r.status into target_type, target_status
  from public.resources r
  where r.id = new.item_id;

  if target_status is distinct from 'published' then
    raise exception 'Only published resources can be added to collections';
  end if;

  if new.item_type = 'BOOK' and target_type <> 'BOOK' then
    raise exception 'BOOK items must reference a book resource';
  end if;
  if new.item_type = 'RESOURCE' and target_type = 'BOOK' then
    raise exception 'RESOURCE items must reference a non-book resource';
  end if;

  return new;
end;
$$;
revoke all on function public.validate_collection_item() from public, anon, authenticated;

drop trigger if exists collection_items_validate on public.collection_items;
create trigger collection_items_validate
before insert or update of collection_id, item_type, item_id on public.collection_items
for each row execute function public.validate_collection_item();

alter table public.collections enable row level security;
alter table public.collection_items enable row level security;

grant select, insert, update, delete on public.collections to authenticated;
grant select, insert, delete on public.collection_items to authenticated;

drop policy if exists "Users manage own collections" on public.collections;
create policy "Users manage own collections" on public.collections
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users read own collection items" on public.collection_items;
create policy "Users read own collection items" on public.collection_items
  for select to authenticated
  using (
    exists (
      select 1 from public.collections c
      where c.id = collection_id and c.user_id = (select auth.uid())
    )
  );

drop policy if exists "Users add own collection items" on public.collection_items;
create policy "Users add own collection items" on public.collection_items
  for insert to authenticated
  with check (
    exists (
      select 1 from public.collections c
      where c.id = collection_id and c.user_id = (select auth.uid())
    )
    and exists (
      select 1 from public.resources r
      where r.id = item_id and r.status = 'published'
    )
  );

drop policy if exists "Users remove own collection items" on public.collection_items;
create policy "Users remove own collection items" on public.collection_items
  for delete to authenticated
  using (
    exists (
      select 1 from public.collections c
      where c.id = collection_id and c.user_id = (select auth.uid())
    )
  );

commit;

-- 202612250002_phase2_projects.sql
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

-- 202612250003_ensure_book_progress_schema.sql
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

-- Unified resource catalog seed
-- Generated from src/data/resources.ts + freePdfBooks.ts. Re-run with: node scripts/generate-resource-seed.mjs
-- 305 canonical resources, 12 duplicate-ID aliases.
insert into public.resources (
  id, slug, title, subtitle, description, category, type, language, languages,
  level, difficulty, format, format_label, url, badge, metric, tags, highlights,
  author, stars, last_updated, is_featured, status
)
values
('res-roadmap-sh', 'roadmap-sh', 'roadmap.sh — Developer Roadmaps', 'Community-driven role & skill roadmaps for modern engineers.', 'Interactive visual roadmaps covering Frontend, Backend, Full Stack, DevOps, AI Engineer, TypeScript, Python, Rust, and System Design with curated study guides.', 'roadmap', 'ROADMAP', 'Multi-Language', array[]::text[], 'All Levels', null, 'INTERACTIVE', 'Interactive Map', 'https://roadmap.sh', 'ESSENTIAL', '305k+ ★', array['Roadmaps', 'Career', 'Architecture', 'Checklists']::text[], array['Role-based & skill-based visual learning graphs', 'Built-in progress tracking & topic notes', 'Best practices guides for security & performance']::text[], null, null, null, true, 'published'),
('res-ossu-cs', 'ossu-cs', 'OSSU — Open Source Society Computer Science', 'Complete free 4-year computer science curriculum using top MOOCs.', 'A structured path to a complete university-level computer science education using freely available courses from MIT, Stanford, Princeton, and Harvard.', 'roadmap', 'ROADMAP', 'Multi-Language', array[]::text[], 'Beginner', 'BEGINNER', 'WEB', 'CS Curriculum', 'https://github.com/ossu/computer-science', 'DEGREE PATH', '175k+ ★', array['Computer Science', 'Algorithms', 'Math', 'Systems']::text[], array['Follows ACM/IEEE CS curricular guidelines', 'Covers Core CS, Systems, Theory & Applications', 'Active Discord study cohorts worldwide']::text[], null, null, null, true, 'published'),
('res-teach-yourself-cs', 'teach-yourself-cs', 'Teach Yourself Computer Science', '9 foundational CS subjects with the single best book & lecture per topic.', 'Opinionated, high-signal guide for self-taught engineers who want deep mastery of operating systems, databases, networking, compilers, and distributed systems.', 'roadmap', 'ROADMAP', 'Multi-Language', array[]::text[], 'Intermediate', 'INTERMEDIATE', 'WEB', 'Study Guide', 'https://teachyourselfcs.com', 'HIGH SIGNAL', '9 Subjects', array['CS Theory', 'Databases', 'Networking', 'OS']::text[], array['Pairs the best textbook with free university lectures', 'Designed specifically for working software engineers', 'Clear hour estimates per subject']::text[], null, null, null, false, 'published'),
('res-ts-roadmap', 'ts-roadmap', 'TypeScript Mastery Path', 'From structural typing basics to type-level programming.', 'A structured guide covering strict compiler settings, discriminated unions, generics, mapped types, inference, and full-stack type safety with Zod and tRPC.', 'roadmap', 'ROADMAP', 'JavaScript / TS', array[]::text[], 'Intermediate', 'INTERMEDIATE', 'WEB', 'Learning Track', 'https://www.typescriptlang.org/docs/handbook/intro.html', 'FREE', '4 Stages • 35h', array['TypeScript', 'Generics', 'Type Safety', 'React']::text[], array['Interactive TypeScript Playground challenges', 'Real-world React & API schema typing patterns', 'Utility types & conditional type mastery']::text[], null, null, null, true, 'published'),
('res-python-ai-roadmap', 'python-ai-roadmap', 'Python & AI Engineering Track', 'Core Python, FastAPI backends, PyTorch, and LLM workflows.', 'Complete progression from Pythonic data structures and async I/O to vector embeddings, RAG pipelines, model evaluation, and production API deployment.', 'roadmap', 'ROADMAP', 'AI / ML', array[]::text[], 'Beginner', 'BEGINNER', 'WEB', 'Learning Track', 'https://huggingface.co/learn', 'POPULAR', '4 Stages • 52h', array['Python', 'FastAPI', 'PyTorch', 'LLM']::text[], array['Clean virtual environments with uv & Ruff', 'NumPy, pandas, and neural net fundamentals', 'Production LLM evaluation & observability']::text[], null, null, null, false, 'published'),
('res-rust-roadmap', 'rust-roadmap', 'Rust Systems & WebAssembly Path', 'Memory safety without garbage collection, async Tokio & Wasm.', 'Step-by-step mastery of ownership, borrowing, lifetimes, trait-based generics, fearless concurrency, and high-throughput CLI or web services.', 'roadmap', 'ROADMAP', 'Rust', array[]::text[], 'Intermediate', 'INTERMEDIATE', 'WEB', 'Learning Track', 'https://doc.rust-lang.org/book/', 'DEEP DIVE', '4 Stages • 48h', array['Rust', 'Systems', 'Tokio', 'WebAssembly']::text[], array['Ownership & borrow checker mental models', 'Zero-cost abstractions and error handling', 'Async networking with Tokio & Axum']::text[], null, null, null, false, 'published'),
('res-go-roadmap', 'go-roadmap', 'Go Cloud & Microservices Roadmap', 'Idiomatic Go, goroutines, channels, gRPC, and clean APIs.', 'Learn how Go powers cloud infrastructure: standard library HTTP servers, context propagation, worker pools, structured logging, and testing patterns.', 'roadmap', 'ROADMAP', 'Go', array[]::text[], 'Beginner', 'BEGINNER', 'WEB', 'Learning Track', 'https://go.dev/learn/', 'FREE', '4 Stages • 36h', array['Golang', 'Concurrency', 'gRPC', 'Cloud']::text[], array['Goroutines, channels, and race-detector workflows', 'Idiomatic error wrapping & interface design', 'Docker multi-stage builds for tiny binaries']::text[], null, null, null, false, 'published'),
('res-devops-roadmap', 'devops-roadmap', 'DevOps, Docker & Kubernetes Path', 'Linux, CI/CD pipelines, containers, Terraform & observability.', 'Master modern infrastructure automation from shell scripting and networking fundamentals to Kubernetes deployments, GitHub Actions, and Prometheus.', 'roadmap', 'ROADMAP', 'DevOps', array[]::text[], 'Intermediate', 'INTERMEDIATE', 'WEB', 'Learning Track', 'https://kubernetes.io/docs/tutorials/', 'CLOUD', '4 Stages • 44h', array['Docker', 'Kubernetes', 'Terraform', 'CI/CD']::text[], array['Container networking, volumes & security hardening', 'Infrastructure as Code with Terraform modules', 'OpenTelemetry tracing & alerting playbooks']::text[], null, null, null, false, 'published'),
('res-ai-roadmap-am', 'ai-roadmap-am', 'AMAI — AI & ML Roadmap (i.am.ai)', 'Visual map covering ML math, deep learning, MLOps & transformers.', 'Step-by-step interactive roadmap linking linear algebra, statistics, scikit-learn, PyTorch, NLP, and MLOps deployment.', 'roadmap', 'ROADMAP', 'AI / ML', array[]::text[], 'All Levels', null, 'INTERACTIVE', 'Visual Map', 'https://github.com/AMAI-GmbH/AI-Expert-Roadmap', 'OPEN SOURCE', '30k+ ★', array['AI', 'Machine Learning', 'MLOps', 'Math']::text[], array['Clear prerequisite dependency tree', 'Covers Data Engineering & Model Serving', 'Updated with modern LLM tooling']::text[], null, null, null, false, 'published'),
('res-mdn', 'mdn', 'MDN Web Docs', 'The gold-standard reference for HTML, CSS, JavaScript & Web APIs.', 'Maintained by Mozilla and open web contributors, MDN delivers exhaustive API references, interactive examples, browser compatibility tables, and structured guides.', 'course-docs', 'DOC', 'JavaScript / TS', array[]::text[], 'All Levels', null, 'WEB', 'Official Docs', 'https://developer.mozilla.org', 'OFFICIAL', '100% Free', array['HTML', 'CSS', 'Web APIs', 'JavaScript']::text[], array['Browser compatibility matrices on every property', 'Live editable code playgrounds in articles', 'Accessibility (ARIA) & web security guides']::text[], null, null, null, true, 'published'),
('res-react-docs', 'react-docs', 'React.dev Official Docs', 'Modern hooks-first documentation with interactive sandboxes.', 'Completely rewritten documentation teaching React thinking with interactive challenges, deep explanations of effects, state architecture, and Server Components.', 'course-docs', 'DOC', 'JavaScript / TS', array[]::text[], 'Beginner', 'BEGINNER', 'INTERACTIVE', 'Interactive Docs', 'https://react.dev', 'OFFICIAL', 'Interactive', array['React', 'Hooks', 'UI', 'Components']::text[], array['Hands-on challenges at the end of every chapter', 'Clear guide on "You Might Not Need an Effect"', 'Diagrams explaining render & commit phases']::text[], null, null, null, true, 'published'),
('res-fullstack-open', 'fullstack-open', 'Full Stack Open (Univ. of Helsinki)', 'Free university-grade course on React, Node, GraphQL & TypeScript.', 'Deep-dive modern web engineering curriculum covering REST, testing, state management, TypeScript, GraphQL, CI/CD, containers, and relational databases.', 'course-docs', 'DOC', 'JavaScript / TS', array[]::text[], 'Intermediate', 'INTERMEDIATE', 'WEB', 'Free Course', 'https://fullstackopen.com/en/', 'FREE COURSE', '14 Modules', array['Fullstack', 'React', 'Node.js', 'GraphQL']::text[], array['Real-world exercises with automated grading', 'Dedicated modules on TypeScript, Docker & CI/CD', 'Free university certificate upon completion']::text[], null, null, null, false, 'published'),
('res-cs50', 'cs50', 'Harvard CS50x Computer Science', 'Foundational CS course covering C, Python, SQL, and algorithms.', 'World-renowned introduction to computer science and the art of programming — building intuition from memory pointers up to full web applications.', 'course-docs', 'DOC', 'Python', array[]::text[], 'Beginner', 'BEGINNER', 'VIDEO', 'Video + Labs', 'https://cs50.harvard.edu/x/', 'FREE COURSE', '11 Weeks', array['CS Fundamentals', 'Algorithms', 'C', 'Python']::text[], array['Free cloud IDE & automated problem set checker', 'Memory, data structures, and algorithmic thinking', 'Final capstone project showcase']::text[], null, null, null, false, 'published'),
('res-missing-semester', 'missing-semester', 'MIT Missing Semester of CS Education', 'Master the shell, Vim, Git, debugging, tmux & command-line tools.', 'Practical MIT lecture series teaching the everyday engineering tools university classes skip — bash scripting, profiling, dotfiles, and security hygiene.', 'course-docs', 'DOC', 'DevOps', array[]::text[], 'Beginner', 'BEGINNER', 'WEB', 'MIT Lectures', 'https://missing.csail.mit.edu', 'MIT FREE', '11 Lectures', array['CLI', 'Git', 'Shell', 'Debugging']::text[], array['Full video lectures + annotated lecture notes', 'Covers shell tools, metaprogramming & profiling', 'Immediately boosts daily terminal speed']::text[], null, null, null, false, 'published'),
('res-odin-project', 'odin-project', 'The Odin Project', 'Project-based full-stack curriculum built by working engineers.', 'Structured self-paced path teaching Git, HTML/CSS, JavaScript, Node.js, React, and Databases through real portfolio projects rather than passive videos.', 'course-docs', 'DOC', 'JavaScript / TS', array[]::text[], 'Beginner', 'BEGINNER', 'WEB', 'Project Curriculum', 'https://www.theodinproject.com', 'FREE', '100% Open', array['Web Dev', 'Projects', 'Git', 'Node.js']::text[], array['Learn by building 20+ real applications', 'Active Discord peer review community', 'No paywalls or upsells ever']::text[], null, null, null, false, 'published'),
('res-web-dev', 'web-dev', 'web.dev by Google Chrome', 'Structured courses on Core Web Vitals, Accessibility, CSS & PWAs.', 'Authoritative engineering courses and deep guides from Chrome engineers covering responsive design, image optimization, privacy, and modern browser capabilities.', 'course-docs', 'DOC', 'UI / CSS', array[]::text[], 'All Levels', null, 'WEB', 'Courses & Docs', 'https://web.dev/learn', 'GOOGLE', '12+ Tracks', array['Performance', 'Accessibility', 'CSS', 'PWA']::text[], array['Interactive Learn CSS & Learn Performance tracks', 'Core Web Vitals optimization checklists', 'Written by Chrome engineering team']::text[], null, null, null, false, 'published'),
('res-fastai', 'fastai', 'Practical Deep Learning (fast.ai)', 'Top-down deep learning course for coders using PyTorch.', 'Build and deploy computer vision, NLP, and tabular models from lesson one before diving into backpropagation math and transformer internals.', 'course-docs', 'DOC', 'AI / ML', array[]::text[], 'Intermediate', 'INTERMEDIATE', 'WEB', 'Free Course', 'https://course.fast.ai', 'AI / ML', '9 Lessons', array['Deep Learning', 'PyTorch', 'Transformers']::text[], array['Run notebooks free on Kaggle & Colab', 'Covers Diffusion & LLM fine-tuning', 'Code-first intuition before equations']::text[], null, null, null, false, 'published'),
('res-hf-llm', 'hf-llm', 'Hugging Face LLM & Agents Course', 'Hands-on course on Transformers, fine-tuning, RAG & AI agents.', 'Learn how attention mechanisms, tokenizers, LoRA fine-tuning, and tool-calling agents work using open-weights models and Python.', 'course-docs', 'DOC', 'AI / ML', array[]::text[], 'Intermediate', 'INTERMEDIATE', 'WEB', 'Free Course', 'https://huggingface.co/learn/llm-course', 'FREE CERT', '11 Chapters', array['LLM', 'Agents', 'Transformers', 'Python']::text[], array['Zero-setup Google Colab & Spaces labs', 'Dedicated module on AI Agents & evaluation', 'Free verified completion certificate']::text[], null, null, null, false, 'published'),
('res-go-by-example', 'go-by-example', 'Go by Example', 'Hands-on annotated Go programs covering core syntax to concurrency.', 'Concise, runnable examples of every major Go language feature — slices, maps, interfaces, worker pools, rate limiting, JSON parsing, and HTTP servers.', 'course-docs', 'DOC', 'Go', array[]::text[], 'Beginner', 'BEGINNER', 'WEB', 'Code Reference', 'https://gobyexample.com', 'INTERACTIVE', '80+ Examples', array['Go', 'Concurrency', 'Snippets']::text[], array['Zero fluff — annotated code first', 'Run snippets directly in Go Playground', 'Ideal bookmark for daily Go development']::text[], null, null, null, false, 'published'),
('res-fastapi-docs', 'fastapi-docs', 'FastAPI Official Tutorial', 'Build modern, typed Python REST APIs with automatic OpenAPI docs.', 'One of the clearest technical documentations ever written — teaching Pydantic validation, async endpoints, OAuth2 JWT auth, and dependency injection.', 'course-docs', 'DOC', 'Python', array[]::text[], 'Beginner', 'BEGINNER', 'WEB', 'Official Docs', 'https://fastapi.tiangolo.com/tutorial/', 'OFFICIAL', '78k+ ★', array['Python', 'FastAPI', 'REST', 'Pydantic']::text[], array['Copy-ready type-annotated code blocks', 'Interactive Swagger UI out of the box', 'Covers testing, SQL databases & background tasks']::text[], null, null, null, false, 'published'),
('res-tailwind-docs', 'tailwind-docs', 'Tailwind CSS Documentation', 'Searchable utility reference, design tokens & responsive recipes.', 'Fastest way to look up grid layouts, flexbox utilities, fluid typography, dark mode, animations, and custom CSS variable themes.', 'course-docs', 'DOC', 'UI / CSS', array[]::text[], 'All Levels', null, 'WEB', 'Official Docs', 'https://tailwindcss.com/docs', 'OFFICIAL', 'Instant Search', array['CSS', 'Design System', 'Responsive']::text[], array['Copy-ready responsive layout patterns', 'Complete color & spacing scale reference', 'Tailwind Play live browser sandbox']::text[], null, null, null, false, 'published'),
('res-sqlbolt', 'sqlbolt', 'SQLBolt — Interactive SQL Lessons', 'Learn SQL queries, joins, aggregations & schemas in your browser.', 'Concise interactive lessons with an embedded SQL database where you write real SELECT, JOIN, GROUP BY, and DDL queries with immediate validation.', 'course-docs', 'DOC', 'SQL', array[]::text[], 'Beginner', 'BEGINNER', 'INTERACTIVE', 'Interactive Lab', 'https://sqlbolt.com', 'INTERACTIVE', '18 Lessons', array['SQL', 'Databases', 'Queries']::text[], array['Zero database installation required', 'Interactive live query grading per step', 'Covers subqueries, nulls & table design']::text[], null, null, null, false, 'published'),
('res-nand2tetris', 'nand2tetris', 'Nand2Tetris — From Gates to OS', 'Build a working modern computer from NAND gates up to Tetris.', 'Iconic course bridging hardware and software: build logic gates, an ALU, CPU, assembler, VM translator, compiler, and simple operating system.', 'course-docs', 'DOC', 'Multi-Language', array[]::text[], 'Intermediate', 'INTERMEDIATE', 'WEB', 'Course + Book', 'https://www.nand2tetris.org', 'CLASSIC', '12 Projects', array['Architecture', 'Compilers', 'Hardware', 'OS']::text[], array['Free hardware simulator & chapters online', 'Demystifies how code runs on silicon', '12 hands-on weekly build milestones']::text[], null, null, null, false, 'published'),
('res-comprehensive-rust', 'comprehensive-rust', 'Comprehensive Rust (Google)', '4-day intensive Rust curriculum created by Google Android team.', 'Open-source slide deck & instructor notes teaching Rust ownership, generics, concurrency, Android/bare-metal Rust, and Chromium interoperability.', 'course-docs', 'DOC', 'Rust', array[]::text[], 'Intermediate', 'INTERMEDIATE', 'WEB', 'Google Course', 'https://google.github.io/comprehensive-rust/', 'GOOGLE', '4-Day Track', array['Rust', 'Systems', 'Android', 'Concurrency']::text[], array['Interactive playground code inside slides', 'Includes dedicated Bare Metal & Async tracks', 'Maintained by Google engineers']::text[], null, null, null, false, 'published'),
('res-rust-book', 'rust-book', 'The Rust Programming Language Book', 'The official free "Rust Book" covering ownership to servers.', 'Comprehensive official guide to Rust covering ownership, pattern matching, smart pointers, concurrency, and building a multithreaded web server from scratch.', 'handbook', 'DOC', 'Rust', array[]::text[], 'All Levels', null, 'WEB', 'Official Book', 'https://doc.rust-lang.org/book/', 'HANDBOOK', '20 Chapters', array['Rust', 'Book', 'Memory Safety']::text[], array['Clear explanations of lifetimes & trait bounds', 'Hands-on CLI grep & web server projects', '100% free online HTML edition']::text[], null, null, null, true, 'published'),
('res-js-info', 'js-info', 'JavaScript.info — Modern JS Tutorial', 'Deep, crystal-clear handbook from JS basics to browser internals.', 'Exhaustive open-source JavaScript handbook explaining closures, prototypes, event loop microtasks, promises, DOM events, and binary data.', 'handbook', 'DOC', 'JavaScript / TS', array[]::text[], 'All Levels', null, 'WEB', 'Online Book', 'https://javascript.info', 'HANDBOOK', '3 Parts • 100+ Ch', array['JavaScript', 'DOM', 'Async', 'Handbook']::text[], array['Interactive tasks with solutions after every section', 'Deep coverage of Event Loop & Prototypes', 'Maintained by global open-source contributors']::text[], null, null, null, true, 'published'),
('res-ydkjsy', 'ydkjsy', 'You Don’t Know JS Yet (2nd Ed.)', 'Kyle Simpson’s deep-dive book series on JS scope, closures & types.', 'Read the entire 2nd edition series free on GitHub — uncovering how JavaScript engines truly execute scope chains, coercion, `this`, and objects.', 'handbook', 'DOC', 'JavaScript / TS', array[]::text[], 'Intermediate', 'INTERMEDIATE', 'WEB', 'GitHub Book', 'https://github.com/getify/You-Dont-Know-JS', 'FREE BOOK', '180k+ ★', array['JavaScript', 'Closures', 'Engine', 'Books']::text[], array['Free to read directly in Markdown on GitHub', 'Explains mental models behind JS quirks', 'Essential for senior frontend interviews']::text[], null, null, null, false, 'published'),
('res-patterns-dev', 'patterns-dev', 'Patterns.dev — Web Design Patterns', 'Free book on React, rendering, and performance architecture patterns.', 'Illustrated engineering handbook explaining Singleton, Proxy, Observer, Islands Architecture, Streaming SSR, and React Server Component patterns.', 'handbook', 'DOC', 'JavaScript / TS', array[]::text[], 'Intermediate', 'INTERMEDIATE', 'WEB', 'Illustrated Book', 'https://www.patterns.dev', 'HANDBOOK', 'Free PDF/Web', array['React', 'Patterns', 'Performance', 'Architecture']::text[], array['Visual animations of rendering strategies', 'Covers React Hooks, HOC, Compound Components', 'Free downloadable EPUB & PDF editions']::text[], null, null, null, false, 'published'),
('res-crafting-interpreters', 'crafting-interpreters', 'Crafting Interpreters', 'Robert Nystrom’s beloved free book on building a language & VM.', 'Write two full interpreters from scratch — a tree-walk interpreter in Java and a bytecode virtual machine in C — with gorgeous hand-drawn diagrams.', 'handbook', 'DOC', 'Multi-Language', array[]::text[], 'Advanced', 'ADVANCED', 'WEB', 'Free Book', 'https://craftinginterpreters.com', 'MASTERPIECE', '30 Chapters', array['Compilers', 'Bytecode', 'VM', 'C']::text[], array['Every single line of code explained cleanly', 'Covers lexing, Pratt parsing, closures & GC', 'Full interactive web edition for free']::text[], null, null, null, false, 'published'),
('res-ostep', 'ostep', 'Operating Systems: Three Easy Pieces', 'The gold-standard free textbook on Virtualization, Concurrency & Persistence.', 'University of Wisconsin’s acclaimed OS book available as free PDF chapters — covering processes, scheduling, locks, semaphores, paging, and file systems.', 'handbook', 'DOC', 'Multi-Language', array[]::text[], 'Intermediate', 'INTERMEDIATE', 'WEB', 'Free Textbook', 'https://pages.cs.wisc.edu/~remzi/OSTEP/', 'CS TEXTBOOK', '50+ PDF Ch', array['Operating Systems', 'Concurrency', 'Memory', 'Notes']::text[], array['Conversational, crystal-clear systems writing', 'Includes homework simulation code on GitHub', 'Used at top CS universities worldwide']::text[], null, null, null, false, 'published'),
('res-pro-git', 'pro-git', 'Pro Git (2nd Edition)', 'The official free comprehensive handbook for Git internals & workflows.', 'Go beyond `git add/commit` — master rebasing, interactive bisect, reflog recovery, submodules, Git hooks, and how Git stores objects under `.git`.', 'handbook', 'DOC', 'DevOps', array[]::text[], 'All Levels', null, 'WEB', 'Official Book', 'https://git-scm.com/book/en/v2', 'OFFICIAL BOOK', '10 Chapters', array['Git', 'Version Control', 'Workflows']::text[], array['Free web, PDF, EPUB & Mobi downloads', 'Explains Git object model & plumbing commands', 'Lifesaver sections on conflict recovery']::text[], null, null, null, false, 'published'),
('res-refactoring-guru', 'refactoring-guru', 'Refactoring.Guru — Design Patterns', 'Visual catalog of all 22 GoF design patterns & refactoring techniques.', 'Learn Factory, Strategy, Adapter, Decorator, and Observer patterns with real-world analogies and clean code examples in TypeScript, Python, Go, Java, and Rust.', 'handbook', 'DOC', 'Multi-Language', array[]::text[], 'Intermediate', 'INTERMEDIATE', 'INTERACTIVE', 'Visual Guide', 'https://refactoring.guru/design-patterns', 'VISUAL GUIDE', '22 Patterns', array['Design Patterns', 'Clean Code', 'OOP', 'Refactoring']::text[], array['Side-by-side code in 10+ languages', 'Catalog of code smells & safe refactorings', 'Crisp UML & conceptual diagrams']::text[], null, null, null, false, 'published'),
('res-eloquent-js', 'eloquent-js', 'Eloquent JavaScript (4th Edition)', 'Modern introduction to programming, functional JS & Node.js.', 'Marijn Haverbeke’s classic free book updated for modern ES syntax, featuring an in-browser code sandbox for every chapter and hands-on game/pixel projects.', 'handbook', 'DOC', 'JavaScript / TS', array[]::text[], 'Beginner', 'BEGINNER', 'INTERACTIVE', 'Interactive Book', 'https://eloquentjavascript.net', '4TH EDITION', '21 Chapters', array['JavaScript', 'Functional', 'Node.js', 'Book']::text[], array['Editable code exercises embedded in page', 'Covers higher-order functions & async bugs', 'Free HTML & PDF editions']::text[], null, null, null, false, 'published'),
('res-rust-perf-book', 'rust-perf-book', 'The Rust Performance Book', 'Field handbook for benchmarking, allocations, profiling & zero-cost speed.', 'Practical notes by Nicholas Nethercote on squeezing maximum throughput out of Rust programs using flamegraphs, cache-friendly layouts, and LTO.', 'handbook', 'DOC', 'Rust', array[]::text[], 'Advanced', 'ADVANCED', 'WEB', 'Perf Handbook', 'https://nnethercote.github.io/perf-book/', 'NOTES', 'Free Book', array['Rust', 'Performance', 'Profiling', 'Systems']::text[], array['Covers DHAT, perf, Criterion & cargo-bloat', 'Real-world allocation & hashing optimizations', 'Short, actionable engineering recipes']::text[], null, null, null, false, 'published'),
('res-sre-book', 'sre-book', 'Google Site Reliability Engineering (SRE)', 'Free online books on running reliable large-scale production systems.', 'Read Google’s three official SRE handbooks free online — covering SLIs/SLOs, error budgets, incident command, load shedding, and distributed consensus.', 'handbook', 'DOC', 'DevOps', array[]::text[], 'Advanced', 'ADVANCED', 'WEB', 'Google Books', 'https://sre.google/books/', 'GOOGLE SRE', '3 Free Books', array['SRE', 'Reliability', 'Monitoring', 'Scale']::text[], array['Defines modern SLO & error budget practices', 'Real postmortem & on-call case studies', 'Includes The Site Reliability Workbook']::text[], null, null, null, false, 'published'),
('res-beej-net', 'beej-net', 'Beej’s Guide to Network Programming', 'Friendly, battle-tested handbook for sockets, TCP/UDP & IPv6.', 'Beloved systems programming notes explaining sockets, `select`/`poll`, non-blocking I/O, and client-server protocols from first principles.', 'handbook', 'DOC', 'Multi-Language', array[]::text[], 'Intermediate', 'INTERMEDIATE', 'WEB', 'Field Guide', 'https://beej.us/guide/bgnet/', 'CLASSIC', 'Free PDF/HTML', array['Networking', 'Sockets', 'TCP/IP', 'Systems']::text[], array['Demystifies sockets with humorous clarity', 'Includes IPv4/IPv6 dual-stack code examples', 'Free HTML & PDF downloads']::text[], null, null, null, false, 'published'),
('res-sicp', 'sicp', 'SICP — Structure & Interpretation of Programs', 'MIT’s legendary computer science book on abstraction & recursion.', 'Explore computational thinking, higher-order abstractions, streams, and metacircular evaluators in an interactive web edition.', 'handbook', 'DOC', 'Multi-Language', array[]::text[], 'Advanced', 'ADVANCED', 'WEB', 'MIT Classic', 'https://sarabander.github.io/sicp/', 'MIT CLASSIC', '5 Chapters', array['CS Theory', 'Functional', 'Abstraction', 'MIT']::text[], array['Clean responsive HTML5 math & code edition', 'Teaches timeless software abstraction principles', 'Pairs with MIT 6.001 video lectures']::text[], null, null, null, false, 'published'),
('res-ddia-notes', 'ddia-notes', 'Distributed Systems & DDIA Study Notes', 'Open-source chapter notes on replication, partitioning & consensus.', 'Structured study notes summarizing data models, storage engines (LSM-trees vs B-trees), Raft/Paxos consensus, and stream processing architectures.', 'handbook', 'DOC', 'Multi-Language', array[]::text[], 'Advanced', 'ADVANCED', 'WEB', 'Study Notes', 'https://github.com/keyvanakbary/learning-notes/blob/master/books/designing-data-intensive-applications.md', 'NOTES', '12k+ ★', array['Databases', 'Distributed', 'Notes', 'Architecture']::text[], array['Concise chapter-by-chapter architectural summaries', 'Great quick review before backend interviews', 'Covers replication lag & linearizability']::text[], null, null, null, false, 'published'),
('res-build-your-own-x', 'build-your-own-x', 'codecrafters-io/build-your-own-x', 'Learn how technologies work by rebuilding Git, Docker, Redis & compilers.', 'Master systems architecture by recreating iconic tools from scratch in your favorite language — including databases, shells, neural networks, and HTTP servers.', 'github-repo', 'REPO', 'Multi-Language', array[]::text[], 'Intermediate', 'INTERMEDIATE', 'WEB', 'GitHub Repo', 'https://github.com/codecrafters-io/build-your-own-x', 'OPEN SOURCE', '320k+ ★', array['Systems', 'Compilers', 'Databases', 'Tutorials']::text[], array['20+ technology categories to build from scratch', 'Tutorials across Rust, Go, Python, C, and TS', 'Unmatched way to deepen CS intuition']::text[], null, null, null, true, 'published'),
('res-free-books', 'free-books', 'EbookFoundation/free-programming-books', 'Massive community index of free engineering books, podcasts & courses.', 'One of the highest-starred repositories on GitHub, curating thousands of legally free programming books across 40+ languages and computer science subfields.', 'github-repo', 'REPO', 'Multi-Language', array[]::text[], 'All Levels', null, 'WEB', 'GitHub Repo', 'https://github.com/EbookFoundation/free-programming-books', 'OPEN SOURCE', '340k+ ★', array['Books', 'Reference', 'CS', 'Free']::text[], array['Organized by programming language & topic', 'Includes interactive playgrounds & cheat sheets', 'Continuously vetted by maintainers']::text[], null, null, null, false, 'published'),
('res-system-design-primer', 'system-design-primer', 'donnemartin/system-design-primer', 'Learn how to design large-scale distributed systems & ace interviews.', 'Essential architectural guide covering load balancers, caching strategies, sharding, CAP theorem, message queues, and real-world system case studies.', 'github-repo', 'REPO', 'Multi-Language', array[]::text[], 'Advanced', 'ADVANCED', 'WEB', 'GitHub Repo', 'https://github.com/donnemartin/system-design-primer', 'POPULAR', '280k+ ★', array['System Design', 'Distributed', 'Architecture', 'Interviews']::text[], array['Anki flashcard deck included for retention', 'Architecture diagrams for Twitter, Dropbox & Uber', 'Latency numbers every programmer should know']::text[], null, null, null, true, 'published'),
('res-public-apis', 'public-apis', 'public-apis/public-apis', 'Collective list of 1,400+ free APIs for side projects & prototypes.', 'Categorized directory of public REST APIs covering weather, finance, AI, music, geocoding, sports, and open government datasets with auth & CORS notes.', 'github-repo', 'REPO', 'Multi-Language', array[]::text[], 'Beginner', 'BEGINNER', 'WEB', 'GitHub Repo', 'https://github.com/public-apis/public-apis', 'HANDY', '318k+ ★', array['APIs', 'REST', 'Side Projects', 'JSON']::text[], array['Clear Auth, HTTPS, and CORS columns', '50+ categories for hackathons & portfolios', 'Fast inspiration for frontend/mobile apps']::text[], null, null, null, false, 'published'),
('res-project-based-learning', 'project-based-learning', 'practical-tutorials/project-based-learning', 'Curated tutorials where you learn languages by building real apps.', 'Build web scrapers, chat apps, game engines, blockchain nodes, and REST APIs in Python, JavaScript, Go, Rust, and C++.', 'github-repo', 'REPO', 'Multi-Language', array[]::text[], 'Beginner', 'BEGINNER', 'WEB', 'GitHub Repo', 'https://github.com/practical-tutorials/project-based-learning', 'PROJECTS', '210k+ ★', array['Projects', 'Portfolio', 'Tutorials']::text[], array['Organized cleanly by target language', 'Focuses on end-to-end working software', 'Great for breaking out of tutorial hell']::text[], null, null, null, false, 'published'),
('res-coding-interview-uni', 'coding-interview-uni', 'jwasham/coding-interview-university', 'Complete multi-month CS & algorithms study plan for SWE interviews.', 'Battle-tested study checklist covering Big-O, linked lists, trees, graphs, dynamic programming, bit manipulation, and system design.', 'dsa', 'DOC', 'Python', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'Intermediate', 'INTERMEDIATE', 'WEB', 'GitHub Repo', 'https://github.com/jwasham/coding-interview-university', 'CAREER', '308k+ ★', array['DSA', 'Algorithms', 'Study Plan', 'Interviews']::text[], array['Includes video links & flashcards per topic', 'Clear daily/weekly checklist structure', 'Translated into 20+ languages']::text[], null, null, null, false, 'published'),
('res-shadcn-ui', 'shadcn-ui', 'shadcn-ui/ui', 'Accessible, copy-pasteable React components built on Radix & Tailwind.', 'Own every component’s source code directly in your repository with crisp keyboard accessibility and clean Tailwind styling.', 'github-repo', 'REPO', 'UI / CSS', array[]::text[], 'Intermediate', 'INTERMEDIATE', 'WEB', 'GitHub Repo', 'https://github.com/shadcn-ui/ui', 'UI KIT', '76k+ ★', array['React', 'Tailwind', 'Accessibility', 'Components']::text[], array['Full source ownership inside your repo', 'WAI-ARIA compliant primitives via Radix', 'CLI support for instant component scaffolding']::text[], null, null, null, false, 'published'),
('res-tech-interview', 'tech-interview', 'yangshun/tech-interview-handbook', 'Curated algorithm patterns, resume templates & behavioral prep.', 'Focused preparation guide created by former Meta staff engineers — skip grinding 1,000 random problems and master high-leverage DSA patterns instead.', 'dsa', 'DOC', 'Python', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'Intermediate', 'INTERMEDIATE', 'WEB', 'GitHub Repo', 'https://github.com/yangshun/tech-interview-handbook', 'CAREER', '120k+ ★', array['DSA', 'Interviews', 'Blind 75', 'Career']::text[], array['Grind 75 customizable study schedule', 'Cheat sheets for trees, graphs & DP', 'Tested engineering resume formatting tips']::text[], null, null, null, false, 'published'),
('res-awesome-selfhosted', 'awesome-selfhosted', 'awesome-selfhosted/awesome-selfhosted', 'Open-source self-hostable software alternatives to SaaS tools.', 'Discover self-hosted analytics, auth servers, CI runners, Git forges, monitoring dashboards, and note-taking apps you can deploy on your own VPS.', 'github-repo', 'REPO', 'DevOps', array[]::text[], 'Intermediate', 'INTERMEDIATE', 'WEB', 'GitHub Repo', 'https://github.com/awesome-selfhosted/awesome-selfhosted', 'DEVOPS', '205k+ ★', array['Self-Hosted', 'Docker', 'Privacy', 'Linux']::text[], array['Tagged by language & license type', 'Great way to practice Docker Compose & reverse proxies', 'Active community curation']::text[], null, null, null, false, 'published'),
('res-node-best-practices', 'node-best-practices', 'goldbergyoni/nodebestpractices', '100+ production best practices for Node.js, TypeScript & security.', 'Comprehensive architectural guide covering project structure, error handling, testing, Dockerizing Node apps, and preventing common vulnerabilities.', 'github-repo', 'REPO', 'JavaScript / TS', array[]::text[], 'Intermediate', 'INTERMEDIATE', 'WEB', 'GitHub Repo', 'https://github.com/goldbergyoni/nodebestpractices', 'BEST PRACTICES', '100k+ ★', array['Node.js', 'Backend', 'Security', 'Testing']::text[], array['Code examples showing Anti-Pattern vs Best Practice', 'Covers graceful shutdown & memory leaks', 'Includes production security checklist']::text[], null, null, null, false, 'published'),
('res-clean-code-js', 'clean-code-js', 'ryanmcdermott/clean-code-javascript', 'Robert C. Martin’s Clean Code principles adapted for JavaScript.', 'Practical side-by-side examples showing how to write readable, modular, testable functions, classes, and async code in modern JS.', 'github-repo', 'REPO', 'JavaScript / TS', array[]::text[], 'Beginner', 'BEGINNER', 'WEB', 'GitHub Repo', 'https://github.com/ryanmcdermott/clean-code-javascript', 'CLEAN CODE', '92k+ ★', array['Clean Code', 'SOLID', 'JavaScript']::text[], array['Concise Bad vs Good code comparisons', 'Covers SOLID principles in JS/TS', 'Quick 20-minute read with lasting impact']::text[], null, null, null, false, 'published'),
('res-papers-we-love', 'papers-we-love', 'papers-we-love/papers-we-love', 'Repository of seminal computer science papers (Dynamo, MapReduce, Raft).', 'Read the landmark papers that shaped distributed databases, compilers, garbage collection, and neural networks with community summaries.', 'github-repo', 'REPO', 'Multi-Language', array[]::text[], 'Advanced', 'ADVANCED', 'WEB', 'CS Papers', 'https://github.com/papers-we-love/papers-we-love', 'RESEARCH', '88k+ ★', array['Papers', 'Distributed', 'CS', 'Research']::text[], array['PDFs & talks for iconic systems papers', 'Organized by Databases, AI, Compilers & Security', 'Local chapter meetup slides worldwide']::text[], null, null, null, false, 'published'),
('res-awesome-llm-apps', 'awesome-llm-apps', 'Shubhamsaboo/awesome-llm-apps', 'Collection of practical LLM apps with RAG, AI agents & multi-agent flows.', 'Ready-to-run Python codebases demonstrating RAG pipelines, voice agents, local Ollama workflows, and structured extraction.', 'github-repo', 'REPO', 'AI / ML', array[]::text[], 'Intermediate', 'INTERMEDIATE', 'WEB', 'GitHub Repo', 'https://github.com/Shubhamsaboo/awesome-llm-apps', 'AI / AGENTS', '25k+ ★', array['LLM', 'RAG', 'Agents', 'Python']::text[], array['Includes local open-source model examples', 'Clear README setup for every starter app', 'Covers memory, tool use & multi-agent routing']::text[], null, null, null, false, 'published'),
('res-devops-exercises', 'devops-exercises', 'bregman-arie/devops-exercises', '2,600+ DevOps, Linux, Kubernetes, Python & Cloud interview exercises.', 'Hands-on questions and detailed answers spanning Linux internals, networking, CI/CD, Terraform, AWS, containers, and troubleshooting scenarios.', 'github-repo', 'REPO', 'DevOps', array[]::text[], 'Intermediate', 'INTERMEDIATE', 'WEB', 'Exercises Repo', 'https://github.com/bregman-arie/devops-exercises', 'EXERCISES', '70k+ ★', array['DevOps', 'Linux', 'Kubernetes', 'SRE']::text[], array['Real debugging scenarios & command answers', 'Covers AWS, GCP, Docker, Git & Python', 'Ideal for DevOps/SRE interview prep']::text[], null, null, null, false, 'published'),
('res-every-prog', 'every-prog', 'mtdvio/every-programmer-should-know', 'Curated list of non-negotiable technical articles & mental models.', 'Essential readings on floating-point numbers, timezones, Unicode, false assumptions about names, CAP theorem, and memory caches.', 'github-repo', 'REPO', 'Multi-Language', array[]::text[], 'All Levels', null, 'WEB', 'Reading List', 'https://github.com/mtdvio/every-programmer-should-know', 'CURATED', '82k+ ★', array['Fundamentals', 'Engineering', 'Articles']::text[], array['Short articles that prevent costly bugs', 'Covers latency, time, UTF-8 & architecture', 'High signal-to-noise ratio']::text[], null, null, null, false, 'published'),
('res-30-seconds', '30-seconds', 'Chalarangelo/30-seconds-of-code', 'Bite-sized, copy-ready JavaScript, React, CSS & Python snippets.', 'Cleanly documented micro-algorithms, array helpers, debounce/throttle utilities, and CSS layout tricks you can understand in 30 seconds.', 'github-repo', 'REPO', 'JavaScript / TS', array[]::text[], 'Beginner', 'BEGINNER', 'WEB', 'Snippets Repo', 'https://github.com/Chalarangelo/30-seconds-of-code', 'SNIPPETS', '122k+ ★', array['Snippets', 'JavaScript', 'CSS', 'Helpers']::text[], array['Every snippet includes complexity & examples', 'Zero external dependencies', 'Searchable companion website included']::text[], null, null, null, false, 'published'),
('res-hoppscotch', 'hoppscotch', 'Hoppscotch', 'Lightweight, open-source API development ecosystem in your browser.', 'Blazing-fast alternative to bloated API clients — test REST, GraphQL, WebSockets, SSE, and gRPC endpoints with team workspaces and environment variables.', 'dev-tool', 'TOOL', 'Multi-Language', array[]::text[], 'All Levels', null, 'WEB', 'Web & Desktop', 'https://hoppscotch.io', 'OPEN SOURCE', '66k+ ★', array['API Client', 'REST', 'GraphQL', 'WebSocket']::text[], array['Instant browser launch with zero account required', 'Self-hostable Docker edition for private APIs', 'Generates curl, fetch, and Axios code snippets']::text[], null, null, null, true, 'published'),
('res-excalidraw', 'excalidraw', 'Excalidraw', 'Virtual whiteboard for hand-drawn system architecture diagrams.', 'Sketch clean architecture diagrams, wireframes, and ER models in seconds with end-to-end encrypted real-time collaboration and SVG/PNG export.', 'dev-tool', 'TOOL', 'UI / CSS', array[]::text[], 'All Levels', null, 'WEB', 'Web App', 'https://excalidraw.com', 'ESSENTIAL', '88k+ ★', array['Diagrams', 'Architecture', 'Whiteboard', 'SVG']::text[], array['Built-in AWS, K8s & DevOps icon libraries', 'Zero sign-up needed — works offline as PWA', 'Mermaid-to-Excalidraw diagram import']::text[], null, null, null, true, 'published'),
('res-devdocs', 'devdocs', 'DevDocs.io', 'Unified, offline-capable instant search across 100+ API docs.', 'Combines MDN, React, TypeScript, Python, Rust, Go, Docker, PostgreSQL, and Node.js documentation in one keyboard-driven offline web app.', 'dev-tool', 'TOOL', 'Multi-Language', array[]::text[], 'All Levels', null, 'WEB', 'Docs Aggregator', 'https://devdocs.io', 'OFFLINE PWA', '100+ Docs', array['Docs', 'Search', 'Offline', 'Keyboard']::text[], array['Sub-millisecond fuzzy search across APIs', 'Download docsets for airplane/offline coding', 'Clean distraction-free dark/light UI']::text[], null, null, null, true, 'published'),
('res-transform-tools', 'transform-tools', 'Transform.tools', 'Polyglot converter for JSON, TypeScript, Zod, SVG, CSS & GraphQL.', 'Paste any JSON payload, HTML snippet, or SQL schema and instantaneously convert it into TypeScript interfaces, Zod validators, Go structs, or React JSX.', 'dev-tool', 'TOOL', 'JavaScript / TS', array[]::text[], 'All Levels', null, 'WEB', 'Web Utility', 'https://transform.tools', 'PRODUCTIVITY', '40+ Tools', array['JSON', 'TypeScript', 'SVG', 'Codegen']::text[], array['Runs 100% client-side in your browser', 'JSON to TypeScript, Go, Rust & Pydantic', 'SVG to clean React TSX component converter']::text[], null, null, null, false, 'published'),
('res-bruno', 'bruno', 'Bruno API Client', 'Offline-first, Git-friendly open-source alternative to Postman.', 'Stores API collections as plain-text `.bru` files right inside your repository so API requests live alongside your code in Git pull requests.', 'dev-tool', 'TOOL', 'Multi-Language', array[]::text[], 'All Levels', null, 'WEB', 'Desktop & CLI', 'https://www.usebruno.com', 'GIT-NATIVE', '30k+ ★', array['API', 'Git', 'Offline', 'Testing']::text[], array['Zero cloud lock-in or mandatory sign-in', 'CLI runner for automated CI API tests', 'Imports Postman & OpenAPI collections']::text[], null, null, null, false, 'published'),
('res-cyberchef', 'cyberchef', 'CyberChef (GCHQ)', 'The "Cyber Swiss Army Knife" for encoding, hashing, JWT & parsing.', 'Chain operations visually in your browser to decode Base64, inspect JWTs, parse timestamps, run regex extractions, compute SHA-256 hashes, and format hex.', 'dev-tool', 'TOOL', 'DevOps', array[]::text[], 'All Levels', null, 'WEB', 'Web Utility', 'https://gchq.github.io/CyberChef/', 'SECURITY', '300+ Ops', array['JWT', 'Hashing', 'Base64', 'Security']::text[], array['100% local browser execution — safe for tokens', 'Drag-and-drop recipe pipeline', 'Auto-detects nested encodings ("Magic")']::text[], null, null, null, false, 'published'),
('res-jsoncrack', 'jsoncrack', 'JSON Crack', 'Visualize messy JSON, YAML, XML & CSV payloads as interactive graphs.', 'Instantly transform deeply nested API responses or config files into zoomable node-edge mindmaps with node search and PNG/SVG export.', 'dev-tool', 'TOOL', 'JavaScript / TS', array[]::text[], 'All Levels', null, 'INTERACTIVE', 'Visualizer', 'https://jsoncrack.com', 'OPEN SOURCE', '35k+ ★', array['JSON', 'YAML', 'Visualization', 'APIs']::text[], array['Supports JSON, YAML, TOML, XML & CSV', 'Generate TypeScript types or JSON Schema', 'Great for inspecting complex API payloads']::text[], null, null, null, false, 'published'),
('res-regexr', 'regexr', 'RegExr', 'Interactive regular expression tester, explainer & cheatsheet.', 'Write and debug JavaScript/PCRE regular expressions with real-time token highlighting, plain-English explanations, and a searchable community pattern library.', 'dev-tool', 'TOOL', 'Multi-Language', array[]::text[], 'All Levels', null, 'WEB', 'Web Utility', 'https://regexr.com', 'FREE TOOL', 'Instant Debug', array['Regex', 'Parsing', 'Validation']::text[], array['Hover any token to see exactly what it matches', 'Built-in unit tests tab for edge cases', 'Community patterns for URLs, emails & semver']::text[], null, null, null, false, 'published'),
('res-playwright', 'playwright', 'Playwright', 'Reliable end-to-end testing & automation across Chromium, Firefox & WebKit.', 'Auto-waiting assertions, visual trace viewer, network interception, and interactive codegen recorder for modern web apps.', 'dev-tool', 'TOOL', 'JavaScript / TS', array[]::text[], 'Intermediate', 'INTERMEDIATE', 'WEB', 'Testing Framework', 'https://playwright.dev', 'TESTING', '68k+ ★', array['E2E Testing', 'Automation', 'CI/CD']::text[], array['Time-travel Trace Viewer for debugging flaky CI runs', 'Record tests directly by clicking in browser', 'Supports TypeScript, Python, Java & .NET']::text[], null, null, null, false, 'published'),
('res-supabase', 'supabase', 'Supabase', 'Open-source Postgres platform with Auth, Storage & Edge Functions.', 'Spin up a full PostgreSQL database with instant REST/GraphQL APIs, Row-Level Security, Realtime subscriptions, and vector pgvector search in minutes.', 'dev-tool', 'TOOL', 'DevOps', array[]::text[], 'All Levels', null, 'WEB', 'BaaS / Self-Host', 'https://supabase.com', 'OPEN SOURCE', '74k+ ★', array['Postgres', 'Auth', 'Database', 'pgvector']::text[], array['Generous free tier + full local Docker CLI', 'Auto-generated TypeScript database types', 'Built-in AI vector embeddings support']::text[], null, null, null, false, 'published'),
('res-bundlephobia', 'bundlephobia', 'Bundlephobia', 'Inspect minified + gzipped size and download time of npm packages.', 'Check the true bundle footprint, tree-shaking support, and dependency tree cost of any npm package before adding it to your frontend.', 'dev-tool', 'TOOL', 'JavaScript / TS', array[]::text[], 'All Levels', null, 'WEB', 'Web Utility', 'https://bundlephobia.com', 'PERFORMANCE', 'npm Insights', array['Performance', 'npm', 'Bundler', 'Vite']::text[], array['Shows 3G/4G download estimates instantly', 'Compares lighter alternative packages', 'Tracks bundle size across package versions']::text[], null, null, null, false, 'published'),
('res-caniuse', 'caniuse', 'Can I Use', 'Up-to-date browser support tables for HTML5, CSS & JS features.', 'Verify exact desktop and mobile browser compatibility for CSS Grid subgrid, View Transitions API, container queries, and modern Web APIs.', 'dev-tool', 'TOOL', 'UI / CSS', array[]::text[], 'All Levels', null, 'WEB', 'Compatibility DB', 'https://caniuse.com', 'ESSENTIAL', 'Live Telemetry', array['CSS', 'Browsers', 'Web APIs', 'Support']::text[], array['Global usage share percentages per feature', 'Notes known browser bugs & vendor prefixes', 'Tracks Baseline Web Platform features']::text[], null, null, null, false, 'published'),
('res-mermaid-live', 'mermaid-live', 'Mermaid Live Editor', 'Create flowcharts, sequence diagrams & ERDs straight from Markdown.', 'Write diagram-as-code in your browser and export crisp SVGs or Markdown blocks directly into GitHub READMEs and technical RFCs.', 'dev-tool', 'TOOL', 'Multi-Language', array[]::text[], 'All Levels', null, 'INTERACTIVE', 'Web Editor', 'https://mermaid.live', 'DIAGRAMS', '74k+ ★', array['Markdown', 'Diagrams', 'Docs', 'RFC']::text[], array['Flowcharts, sequence, Gantt, class & ER diagrams', 'Renders natively inside GitHub Markdown', 'One-click SVG & PNG export']::text[], null, null, null, false, 'published'),
('res-lucide', 'lucide', 'Lucide Icons', 'Crisp, consistent open-source SVG icon library for modern UIs.', '1,500+ pixel-accurate vector icons with tree-shakeable React, Vue, Svelte, and Figma packages and customizable stroke weights.', 'dev-tool', 'TOOL', 'UI / CSS', array[]::text[], 'All Levels', null, 'WEB', 'Icon Library', 'https://lucide.dev', 'UI / UX', '1,500+ Icons', array['Icons', 'SVG', 'React', 'Design']::text[], array['100% tree-shakeable ES modules', 'Copy SVG, JSX, or React component in one click', 'Consistent 24x24 grid & stroke geometry']::text[], null, null, null, false, 'published'),
('res-learn-exercism', 'learn-exercism', 'Exercism: Practice 80+ Languages', 'Learn by solving practical exercises with automated feedback and optional mentoring across a wide range of programming languages.', 'Learn by solving practical exercises with automated feedback and optional mentoring across a wide range of programming languages. This curated learning resource provides a practical entry point for studying Multi-Language, with examples and guidance from a trusted language or education community.', 'course-docs', 'DOC', 'Multi-Language', array[]::text[], 'All Levels', null, 'INTERACTIVE', 'Practice & Mentoring', 'https://exercism.org/tracks', 'FREE', 'Free resource', array['Multi-Language', 'Programming', 'Learning']::text[], array['Free to access online', 'Covers core language concepts with examples', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-learn-cpp', 'learn-cpp', 'LearnCpp.com', 'A free, detailed course that teaches modern C++ from first programs through compilation, debugging, and advanced language topics.', 'A free, detailed course that teaches modern C++ from first programs through compilation, debugging, and advanced language topics. This curated learning resource provides a practical entry point for studying C++, with examples and guidance from a trusted language or education community.', 'course-docs', 'DOC', 'C++', array[]::text[], 'All Levels', null, 'WEB', 'Free Course', 'https://www.learncpp.com/', 'FREE', 'Free resource', array['C++', 'Programming', 'Learning']::text[], array['Free to access online', 'Covers core language concepts with examples', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-learn-csharp', 'learn-csharp', 'C# for Beginners: Microsoft Learn', 'Interactive lessons introduce C# syntax, types, control flow, collections, and pattern matching.', 'Interactive lessons introduce C# syntax, types, control flow, collections, and pattern matching. This curated learning resource provides a practical entry point for studying C#, with examples and guidance from a trusted language or education community.', 'course-docs', 'DOC', 'C#', array[]::text[], 'Beginner', 'BEGINNER', 'WEB', 'Free Learning Path', 'https://learn.microsoft.com/en-us/dotnet/csharp/tour-of-csharp/tutorials/', 'FREE', 'Free resource', array['C#', 'Programming', 'Learning']::text[], array['Free to access online', 'Covers core language concepts with examples', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-learn-java', 'learn-java', 'Dev.java: Learn Java', 'Official Java tutorials covering first programs, language basics, object-oriented programming, collections, and the JDK.', 'Official Java tutorials covering first programs, language basics, object-oriented programming, collections, and the JDK. This curated learning resource provides a practical entry point for studying Java, with examples and guidance from a trusted language or education community.', 'course-docs', 'DOC', 'Java', array[]::text[], 'Beginner', 'BEGINNER', 'WEB', 'Official Tutorials', 'https://dev.java/learn/', 'FREE', 'Free resource', array['Java', 'Programming', 'Learning']::text[], array['Free to access online', 'Covers core language concepts with examples', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-learn-php', 'learn-php', 'PHP Manual: Getting Started', 'A practical introduction to PHP with first-page, forms, and next-step tutorials from the official manual.', 'A practical introduction to PHP with first-page, forms, and next-step tutorials from the official manual. This curated learning resource provides a practical entry point for studying PHP, with examples and guidance from a trusted language or education community.', 'course-docs', 'DOC', 'PHP', array[]::text[], 'Beginner', 'BEGINNER', 'WEB', 'Official Tutorial', 'https://www.php.net/manual/en/getting-started.php', 'FREE', 'Free resource', array['PHP', 'Programming', 'Learning']::text[], array['Free to access online', 'Covers core language concepts with examples', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-learn-ruby', 'learn-ruby', 'Ruby: Learn to Program', 'The Ruby community’s learning page links beginner guides, a browser-based first look, and the short Ruby in Twenty Minutes tutorial.', 'The Ruby community’s learning page links beginner guides, a browser-based first look, and the short Ruby in Twenty Minutes tutorial. This curated learning resource provides a practical entry point for studying Ruby, with examples and guidance from a trusted language or education community.', 'course-docs', 'DOC', 'Ruby', array[]::text[], 'Beginner', 'BEGINNER', 'WEB', 'Official Learning Guide', 'https://www.ruby-lang.org/en/documentation/', 'FREE', 'Free resource', array['Ruby', 'Programming', 'Learning']::text[], array['Free to access online', 'Covers core language concepts with examples', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-learn-swift', 'learn-swift', 'Swift.org: Getting Started', 'Begin with A Swift Tour, then follow project tutorials for command-line tools, libraries, web services, and Apple platforms.', 'Begin with A Swift Tour, then follow project tutorials for command-line tools, libraries, web services, and Apple platforms. This curated learning resource provides a practical entry point for studying Swift, with examples and guidance from a trusted language or education community.', 'course-docs', 'DOC', 'Swift', array[]::text[], 'Beginner', 'BEGINNER', 'WEB', 'Official Learning Path', 'https://www.swift.org/getting-started/', 'FREE', 'Free resource', array['Swift', 'Programming', 'Learning']::text[], array['Free to access online', 'Covers core language concepts with examples', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-learn-kotlin', 'learn-kotlin', 'Kotlin: Beginner Tour', 'Learn Kotlin fundamentals in the browser with guided lessons and exercises, then explore Android and multiplatform development.', 'Learn Kotlin fundamentals in the browser with guided lessons and exercises, then explore Android and multiplatform development. This curated learning resource provides a practical entry point for studying Kotlin, with examples and guidance from a trusted language or education community.', 'course-docs', 'DOC', 'Kotlin', array[]::text[], 'Beginner', 'BEGINNER', 'INTERACTIVE', 'Interactive Tutorial', 'https://kotlinlang.org/docs/kotlin-tour-welcome.html', 'FREE', 'Free resource', array['Kotlin', 'Programming', 'Learning']::text[], array['Free to access online', 'Covers core language concepts with examples', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-learn-dart', 'learn-dart', 'Dart: Learn the Language', 'The official Dart tutorial teaches the language by building an interactive command-line app, with an optional Flutter pathway.', 'The official Dart tutorial teaches the language by building an interactive command-line app, with an optional Flutter pathway. This curated learning resource provides a practical entry point for studying Dart, with examples and guidance from a trusted language or education community.', 'course-docs', 'DOC', 'Dart', array[]::text[], 'Beginner', 'BEGINNER', 'INTERACTIVE', 'Official Interactive Course', 'https://dart.dev/learn', 'FREE', 'Free resource', array['Dart', 'Programming', 'Learning']::text[], array['Free to access online', 'Covers core language concepts with examples', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-learn-scala', 'learn-scala', 'Scala 3 Book', 'A free, official introduction to Scala 3, from basic syntax and expressions to collections, object-oriented, and functional programming.', 'A free, official introduction to Scala 3, from basic syntax and expressions to collections, object-oriented, and functional programming. This curated learning resource provides a practical entry point for studying Scala, with examples and guidance from a trusted language or education community.', 'course-docs', 'DOC', 'Scala', array[]::text[], 'Beginner', 'BEGINNER', 'WEB', 'Free Online Book', 'https://docs.scala-lang.org/scala3/book/introduction.html', 'FREE', 'Free resource', array['Scala', 'Programming', 'Learning']::text[], array['Free to access online', 'Covers core language concepts with examples', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-learn-elixir', 'learn-elixir', 'Elixir: Getting Started', 'The official guide introduces Elixir syntax, data types, pattern matching, modules, and the interactive shell.', 'The official guide introduces Elixir syntax, data types, pattern matching, modules, and the interactive shell. This curated learning resource provides a practical entry point for studying Elixir, with examples and guidance from a trusted language or education community.', 'course-docs', 'DOC', 'Elixir', array[]::text[], 'Beginner', 'BEGINNER', 'WEB', 'Official Tutorial', 'https://elixir-lang.org/getting-started/introduction.html', 'FREE', 'Free resource', array['Elixir', 'Programming', 'Learning']::text[], array['Free to access online', 'Covers core language concepts with examples', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-learn-haskell', 'learn-haskell', 'Haskell.org: Learning Resources', 'A curated directory of free Haskell books, tutorials, and university courses, including the University of Pennsylvania’s CIS 194.', 'A curated directory of free Haskell books, tutorials, and university courses, including the University of Pennsylvania’s CIS 194. This curated learning resource provides a practical entry point for studying Haskell, with examples and guidance from a trusted language or education community.', 'course-docs', 'DOC', 'Haskell', array[]::text[], 'All Levels', null, 'WEB', 'Courses & Tutorials', 'https://www.haskell.org/documentation/', 'FREE', 'Free resource', array['Haskell', 'Programming', 'Learning']::text[], array['Free to access online', 'Covers core language concepts with examples', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-learn-clojure', 'learn-clojure', 'Clojure: Learn the Language', 'An official, exercise-based guide to Clojure syntax, functions, collections, flow control, and namespaces.', 'An official, exercise-based guide to Clojure syntax, functions, collections, flow control, and namespaces. This curated learning resource provides a practical entry point for studying Clojure, with examples and guidance from a trusted language or education community.', 'course-docs', 'DOC', 'Clojure', array[]::text[], 'Beginner', 'BEGINNER', 'WEB', 'Official Tutorial', 'https://clojure.org/guides/learn/clojure', 'FREE', 'Free resource', array['Clojure', 'Programming', 'Learning']::text[], array['Free to access online', 'Covers core language concepts with examples', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-learn-erlang', 'learn-erlang', 'Erlang: Getting Started', 'The Erlang/OTP guide walks through the language and runtime foundations used for concurrent, fault-tolerant systems.', 'The Erlang/OTP guide walks through the language and runtime foundations used for concurrent, fault-tolerant systems. This curated learning resource provides a practical entry point for studying Erlang, with examples and guidance from a trusted language or education community.', 'course-docs', 'DOC', 'Erlang', array[]::text[], 'Intermediate', 'INTERMEDIATE', 'WEB', 'Official Tutorial', 'https://www.erlang.org/docs/25/getting_started/users_guide.html', 'FREE', 'Free resource', array['Erlang', 'Programming', 'Learning']::text[], array['Free to access online', 'Covers core language concepts with examples', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-learn-ocaml', 'learn-ocaml', 'A Tour of OCaml', 'Explore OCaml values, expressions, lists, functions, and pattern matching through examples in the official documentation.', 'Explore OCaml values, expressions, lists, functions, and pattern matching through examples in the official documentation. This curated learning resource provides a practical entry point for studying OCaml, with examples and guidance from a trusted language or education community.', 'course-docs', 'DOC', 'OCaml', array[]::text[], 'Beginner', 'BEGINNER', 'WEB', 'Official Tutorial', 'https://ocaml.org/docs/tour-of-ocaml', 'FREE', 'Free resource', array['OCaml', 'Programming', 'Learning']::text[], array['Free to access online', 'Covers core language concepts with examples', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-learn-fsharp', 'learn-fsharp', 'F# Tutorials: Microsoft Learn', 'Learn F# through guided tutorials on the language, functional programming, data, and .NET application development.', 'Learn F# through guided tutorials on the language, functional programming, data, and .NET application development. This curated learning resource provides a practical entry point for studying F#, with examples and guidance from a trusted language or education community.', 'course-docs', 'DOC', 'F#', array[]::text[], 'Beginner', 'BEGINNER', 'WEB', 'Free Learning Path', 'https://learn.microsoft.com/en-us/dotnet/fsharp/tour', 'FREE', 'Free resource', array['F#', 'Programming', 'Learning']::text[], array['Free to access online', 'Covers core language concepts with examples', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-learn-julia', 'learn-julia', 'Julia: Learn and Teach', 'The Julia project’s learning hub links free beginner courses, tutorials, and material for scientific and high-performance computing.', 'The Julia project’s learning hub links free beginner courses, tutorials, and material for scientific and high-performance computing. This curated learning resource provides a practical entry point for studying Julia, with examples and guidance from a trusted language or education community.', 'course-docs', 'DOC', 'Julia', array[]::text[], 'All Levels', null, 'WEB', 'Courses & Tutorials', 'https://julialang.org/learning/', 'FREE', 'Free resource', array['Julia', 'Programming', 'Learning']::text[], array['Free to access online', 'Covers core language concepts with examples', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-learn-r', 'learn-r', 'swirl: Interactive R Programming', 'Learn R by completing interactive lessons in the R console, including a beginner course on programming fundamentals.', 'Learn R by completing interactive lessons in the R console, including a beginner course on programming fundamentals. This curated learning resource provides a practical entry point for studying R, with examples and guidance from a trusted language or education community.', 'course-docs', 'DOC', 'R', array[]::text[], 'Beginner', 'BEGINNER', 'INTERACTIVE', 'Interactive Course', 'https://swirlstats.com/scn/rprog.html', 'FREE', 'Free resource', array['R', 'Programming', 'Learning']::text[], array['Free to access online', 'Covers core language concepts with examples', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-learn-matlab', 'learn-matlab', 'MATLAB Onramp', 'MathWorks’ self-paced interactive course introduces MATLAB syntax, variables, plots, and basic data analysis.', 'MathWorks’ self-paced interactive course introduces MATLAB syntax, variables, plots, and basic data analysis. This curated learning resource provides a practical entry point for studying MATLAB, with examples and guidance from a trusted language or education community.', 'course-docs', 'DOC', 'MATLAB', array[]::text[], 'Beginner', 'BEGINNER', 'INTERACTIVE', 'Interactive Course', 'https://matlabacademy.mathworks.com/details/matlab-onramp/gettingstarted', 'FREE', 'Free resource', array['MATLAB', 'Programming', 'Learning']::text[], array['Free to access online', 'Covers core language concepts with examples', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-learn-lua', 'learn-lua', 'Programming in Lua', 'An online edition of the first edition of the book by Lua’s chief architect, with a detailed introduction and practical examples.', 'An online edition of the first edition of the book by Lua’s chief architect, with a detailed introduction and practical examples. This curated learning resource provides a practical entry point for studying Lua, with examples and guidance from a trusted language or education community.', 'course-docs', 'DOC', 'Lua', array[]::text[], 'Intermediate', 'INTERMEDIATE', 'WEB', 'Free Online Book', 'https://www.lua.org/pil/contents.html', 'FREE', 'Free resource', array['Lua', 'Programming', 'Learning']::text[], array['Free to access online', 'Covers core language concepts with examples', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-learn-perl', 'learn-perl', 'Perl: perlintro', 'A concise introduction to Perl syntax, data types, control structures, regular expressions, and modules.', 'A concise introduction to Perl syntax, data types, control structures, regular expressions, and modules. This curated learning resource provides a practical entry point for studying Perl, with examples and guidance from a trusted language or education community.', 'course-docs', 'DOC', 'Perl', array[]::text[], 'Beginner', 'BEGINNER', 'WEB', 'Official Tutorial', 'https://perldoc.perl.org/perlintro', 'FREE', 'Free resource', array['Perl', 'Programming', 'Learning']::text[], array['Free to access online', 'Covers core language concepts with examples', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-learn-zig', 'learn-zig', 'Zig: Learn and Get Started', 'The Zig project’s learning hub links getting-started guides, language references, and hands-on exercises.', 'The Zig project’s learning hub links getting-started guides, language references, and hands-on exercises. This curated learning resource provides a practical entry point for studying Zig, with examples and guidance from a trusted language or education community.', 'course-docs', 'DOC', 'Zig', array[]::text[], 'Intermediate', 'INTERMEDIATE', 'WEB', 'Official Learning Guide', 'https://ziglang.org/learn/', 'FREE', 'Free resource', array['Zig', 'Programming', 'Learning']::text[], array['Free to access online', 'Covers core language concepts with examples', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-learn-fortran', 'learn-fortran', 'Fortran-lang: Learn Fortran', 'Community-maintained learning material includes a quickstart, environment setup, and an in-browser playground.', 'Community-maintained learning material includes a quickstart, environment setup, and an in-browser playground. This curated learning resource provides a practical entry point for studying Fortran, with examples and guidance from a trusted language or education community.', 'course-docs', 'DOC', 'Fortran', array[]::text[], 'Beginner', 'BEGINNER', 'INTERACTIVE', 'Tutorial & Playground', 'https://fortran-lang.org/learn/', 'FREE', 'Free resource', array['Fortran', 'Programming', 'Learning']::text[], array['Free to access online', 'Covers core language concepts with examples', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-learn-solidity', 'learn-solidity', 'Solidity: Official Documentation', 'Learn smart-contract development from the Solidity language documentation, including Solidity by Example and the language guide.', 'Learn smart-contract development from the Solidity language documentation, including Solidity by Example and the language guide. This curated learning resource provides a practical entry point for studying Solidity, with examples and guidance from a trusted language or education community.', 'course-docs', 'DOC', 'Solidity', array[]::text[], 'Intermediate', 'INTERMEDIATE', 'WEB', 'Official Documentation', 'https://docs.soliditylang.org/en/latest/', 'FREE', 'Free resource', array['Solidity', 'Programming', 'Learning']::text[], array['Free to access online', 'Covers core language concepts with examples', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-learn-groovy', 'learn-groovy', 'Apache Groovy: Documentation', 'The official Groovy documentation introduces the language, its syntax, and how it works with the Java platform.', 'The official Groovy documentation introduces the language, its syntax, and how it works with the Java platform. This curated learning resource provides a practical entry point for studying Groovy, with examples and guidance from a trusted language or education community.', 'course-docs', 'DOC', 'Groovy', array[]::text[], 'Beginner', 'BEGINNER', 'WEB', 'Official Documentation', 'https://groovy-lang.org/documentation.html', 'FREE', 'Free resource', array['Groovy', 'Programming', 'Learning']::text[], array['Free to access online', 'Covers core language concepts with examples', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-learn-shell', 'learn-shell', 'The Linux Command Line: Learning the Shell', 'A free, approachable guide to shell basics, command-line navigation, files, and common utilities.', 'A free, approachable guide to shell basics, command-line navigation, files, and common utilities. This curated learning resource provides a practical entry point for studying Bash / Shell, with examples and guidance from a trusted language or education community.', 'course-docs', 'DOC', 'Bash / Shell', array[]::text[], 'Beginner', 'BEGINNER', 'WEB', 'Free Course', 'https://linuxcommand.org/lc3_learning_the_shell.php', 'FREE', 'Free resource', array['Bash / Shell', 'Programming', 'Learning']::text[], array['Free to access online', 'Covers core language concepts with examples', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-learn-java-roadmap', 'learn-java-roadmap', 'Java Developer Roadmap', 'A focused learning path for Java language fundamentals, JVM skills, backend development, and production practices.', 'A focused learning path for Java language fundamentals, JVM skills, backend development, and production practices. This curated learning resource provides a practical entry point for studying Java, with examples and guidance from a trusted language or education community.', 'roadmap', 'ROADMAP', 'Java', array[]::text[], 'All Levels', null, 'INTERACTIVE', 'Interactive Roadmap', 'https://roadmap.sh/java', 'ROADMAP', 'Free resource', array['Java', 'Programming', 'Learning']::text[], array['Free to access online', 'Covers core language concepts with examples', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-learn-cpp-roadmap', 'learn-cpp-roadmap', 'C++ Developer Roadmap', 'A focused path for modern C++, core language skills, systems concepts, and project work.', 'A focused path for modern C++, core language skills, systems concepts, and project work. This curated learning resource provides a practical entry point for studying C++, with examples and guidance from a trusted language or education community.', 'roadmap', 'ROADMAP', 'C++', array[]::text[], 'All Levels', null, 'INTERACTIVE', 'Interactive Roadmap', 'https://roadmap.sh/cpp', 'ROADMAP', 'Free resource', array['C++', 'Programming', 'Learning']::text[], array['Free to access online', 'Covers core language concepts with examples', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-learn-java-giraffe-playlist', 'learn-java-giraffe-playlist', 'Java Tutorial Playlist: Giraffe Academy', 'A 38-part beginner series covering Java fundamentals, classes, collections, and object-oriented programming.', 'A 38-part beginner series covering Java fundamentals, classes, collections, and object-oriented programming. This curated learning resource provides a practical entry point for studying Java, with examples and guidance from a trusted language or education community.', 'course-docs', 'DOC', 'Java', array[]::text[], 'Beginner', 'BEGINNER', 'VIDEO', 'YouTube Playlist', 'https://www.youtube.com/playlist?list=PLLAZ4kZ9dFpPpdR_9IQBUDLjYalvdrGGb', 'FREE', 'Free resource', array['Java', 'Programming', 'Learning']::text[], array['Free to access online', 'Covers core language concepts with examples', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-learn-cpp-cherno-playlist', 'learn-cpp-cherno-playlist', 'C++ Playlist: The Cherno', 'A popular video series covering C++ foundations, language features, and practical systems-oriented concepts.', 'A popular video series covering C++ foundations, language features, and practical systems-oriented concepts. This curated learning resource provides a practical entry point for studying C++, with examples and guidance from a trusted language or education community.', 'course-docs', 'DOC', 'C++', array[]::text[], 'Beginner', 'BEGINNER', 'VIDEO', 'YouTube Playlist', 'https://www.youtube.com/playlist?list=PLlrATfBNZ98dudnM48yfGUldqGD0S4FFb', 'FREE', 'Free resource', array['C++', 'Programming', 'Learning']::text[], array['Free to access online', 'Covers core language concepts with examples', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-learn-cpp-freecodecamp-course', 'learn-cpp-freecodecamp-course', 'C++ Full Course: freeCodeCamp', 'A long-form course that works through modern C++ from the basics into object-oriented programming and core language features.', 'A long-form course that works through modern C++ from the basics into object-oriented programming and core language features. This curated learning resource provides a practical entry point for studying C++, with examples and guidance from a trusted language or education community.', 'course-docs', 'DOC', 'C++', array[]::text[], 'Beginner', 'BEGINNER', 'VIDEO', 'YouTube Full Course', 'https://www.youtube.com/watch?v=8jLOx1hD3_o', 'FREE', 'Free resource', array['C++', 'Programming', 'Learning']::text[], array['Free to access online', 'Covers core language concepts with examples', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-learn-javascript-microsoft-playlist', 'learn-javascript-microsoft-playlist', 'Beginner Series to JavaScript: Microsoft', 'A structured playlist from Microsoft Developer covering JavaScript fundamentals through short lessons.', 'A structured playlist from Microsoft Developer covering JavaScript fundamentals through short lessons. This curated learning resource provides a practical entry point for studying JavaScript / TS, with examples and guidance from a trusted language or education community.', 'course-docs', 'DOC', 'JavaScript / TS', array[]::text[], 'Beginner', 'BEGINNER', 'VIDEO', 'YouTube Playlist', 'https://www.youtube.com/playlist?list=PLlrxD0HtieHhW0NCG7M536uHGOtJ95Ut2', 'FREE', 'Free resource', array['JavaScript / TS', 'Programming', 'Learning']::text[], array['Free to access online', 'Covers core language concepts with examples', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-learn-python-freecodecamp-playlist', 'learn-python-freecodecamp-playlist', 'Python Tutorials: freeCodeCamp', 'A collection of Python lessons and full courses from the freeCodeCamp.org learning channel.', 'A collection of Python lessons and full courses from the freeCodeCamp.org learning channel. This curated learning resource provides a practical entry point for studying Python, with examples and guidance from a trusted language or education community.', 'course-docs', 'DOC', 'Python', array[]::text[], 'Beginner', 'BEGINNER', 'VIDEO', 'YouTube Playlist', 'https://www.youtube.com/playlist?list=PLWKjhJtqVAbnqBxcdjVGgT3uVR10bzTEB', 'FREE', 'Free resource', array['Python', 'Programming', 'Learning']::text[], array['Free to access online', 'Covers core language concepts with examples', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-learn-go-netninja-playlist', 'learn-go-netninja-playlist', 'Go Tutorials: The Net Ninja', 'A sequential video series for learning Go syntax and building a foundation in the language.', 'A sequential video series for learning Go syntax and building a foundation in the language. This curated learning resource provides a practical entry point for studying Go, with examples and guidance from a trusted language or education community.', 'course-docs', 'DOC', 'Go', array[]::text[], 'Beginner', 'BEGINNER', 'VIDEO', 'YouTube Playlist', 'https://www.youtube.com/playlist?list=PL4cUxeGkcC9gC88BEo9czgyS72A3doDeM', 'FREE', 'Free resource', array['Go', 'Programming', 'Learning']::text[], array['Free to access online', 'Covers core language concepts with examples', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-learn-php-playlist', 'learn-php-playlist', 'PHP Tutorials: Traversy Media', 'A practical video series introducing PHP and common web development workflows.', 'A practical video series introducing PHP and common web development workflows. This curated learning resource provides a practical entry point for studying PHP, with examples and guidance from a trusted language or education community.', 'course-docs', 'DOC', 'PHP', array[]::text[], 'Beginner', 'BEGINNER', 'VIDEO', 'YouTube Playlist', 'https://www.youtube.com/playlist?list=PLr3d3QYzkw2xabQRUpcZ_IBk9W50M9pe-', 'FREE', 'Free resource', array['PHP', 'Programming', 'Learning']::text[], array['Free to access online', 'Covers core language concepts with examples', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-learn-java-algorithms', 'learn-java-algorithms', 'TheAlgorithms/Java', 'Open-source Java implementations of algorithms and data structures for reading, practice, and contribution.', 'Open-source Java implementations of algorithms and data structures for reading, practice, and contribution. This curated learning resource provides a practical entry point for studying Java, with examples and guidance from a trusted language or education community.', 'github-repo', 'REPO', 'Java', array[]::text[], 'All Levels', null, 'WEB', 'GitHub Repository', 'https://github.com/TheAlgorithms/Java', 'OPEN SOURCE', 'Open-source project', array['Java', 'Programming', 'Learning']::text[], array['Free to access online', 'Covers core language concepts with examples', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-learn-cpp-algorithms', 'learn-cpp-algorithms', 'TheAlgorithms/C-Plus-Plus', 'An open-source collection of C++ algorithms and data structures for study and contribution.', 'An open-source collection of C++ algorithms and data structures for study and contribution. This curated learning resource provides a practical entry point for studying C++, with examples and guidance from a trusted language or education community.', 'github-repo', 'REPO', 'C++', array[]::text[], 'All Levels', null, 'WEB', 'GitHub Repository', 'https://github.com/TheAlgorithms/C-Plus-Plus', 'OPEN SOURCE', 'Open-source project', array['C++', 'Programming', 'Learning']::text[], array['Free to access online', 'Covers core language concepts with examples', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-learn-algorithms-multilang', 'learn-algorithms-multilang', 'TheAlgorithms: Multi-language Repositories', 'Explore open-source algorithm and data structure repositories across C, C++, Java, Python, Rust, Go, Kotlin, Swift, and many more languages.', 'Explore open-source algorithm and data structure repositories across C, C++, Java, Python, Rust, Go, Kotlin, Swift, and many more languages. This curated learning resource provides a practical entry point for studying Multi-Language, with examples and guidance from a trusted language or education community.', 'github-repo', 'REPO', 'Multi-Language', array[]::text[], 'All Levels', null, 'WEB', 'GitHub Organization', 'https://github.com/TheAlgorithms', 'OPEN SOURCE', 'Open-source project', array['Multi-Language', 'Programming', 'Learning']::text[], array['Free to access online', 'Covers core language concepts with examples', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-dsa-mit-6006', 'dsa-mit-6006', 'MIT OpenCourseWare: Introduction to Algorithms', 'University course with lecture videos and material on data structures, graph algorithms, dynamic programming, and complexity.', 'University course with lecture videos and material on data structures, graph algorithms, dynamic programming, and complexity. Concepts and practice apply across programming languages, including Java, C++, Python, JavaScript, C#, Go, Rust, and more.', 'dsa', 'DOC', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'WEB', 'Free University Course', 'https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/lecture-videos/', 'DSA', 'Free resource', array['DSA', 'Algorithms', 'Data Structures', 'MIT', 'Lectures']::text[], array['Useful across supported programming languages', 'Covers practical data structures or algorithm techniques', 'Suitable for self-paced study and practice']::text[], null, null, null, false, 'published'),
('res-dsa-opendsa', 'dsa-opendsa', 'OpenDSA Interactive Textbooks', 'Free interactive textbooks combine explanations, algorithm visualizations, and exercises for data structures and algorithms.', 'Free interactive textbooks combine explanations, algorithm visualizations, and exercises for data structures and algorithms. Concepts and practice apply across programming languages, including Java, C++, Python, JavaScript, C#, Go, Rust, and more.', 'dsa', 'DOC', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'INTERACTIVE', 'Interactive Textbook', 'https://opendsa.org/home/books', 'DSA', 'Free resource', array['DSA', 'Algorithms', 'Data Structures', 'Visualizations', 'Exercises']::text[], array['Useful across supported programming languages', 'Covers practical data structures or algorithm techniques', 'Suitable for self-paced study and practice']::text[], null, null, null, false, 'published'),
('res-dsa-princeton-algs4', 'dsa-princeton-algs4', 'Princeton Algorithms, 4th Edition', 'Lecture material, programming assignments, code, and references accompanying Princeton’s Algorithms course.', 'Lecture material, programming assignments, code, and references accompanying Princeton’s Algorithms course. Concepts and practice apply across programming languages, including Java, C++, Python, JavaScript, C#, Go, Rust, and more.', 'dsa', 'DOC', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'WEB', 'Course & Reference', 'https://algs4.cs.princeton.edu/home/', 'DSA', 'Free resource', array['DSA', 'Algorithms', 'Data Structures', 'Princeton', 'Java']::text[], array['Useful across supported programming languages', 'Covers practical data structures or algorithm techniques', 'Suitable for self-paced study and practice']::text[], null, null, null, false, 'published'),
('res-dsa-cp-algorithms', 'dsa-cp-algorithms', 'CP-Algorithms', 'Detailed reference articles on graph algorithms, data structures, strings, algebra, and competitive programming techniques.', 'Detailed reference articles on graph algorithms, data structures, strings, algebra, and competitive programming techniques. Concepts and practice apply across programming languages, including Java, C++, Python, JavaScript, C#, Go, Rust, and more.', 'dsa', 'DOC', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'WEB', 'Reference & Notes', 'https://cp-algorithms.com/', 'DSA', 'Free resource', array['DSA', 'Algorithms', 'Data Structures', 'Competitive Programming']::text[], array['Useful across supported programming languages', 'Covers practical data structures or algorithm techniques', 'Suitable for self-paced study and practice']::text[], null, null, null, false, 'published'),
('res-dsa-visualgo', 'dsa-visualgo', 'VisuAlgo', 'Interactive visualizations help explain sorting, trees, graphs, and other core algorithms step by step.', 'Interactive visualizations help explain sorting, trees, graphs, and other core algorithms step by step. Concepts and practice apply across programming languages, including Java, C++, Python, JavaScript, C#, Go, Rust, and more.', 'dsa', 'DOC', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'INTERACTIVE', 'Algorithm Visualizer', 'https://visualgo.net/en', 'DSA', 'Free resource', array['DSA', 'Algorithms', 'Data Structures', 'Visualizations']::text[], array['Useful across supported programming languages', 'Covers practical data structures or algorithm techniques', 'Suitable for self-paced study and practice']::text[], null, null, null, false, 'published'),
('res-dsa-algorithm-visualizer', 'dsa-algorithm-visualizer', 'Algorithm Visualizer', 'Explore and create animations of algorithms, from sorting and searching to graph traversal.', 'Explore and create animations of algorithms, from sorting and searching to graph traversal. Concepts and practice apply across programming languages, including Java, C++, Python, JavaScript, C#, Go, Rust, and more.', 'dsa', 'DOC', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'INTERACTIVE', 'Algorithm Visualizer', 'https://algorithm-visualizer.org/', 'DSA', 'Free resource', array['DSA', 'Algorithms', 'Data Structures', 'Visualizations', 'Open Source']::text[], array['Useful across supported programming languages', 'Covers practical data structures or algorithm techniques', 'Suitable for self-paced study and practice']::text[], null, null, null, false, 'published'),
('res-dsa-neetcode-roadmap', 'dsa-neetcode-roadmap', 'NeetCode Roadmap', 'Topic-based path through common interview patterns, with curated problems organized by prerequisite and difficulty.', 'Topic-based path through common interview patterns, with curated problems organized by prerequisite and difficulty. Concepts and practice apply across programming languages, including Java, C++, Python, JavaScript, C#, Go, Rust, and more.', 'dsa', 'DOC', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'INTERACTIVE', 'Practice Roadmap', 'https://neetcode.io/roadmap', 'DSA', 'Free resource', array['DSA', 'Algorithms', 'Data Structures', 'Interview Prep']::text[], array['Useful across supported programming languages', 'Covers practical data structures or algorithm techniques', 'Suitable for self-paced study and practice']::text[], null, null, null, false, 'published'),
('res-dsa-leetcode', 'dsa-leetcode', 'LeetCode Problem Set', 'Practice coding problems by topic and difficulty, and submit solutions in a wide range of programming languages.', 'Practice coding problems by topic and difficulty, and submit solutions in a wide range of programming languages. Concepts and practice apply across programming languages, including Java, C++, Python, JavaScript, C#, Go, Rust, and more.', 'dsa', 'DOC', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'INTERACTIVE', 'Practice Platform', 'https://leetcode.com/problemset/', 'DSA', 'Free resource', array['DSA', 'Algorithms', 'Data Structures', 'Problems', 'Interview Prep']::text[], array['Useful across supported programming languages', 'Covers practical data structures or algorithm techniques', 'Suitable for self-paced study and practice']::text[], null, null, null, false, 'published'),
('res-dsa-hackerrank', 'dsa-hackerrank', 'HackerRank Algorithms', 'Structured algorithm challenges across domains including implementation, strings, sorting, search, graphs, and dynamic programming.', 'Structured algorithm challenges across domains including implementation, strings, sorting, search, graphs, and dynamic programming. Concepts and practice apply across programming languages, including Java, C++, Python, JavaScript, C#, Go, Rust, and more.', 'dsa', 'DOC', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'INTERACTIVE', 'Practice Platform', 'https://www.hackerrank.com/domains/algorithms', 'DSA', 'Free resource', array['DSA', 'Algorithms', 'Data Structures', 'Problems']::text[], array['Useful across supported programming languages', 'Covers practical data structures or algorithm techniques', 'Suitable for self-paced study and practice']::text[], null, null, null, false, 'published'),
('res-dsa-cses', 'dsa-cses', 'CSES Problem Set', 'A carefully organized collection of algorithmic problems spanning introductory techniques, graph algorithms, range queries, and advanced topics.', 'A carefully organized collection of algorithmic problems spanning introductory techniques, graph algorithms, range queries, and advanced topics. Concepts and practice apply across programming languages, including Java, C++, Python, JavaScript, C#, Go, Rust, and more.', 'dsa', 'DOC', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'INTERACTIVE', 'Practice Platform', 'https://cses.fi/problemset/', 'DSA', 'Free resource', array['DSA', 'Algorithms', 'Data Structures', 'Competitive Programming']::text[], array['Useful across supported programming languages', 'Covers practical data structures or algorithm techniques', 'Suitable for self-paced study and practice']::text[], null, null, null, false, 'published'),
('res-dsa-codeforces', 'dsa-codeforces', 'Codeforces Problemset', 'Searchable archive of competitive programming problems with tags, ratings, and language-flexible submissions.', 'Searchable archive of competitive programming problems with tags, ratings, and language-flexible submissions. Concepts and practice apply across programming languages, including Java, C++, Python, JavaScript, C#, Go, Rust, and more.', 'dsa', 'DOC', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'INTERACTIVE', 'Practice Platform', 'https://codeforces.com/problemset', 'DSA', 'Free resource', array['DSA', 'Algorithms', 'Data Structures', 'Competitive Programming']::text[], array['Useful across supported programming languages', 'Covers practical data structures or algorithm techniques', 'Suitable for self-paced study and practice']::text[], null, null, null, false, 'published'),
('res-dsa-gfg-dsa', 'dsa-gfg-dsa', 'GeeksforGeeks: DSA Tutorial', 'Topic-based explanations and examples for foundational data structures, algorithms, and interview preparation.', 'Topic-based explanations and examples for foundational data structures, algorithms, and interview preparation. Concepts and practice apply across programming languages, including Java, C++, Python, JavaScript, C#, Go, Rust, and more.', 'dsa', 'DOC', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'WEB', 'Tutorial & Reference', 'https://www.geeksforgeeks.org/learn-data-structures-and-algorithms-dsa-tutorial/', 'DSA', 'Free resource', array['DSA', 'Algorithms', 'Data Structures', 'Tutorial']::text[], array['Useful across supported programming languages', 'Covers practical data structures or algorithm techniques', 'Suitable for self-paced study and practice']::text[], null, null, null, false, 'published'),
('res-dsa-williampfiset', 'dsa-williampfiset', 'William Fiset: Data Structures Playlist', 'A detailed video series progressing from Big-O and basic structures through trees, hashing, union-find, and advanced structures.', 'A detailed video series progressing from Big-O and basic structures through trees, hashing, union-find, and advanced structures. Concepts and practice apply across programming languages, including Java, C++, Python, JavaScript, C#, Go, Rust, and more.', 'dsa', 'DOC', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'VIDEO', 'YouTube Playlist', 'https://www.youtube.com/playlist?list=PLDV1Zeh2NRsB6SWUrDFW2RmDotAfPbeHu', 'VIDEO COURSE', 'Free resource', array['DSA', 'Algorithms', 'Data Structures', 'Video', 'Java']::text[], array['Useful across supported programming languages', 'Covers practical data structures or algorithm techniques', 'Suitable for self-paced study and practice']::text[], null, null, null, false, 'published'),
('res-dsa-the-algorithms', 'dsa-the-algorithms', 'TheAlgorithms: Multi-Language Implementations', 'Open-source implementations of algorithms and data structures across many languages, useful for comparing approaches and studying code.', 'Open-source implementations of algorithms and data structures across many languages, useful for comparing approaches and studying code. Concepts and practice apply across programming languages, including Java, C++, Python, JavaScript, C#, Go, Rust, and more.', 'dsa', 'DOC', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'WEB', 'GitHub Organization', 'https://github.com/TheAlgorithms', 'DSA', 'Free resource', array['DSA', 'Algorithms', 'Data Structures', 'GitHub', 'Code Examples']::text[], array['Useful across supported programming languages', 'Covers practical data structures or algorithm techniques', 'Suitable for self-paced study and practice']::text[], null, null, null, false, 'published'),
('res-dsa-williamfiset-repo', 'dsa-williamfiset-repo', 'William Fiset Algorithms Repository', 'Source code and implementations that accompany data structure and graph algorithm lessons.', 'Source code and implementations that accompany data structure and graph algorithm lessons. Concepts and practice apply across programming languages, including Java, C++, Python, JavaScript, C#, Go, Rust, and more.', 'dsa', 'DOC', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'WEB', 'GitHub Repository', 'https://github.com/williamfiset/algorithms', 'DSA', 'Free resource', array['DSA', 'Algorithms', 'Data Structures', 'GitHub', 'Java']::text[], array['Useful across supported programming languages', 'Covers practical data structures or algorithm techniques', 'Suitable for self-paced study and practice']::text[], null, null, null, false, 'published'),
('res-dsa-freecodecamp-dsa', 'dsa-freecodecamp-dsa', 'freeCodeCamp: Data Structures & Algorithms Course', 'Long-form video course covering common data structures and algorithm fundamentals with worked examples.', 'Long-form video course covering common data structures and algorithm fundamentals with worked examples. Concepts and practice apply across programming languages, including Java, C++, Python, JavaScript, C#, Go, Rust, and more.', 'dsa', 'DOC', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'VIDEO', 'YouTube Course', 'https://www.youtube.com/watch?v=RBSGKlAvoiM', 'VIDEO COURSE', 'Free resource', array['DSA', 'Algorithms', 'Data Structures', 'Video']::text[], array['Useful across supported programming languages', 'Covers practical data structures or algorithm techniques', 'Suitable for self-paced study and practice']::text[], null, null, null, false, 'published'),
('res-extra-openstax-intro-cs', 'extra-openstax-intro-cs', 'Introduction to Computer Science — OpenStax', 'A broad introduction to computational thinking, algorithms, software, data, and responsible computing.', 'A broad introduction to computational thinking, algorithms, software, data, and responsible computing. Open this resource from its publisher or maintainer for the full material and current version.', 'handbook', 'DOC', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'Beginner', 'BEGINNER', 'WEB', 'Open Textbook', 'https://openstax.org/books/introduction-computer-science/pages/preface', 'OPEN BOOK', 'Curated learning resource', array['Books', 'Multi-Language', 'Computer Science', 'OpenStax']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-openstax-python', 'extra-openstax-python', 'Introduction to Python Programming — OpenStax', 'A complete introductory Python textbook covering expressions, control flow, functions, collections, and classes.', 'A complete introductory Python textbook covering expressions, control flow, functions, collections, and classes. Open this resource from its publisher or maintainer for the full material and current version.', 'handbook', 'DOC', 'Python', array['Python']::text[], 'Beginner', 'BEGINNER', 'WEB', 'Open Textbook', 'https://openstax.org/books/introduction-python-programming/pages/preface', 'OPEN BOOK', 'Curated learning resource', array['Books', 'Python', 'OpenStax']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-openstax-data-science', 'extra-openstax-data-science', 'Principles of Data Science — OpenStax', 'An applied introduction to data science concepts, workflows, and responsible analysis.', 'An applied introduction to data science concepts, workflows, and responsible analysis. Open this resource from its publisher or maintainer for the full material and current version.', 'handbook', 'DOC', 'AI / ML', array['AI / ML']::text[], 'Beginner', 'BEGINNER', 'WEB', 'Open Textbook', 'https://openstax.org/details/books/principles-data-science', 'OPEN BOOK', 'Curated learning resource', array['Books', 'AI / ML', 'Data Science', 'OpenStax']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-openstax-information-systems', 'extra-openstax-information-systems', 'Foundations of Information Systems — OpenStax', 'A textbook on information systems, databases, networks, cloud computing, and digital organizations.', 'A textbook on information systems, databases, networks, cloud computing, and digital organizations. Open this resource from its publisher or maintainer for the full material and current version.', 'handbook', 'DOC', 'DevOps', array['DevOps']::text[], 'Beginner', 'BEGINNER', 'WEB', 'Open Textbook', 'https://openstax.org/books/foundations-information-systems/pages/preface', 'OPEN BOOK', 'Curated learning resource', array['Books', 'DevOps', 'Information Systems', 'OpenStax']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-openstax-workplace-skills', 'extra-openstax-workplace-skills', 'Workplace Software and Skills — OpenStax', 'Practical study material for workplace software, data, collaboration, and digital skills.', 'Practical study material for workplace software, data, collaboration, and digital skills. Open this resource from its publisher or maintainer for the full material and current version.', 'handbook', 'DOC', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'Beginner', 'BEGINNER', 'WEB', 'Open Textbook', 'https://openstax.org/details/books/workplace-software-and-skills', 'OPEN BOOK', 'Curated learning resource', array['Books', 'Multi-Language', 'Study Material', 'OpenStax']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-think-python', 'extra-think-python', 'Think Python, 2nd Edition', 'A hands-on introduction to programming with Python, designed for readers with no prior experience.', 'A hands-on introduction to programming with Python, designed for readers with no prior experience. Open this resource from its publisher or maintainer for the full material and current version.', 'handbook', 'DOC', 'Python', array['Python']::text[], 'Beginner', 'BEGINNER', 'PDF', 'PDF Book', 'https://greenteapress.com/thinkpython2/thinkpython2.pdf', 'OPEN BOOK', 'Curated learning resource', array['Books', 'Python', 'PDF', 'Green Tea Press']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-think-java', 'extra-think-java', 'Think Java, 2nd Edition', 'An introduction to computational thinking and Java programming with exercises and worked examples.', 'An introduction to computational thinking and Java programming with exercises and worked examples. Open this resource from its publisher or maintainer for the full material and current version.', 'handbook', 'DOC', 'Java', array['Java']::text[], 'Beginner', 'BEGINNER', 'PDF', 'PDF Book', 'https://greenteapress.com/thinkjava7/thinkjava.pdf', 'OPEN BOOK', 'Curated learning resource', array['Books', 'Java', 'PDF', 'Green Tea Press']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-think-cpp', 'extra-think-cpp', 'How to Think Like a Computer Scientist: C++', 'A free introduction to C++ programming and core computer science concepts.', 'A free introduction to C++ programming and core computer science concepts. Open this resource from its publisher or maintainer for the full material and current version.', 'handbook', 'DOC', 'C++', array['C++']::text[], 'Beginner', 'BEGINNER', 'PDF', 'PDF Book', 'https://greenteapress.com/thinkcpp/thinkcpp.pdf', 'OPEN BOOK', 'Curated learning resource', array['Books', 'C++', 'PDF', 'Green Tea Press']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-think-stats', 'extra-think-stats', 'Think Stats, 2nd Edition', 'Probability and statistics for programmers, taught through data exploration and Python examples.', 'Probability and statistics for programmers, taught through data exploration and Python examples. Open this resource from its publisher or maintainer for the full material and current version.', 'handbook', 'DOC', 'Python', array['Python']::text[], 'Intermediate', 'INTERMEDIATE', 'PDF', 'PDF Book', 'https://greenteapress.com/thinkstats2/thinkstats2.pdf', 'OPEN BOOK', 'Curated learning resource', array['Books', 'Python', 'Statistics', 'PDF', 'Green Tea Press']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-think-dsp', 'extra-think-dsp', 'Think DSP', 'A practical introduction to digital signal processing using Python notebooks and clear examples.', 'A practical introduction to digital signal processing using Python notebooks and clear examples. Open this resource from its publisher or maintainer for the full material and current version.', 'handbook', 'DOC', 'Python', array['Python']::text[], 'Intermediate', 'INTERMEDIATE', 'PDF', 'PDF Book', 'https://greenteapress.com/thinkdsp/thinkdsp.pdf', 'OPEN BOOK', 'Curated learning resource', array['Books', 'Python', 'Signal Processing', 'PDF', 'Green Tea Press']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-think-complexity', 'extra-think-complexity', 'Think Complexity, 2nd Edition', 'Explore complex systems, graphs, cellular automata, and networks through Python.', 'Explore complex systems, graphs, cellular automata, and networks through Python. Open this resource from its publisher or maintainer for the full material and current version.', 'handbook', 'DOC', 'Python', array['Python']::text[], 'Intermediate', 'INTERMEDIATE', 'WEB', 'Online Book', 'https://greenteapress.com/wp/think-complexity-2e/', 'OPEN BOOK', 'Curated learning resource', array['Books', 'Python', 'Complexity', 'Green Tea Press']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-think-bayes', 'extra-think-bayes', 'Think Bayes, 2nd Edition', 'A computational approach to Bayesian statistics, modeling, and probability with Python.', 'A computational approach to Bayesian statistics, modeling, and probability with Python. Open this resource from its publisher or maintainer for the full material and current version.', 'handbook', 'DOC', 'Python', array['Python']::text[], 'Intermediate', 'INTERMEDIATE', 'WEB', 'Online Book', 'https://greenteapress.com/wp/think-bayes/', 'OPEN BOOK', 'Curated learning resource', array['Books', 'Python', 'Bayesian Statistics', 'Green Tea Press']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-think-python-3', 'extra-think-python-3', 'Think Python, 3rd Edition', 'A modern, beginner-friendly guide to Python programming and problem solving.', 'A modern, beginner-friendly guide to Python programming and problem solving. Open this resource from its publisher or maintainer for the full material and current version.', 'handbook', 'DOC', 'Python', array['Python']::text[], 'Beginner', 'BEGINNER', 'WEB', 'Online Book', 'https://allendowney.github.io/ThinkPython/', 'OPEN BOOK', 'Curated learning resource', array['Books', 'Python', 'Open Text']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-python-everybody', 'extra-python-everybody', 'Python for Everybody', 'Free course notes and a textbook for learning Python, data structures, and web data.', 'Free course notes and a textbook for learning Python, data structures, and web data. Open this resource from its publisher or maintainer for the full material and current version.', 'handbook', 'DOC', 'Python', array['Python']::text[], 'Beginner', 'BEGINNER', 'WEB', 'Online Book', 'https://www.py4e.com/book', 'OPEN BOOK', 'Curated learning resource', array['Books', 'Python', 'Study Material']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-open-data-structures', 'extra-open-data-structures', 'Open Data Structures', 'Open textbooks explain data structures, implementation, and analysis using Java, C++, and pseudocode.', 'Open textbooks explain data structures, implementation, and analysis using Java, C++, and pseudocode. Open this resource from its publisher or maintainer for the full material and current version.', 'handbook', 'DOC', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'Intermediate', 'INTERMEDIATE', 'WEB', 'Open Textbook', 'https://opendatastructures.org/', 'OPEN BOOK', 'Curated learning resource', array['Books', 'Multi-Language', 'Data Structures', 'Algorithms']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-open-data-structures-java-local', 'extra-open-data-structures-java-local', 'Open Data Structures — Java Edition (Local PDF)', 'A locally bundled copy of Pat Morin’s open data structures textbook in Java, available for in-app reading and offline download.', 'A locally bundled copy of Pat Morin’s open data structures textbook in Java, available for in-app reading and offline download. Open this resource from its publisher or maintainer for the full material and current version.', 'handbook', 'DOC', 'Java', array['Java']::text[], 'Intermediate', 'INTERMEDIATE', 'PDF', 'PDF Book · CC BY', '/books/open-data-structures-java.pdf', 'OPEN BOOK', 'Curated learning resource', array['Books', 'Java', 'Data Structures', 'Algorithms', 'PDF', 'Local Book']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-open-data-structures-cpp-local', 'extra-open-data-structures-cpp-local', 'Open Data Structures — C++ Edition (Local PDF)', 'A locally bundled copy of Pat Morin’s open data structures textbook in C++, available for in-app reading and offline download.', 'A locally bundled copy of Pat Morin’s open data structures textbook in C++, available for in-app reading and offline download. Open this resource from its publisher or maintainer for the full material and current version.', 'handbook', 'DOC', 'C++', array['C++']::text[], 'Intermediate', 'INTERMEDIATE', 'PDF', 'PDF Book · CC BY', '/books/open-data-structures-cpp.pdf', 'OPEN BOOK', 'Curated learning resource', array['Books', 'C++', 'Data Structures', 'Algorithms', 'PDF', 'Local Book']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-open-data-structures-python-local', 'extra-open-data-structures-python-local', 'Open Data Structures — Python Edition (Local PDF)', 'A locally bundled copy of Pat Morin’s open data structures textbook in Python, available for in-app reading and offline download.', 'A locally bundled copy of Pat Morin’s open data structures textbook in Python, available for in-app reading and offline download. Open this resource from its publisher or maintainer for the full material and current version.', 'handbook', 'DOC', 'Python', array['Python']::text[], 'Intermediate', 'INTERMEDIATE', 'PDF', 'PDF Book · CC BY', '/books/open-data-structures-python.pdf', 'OPEN BOOK', 'Curated learning resource', array['Books', 'Python', 'Data Structures', 'Algorithms', 'PDF', 'Local Book']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-computer-networking-local', 'extra-computer-networking-local', 'Computer Networking: Principles, Protocols and Practice (Local PDF)', 'A locally bundled open textbook on network architecture and Internet protocols, available for in-app reading and offline download.', 'A locally bundled open textbook on network architecture and Internet protocols, available for in-app reading and offline download. Open this resource from its publisher or maintainer for the full material and current version.', 'handbook', 'DOC', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'Intermediate', 'INTERMEDIATE', 'PDF', 'PDF Book · CC BY', '/books/computer-networking-principles-protocols-practice.pdf', 'OPEN BOOK', 'Curated learning resource', array['Books', 'Multi-Language', 'Networking', 'Protocols', 'PDF', 'Local Book']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-openstax-sicp', 'extra-openstax-sicp', 'Structure and Interpretation of Computer Programs', 'The classic MIT text on abstraction, interpreters, functional programming, and computational processes.', 'The classic MIT text on abstraction, interpreters, functional programming, and computational processes. Open this resource from its publisher or maintainer for the full material and current version.', 'handbook', 'DOC', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'Advanced', 'ADVANCED', 'WEB', 'Online Book', 'https://sicp.sourceacademy.org/', 'OPEN BOOK', 'Curated learning resource', array['Books', 'Multi-Language', 'MIT', 'Functional Programming']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-go-tour', 'extra-go-tour', 'A Tour of Go', 'An interactive introduction to Go syntax, data structures, methods, interfaces, and concurrency.', 'An interactive introduction to Go syntax, data structures, methods, interfaces, and concurrency. Open this resource from its publisher or maintainer for the full material and current version.', 'handbook', 'DOC', 'Go', array['Go']::text[], 'Beginner', 'BEGINNER', 'INTERACTIVE', 'Interactive Tutorial', 'https://go.dev/tour/', 'OPEN BOOK', 'Curated learning resource', array['Books', 'Go', 'Interactive']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-kotlin-docs-book', 'extra-kotlin-docs-book', 'Kotlin Documentation and Tutorials', 'Official Kotlin learning material for the language, coroutines, multiplatform, and Android development.', 'Official Kotlin learning material for the language, coroutines, multiplatform, and Android development. Open this resource from its publisher or maintainer for the full material and current version.', 'handbook', 'DOC', 'Kotlin', array['Kotlin']::text[], 'All Levels', null, 'WEB', 'Official Documentation', 'https://kotlinlang.org/docs/home.html', 'OPEN BOOK', 'Curated learning resource', array['Books', 'Kotlin', 'Official']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-web-accessibility-book', 'extra-web-accessibility-book', 'The A11Y Project: Accessibility Resources', 'Practical accessibility checklists, patterns, and references for building inclusive websites.', 'Practical accessibility checklists, patterns, and references for building inclusive websites. Open this resource from its publisher or maintainer for the full material and current version.', 'handbook', 'DOC', 'UI / CSS', array['UI / CSS']::text[], 'All Levels', null, 'WEB', 'Handbook', 'https://www.a11yproject.com/', 'OPEN BOOK', 'Curated learning resource', array['Books', 'UI / CSS', 'Accessibility', 'Web']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-web-platform-docs', 'extra-web-platform-docs', 'MDN Web Development Learning Area', 'Structured learning material for HTML, CSS, JavaScript, accessibility, and web fundamentals.', 'Structured learning material for HTML, CSS, JavaScript, accessibility, and web fundamentals. Open this resource from its publisher or maintainer for the full material and current version.', 'handbook', 'DOC', 'UI / CSS', array['UI / CSS']::text[], 'Beginner', 'BEGINNER', 'WEB', 'Learning Guide', 'https://developer.mozilla.org/en-US/docs/Learn', 'OPEN BOOK', 'Curated learning resource', array['Books', 'UI / CSS', 'Web', 'MDN']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-postgres-book', 'extra-postgres-book', 'PostgreSQL Documentation', 'Official tutorials and reference material for SQL, database design, administration, and PostgreSQL.', 'Official tutorials and reference material for SQL, database design, administration, and PostgreSQL. Open this resource from its publisher or maintainer for the full material and current version.', 'handbook', 'DOC', 'SQL', array['SQL']::text[], 'All Levels', null, 'WEB', 'Official Documentation', 'https://www.postgresql.org/docs/current/tutorial.html', 'OPEN BOOK', 'Curated learning resource', array['Books', 'SQL', 'Databases']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-linux-command-line', 'extra-linux-command-line', 'The Linux Command Line', 'A free, practical book for learning shell commands, files, scripting, and system administration.', 'A free, practical book for learning shell commands, files, scripting, and system administration. Open this resource from its publisher or maintainer for the full material and current version.', 'handbook', 'DOC', 'Bash / Shell', array['Bash / Shell']::text[], 'Beginner', 'BEGINNER', 'WEB', 'Free Online Book', 'https://linuxcommand.org/tlcl.php', 'OPEN BOOK', 'Curated learning resource', array['Books', 'Bash / Shell', 'Linux', 'Shell']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-networking-systems-approach', 'extra-networking-systems-approach', 'Computer Networks: A Systems Approach', 'An open textbook covering networking from application protocols to links and physical media.', 'An open textbook covering networking from application protocols to links and physical media. Open this resource from its publisher or maintainer for the full material and current version.', 'handbook', 'DOC', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'Intermediate', 'INTERMEDIATE', 'WEB', 'Open Textbook', 'https://book.systemsapproach.org/', 'OPEN BOOK', 'Curated learning resource', array['Books', 'Multi-Language', 'Networking', 'Systems']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-computer-networking-principles', 'extra-computer-networking-principles', 'Computer Networking: Principles, Protocols and Practice', 'An open textbook covering Internet architecture, protocols, routing, transport, and applications.', 'An open textbook covering Internet architecture, protocols, routing, transport, and applications. Open this resource from its publisher or maintainer for the full material and current version.', 'handbook', 'DOC', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'Intermediate', 'INTERMEDIATE', 'WEB', 'Open Textbook', 'https://www.computer-networking.info/', 'OPEN BOOK', 'Curated learning resource', array['Books', 'Multi-Language', 'Networking', 'Protocols']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-database-design-open', 'extra-database-design-open', 'Database Design, 2nd Edition', 'An open textbook introducing relational database design, SQL, normalization, and data modeling.', 'An open textbook introducing relational database design, SQL, normalization, and data modeling. Open this resource from its publisher or maintainer for the full material and current version.', 'handbook', 'DOC', 'SQL', array['SQL']::text[], 'Beginner', 'BEGINNER', 'WEB', 'Open Textbook', 'https://opentextbc.ca/dbdesign01/', 'OPEN BOOK', 'Curated learning resource', array['Books', 'SQL', 'Databases']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-software-engineering-google', 'extra-software-engineering-google', 'Software Engineering at Google', 'Lessons on sustainable software development, testing, code review, and engineering culture.', 'Lessons on sustainable software development, testing, code review, and engineering culture. Open this resource from its publisher or maintainer for the full material and current version.', 'handbook', 'DOC', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'Intermediate', 'INTERMEDIATE', 'WEB', 'Online Book', 'https://abseil.io/resources/swe-book', 'OPEN BOOK', 'Curated learning resource', array['Books', 'Multi-Language', 'Software Engineering', 'Google']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-designing-data-intensive-apps-notes', 'extra-designing-data-intensive-apps-notes', 'Database Internals and Distributed Systems Reading List', 'A curated set of free references for storage engines, distributed systems, and data-intensive application concepts.', 'A curated set of free references for storage engines, distributed systems, and data-intensive application concepts. Open this resource from its publisher or maintainer for the full material and current version.', 'handbook', 'DOC', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'Advanced', 'ADVANCED', 'WEB', 'Study Guide', 'https://github.com/donnemartin/system-design-primer', 'OPEN BOOK', 'Curated learning resource', array['Books', 'Multi-Language', 'Databases', 'Distributed Systems']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-mit-python-6001', 'extra-mit-python-6001', 'MIT 6.100L: Introduction to CS and Programming Using Python', 'MIT course materials introduce computation, Python programming, testing, and data structures.', 'MIT course materials introduce computation, Python programming, testing, and data structures. Open this resource from its publisher or maintainer for the full material and current version.', 'course-docs', 'DOC', 'Python', array['Python']::text[], 'Beginner', 'BEGINNER', 'WEB', 'University Course', 'https://ocw.mit.edu/courses/6-100l-introduction-to-computer-science-and-programming-using-python-fall-2022/', 'LEARN', 'Curated learning resource', array['Learning', 'Python', 'MIT']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-mit-computational-thinking', 'extra-mit-computational-thinking', 'MIT 6.0002: Introduction to Computational Thinking and Data Science', 'Lecture material and assignments teach computational modeling, optimization, and data analysis with Python.', 'Lecture material and assignments teach computational modeling, optimization, and data analysis with Python. Open this resource from its publisher or maintainer for the full material and current version.', 'course-docs', 'DOC', 'Python', array['Python']::text[], 'Intermediate', 'INTERMEDIATE', 'WEB', 'University Course', 'https://ocw.mit.edu/courses/6-0002-introduction-to-computational-thinking-and-data-science-fall-2016/', 'LEARN', 'Curated learning resource', array['Learning', 'Python', 'MIT', 'Data Science']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-mit-software-construction', 'extra-mit-software-construction', 'MIT 6.031: Software Construction', 'Course notes and exercises focus on reliable, maintainable software and collaborative development.', 'Course notes and exercises focus on reliable, maintainable software and collaborative development. Open this resource from its publisher or maintainer for the full material and current version.', 'course-docs', 'DOC', 'Java', array['Java']::text[], 'Intermediate', 'INTERMEDIATE', 'WEB', 'University Course', 'https://web.mit.edu/6.031/www/sp21/', 'LEARN', 'Curated learning resource', array['Learning', 'Java', 'MIT', 'Software Engineering']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-mit-intro-algorithms-6006', 'extra-mit-intro-algorithms-6006', 'MIT 6.006: Introduction to Algorithms', 'Lectures, notes, and assignments cover algorithmic thinking, data structures, and performance.', 'Lectures, notes, and assignments cover algorithmic thinking, data structures, and performance. Open this resource from its publisher or maintainer for the full material and current version.', 'course-docs', 'DOC', 'Python', array['Python']::text[], 'Intermediate', 'INTERMEDIATE', 'WEB', 'University Course', 'https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/', 'LEARN', 'Curated learning resource', array['Learning', 'Python', 'MIT', 'Algorithms']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-mit-intro-databases', 'extra-mit-intro-databases', 'MIT 6.830: Database Systems', 'Graduate course material on database architecture, query processing, transactions, and reliability.', 'Graduate course material on database architecture, query processing, transactions, and reliability. Open this resource from its publisher or maintainer for the full material and current version.', 'course-docs', 'DOC', 'SQL', array['SQL']::text[], 'Advanced', 'ADVANCED', 'WEB', 'University Course', 'https://db.csail.mit.edu/6.830/', 'LEARN', 'Curated learning resource', array['Learning', 'SQL', 'MIT', 'Databases']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-harvard-cs50-python', 'extra-harvard-cs50-python', 'CS50P: Introduction to Programming with Python', 'A free Harvard course with lectures, problem sets, and a final project for learning Python.', 'A free Harvard course with lectures, problem sets, and a final project for learning Python. Open this resource from its publisher or maintainer for the full material and current version.', 'course-docs', 'DOC', 'Python', array['Python']::text[], 'Beginner', 'BEGINNER', 'WEB', 'University Course', 'https://cs50.harvard.edu/python/', 'LEARN', 'Curated learning resource', array['Learning', 'Python', 'Harvard']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-harvard-cs50-web', 'extra-harvard-cs50-web', 'CS50W: Web Programming with Python and JavaScript', 'A project-based course covering Django, databases, JavaScript, testing, and deployment.', 'A project-based course covering Django, databases, JavaScript, testing, and deployment. Open this resource from its publisher or maintainer for the full material and current version.', 'course-docs', 'DOC', 'JavaScript / TS', array['JavaScript / TS']::text[], 'Intermediate', 'INTERMEDIATE', 'WEB', 'University Course', 'https://cs50.harvard.edu/web/', 'LEARN', 'Curated learning resource', array['Learning', 'JavaScript / TS', 'Harvard', 'Web']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-harvard-cs50-ai', 'extra-harvard-cs50-ai', 'CS50AI: Introduction to Artificial Intelligence with Python', 'A project-based introduction to search, optimization, machine learning, and language technologies.', 'A project-based introduction to search, optimization, machine learning, and language technologies. Open this resource from its publisher or maintainer for the full material and current version.', 'course-docs', 'DOC', 'AI / ML', array['AI / ML']::text[], 'Intermediate', 'INTERMEDIATE', 'WEB', 'University Course', 'https://cs50.harvard.edu/ai/', 'LEARN', 'Curated learning resource', array['Learning', 'AI / ML', 'Harvard', 'AI']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-harvard-cs50-sql', 'extra-harvard-cs50-sql', 'CS50SQL: Introduction to Databases with SQL', 'A Harvard course covering relational database design, queries, normalization, and optimization.', 'A Harvard course covering relational database design, queries, normalization, and optimization. Open this resource from its publisher or maintainer for the full material and current version.', 'course-docs', 'DOC', 'SQL', array['SQL']::text[], 'Beginner', 'BEGINNER', 'WEB', 'University Course', 'https://cs50.harvard.edu/sql/', 'LEARN', 'Curated learning resource', array['Learning', 'SQL', 'Harvard']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-harvard-cs50-cybersecurity', 'extra-harvard-cs50-cybersecurity', 'CS50 Cybersecurity', 'A practical introduction to security concepts, threats, privacy, and defensive practices.', 'A practical introduction to security concepts, threats, privacy, and defensive practices. Open this resource from its publisher or maintainer for the full material and current version.', 'course-docs', 'DOC', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'Beginner', 'BEGINNER', 'WEB', 'University Course', 'https://cs50.harvard.edu/cybersecurity/', 'LEARN', 'Curated learning resource', array['Learning', 'Multi-Language', 'Harvard', 'Security']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-freecodecamp-responsive-web', 'extra-freecodecamp-responsive-web', 'freeCodeCamp: Responsive Web Design', 'Hands-on lessons and projects teach semantic HTML, CSS, responsive layouts, and accessibility.', 'Hands-on lessons and projects teach semantic HTML, CSS, responsive layouts, and accessibility. Open this resource from its publisher or maintainer for the full material and current version.', 'course-docs', 'DOC', 'UI / CSS', array['UI / CSS']::text[], 'Beginner', 'BEGINNER', 'INTERACTIVE', 'Interactive Course', 'https://www.freecodecamp.org/learn/2022/responsive-web-design/', 'LEARN', 'Curated learning resource', array['Learning', 'UI / CSS', 'HTML', 'CSS']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-freecodecamp-js-algorithms', 'extra-freecodecamp-js-algorithms', 'freeCodeCamp: JavaScript Algorithms and Data Structures', 'Interactive lessons build JavaScript fluency through algorithms, data structures, and projects.', 'Interactive lessons build JavaScript fluency through algorithms, data structures, and projects. Open this resource from its publisher or maintainer for the full material and current version.', 'course-docs', 'DOC', 'JavaScript / TS', array['JavaScript / TS']::text[], 'Beginner', 'BEGINNER', 'INTERACTIVE', 'Interactive Course', 'https://www.freecodecamp.org/learn/javascript-algorithms-and-data-structures-v8/', 'LEARN', 'Curated learning resource', array['Learning', 'JavaScript / TS', 'JavaScript', 'Algorithms']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-freecodecamp-front-end-libraries', 'extra-freecodecamp-front-end-libraries', 'freeCodeCamp: Front End Development Libraries', 'Project-based practice with React, Redux, Bootstrap, Sass, and front-end tooling.', 'Project-based practice with React, Redux, Bootstrap, Sass, and front-end tooling. Open this resource from its publisher or maintainer for the full material and current version.', 'course-docs', 'DOC', 'JavaScript / TS', array['JavaScript / TS']::text[], 'Intermediate', 'INTERMEDIATE', 'INTERACTIVE', 'Interactive Course', 'https://www.freecodecamp.org/learn/front-end-development-libraries/', 'LEARN', 'Curated learning resource', array['Learning', 'JavaScript / TS', 'React', 'Frontend']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-freecodecamp-data-analysis', 'extra-freecodecamp-data-analysis', 'freeCodeCamp: Data Analysis with Python', 'Learn Python, NumPy, Pandas, Matplotlib, and data analysis through guided projects.', 'Learn Python, NumPy, Pandas, Matplotlib, and data analysis through guided projects. Open this resource from its publisher or maintainer for the full material and current version.', 'course-docs', 'DOC', 'Python', array['Python']::text[], 'Beginner', 'BEGINNER', 'INTERACTIVE', 'Interactive Course', 'https://www.freecodecamp.org/learn/data-analysis-with-python/', 'LEARN', 'Curated learning resource', array['Learning', 'Python', 'Data Science']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-freecodecamp-machine-learning', 'extra-freecodecamp-machine-learning', 'freeCodeCamp: Machine Learning with Python', 'A practical course for building machine learning projects with Python and TensorFlow.', 'A practical course for building machine learning projects with Python and TensorFlow. Open this resource from its publisher or maintainer for the full material and current version.', 'course-docs', 'DOC', 'AI / ML', array['AI / ML']::text[], 'Intermediate', 'INTERMEDIATE', 'INTERACTIVE', 'Interactive Course', 'https://www.freecodecamp.org/learn/machine-learning-with-python/', 'LEARN', 'Curated learning resource', array['Learning', 'AI / ML', 'Python', 'Machine Learning']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-freecodecamp-relational-db', 'extra-freecodecamp-relational-db', 'freeCodeCamp: Relational Database', 'Build SQL skills with PostgreSQL, Bash, Git, and database-backed command-line projects.', 'Build SQL skills with PostgreSQL, Bash, Git, and database-backed command-line projects. Open this resource from its publisher or maintainer for the full material and current version.', 'course-docs', 'DOC', 'SQL', array['SQL']::text[], 'Beginner', 'BEGINNER', 'INTERACTIVE', 'Interactive Course', 'https://www.freecodecamp.org/learn/relational-database/', 'LEARN', 'Curated learning resource', array['Learning', 'SQL', 'PostgreSQL']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-freecodecamp-quality-assurance', 'extra-freecodecamp-quality-assurance', 'freeCodeCamp: Quality Assurance', 'Learn automated testing, Node.js, Express, and quality assurance through full-stack projects.', 'Learn automated testing, Node.js, Express, and quality assurance through full-stack projects. Open this resource from its publisher or maintainer for the full material and current version.', 'course-docs', 'DOC', 'JavaScript / TS', array['JavaScript / TS']::text[], 'Intermediate', 'INTERMEDIATE', 'INTERACTIVE', 'Interactive Course', 'https://www.freecodecamp.org/learn/quality-assurance/', 'LEARN', 'Curated learning resource', array['Learning', 'JavaScript / TS', 'Testing', 'Node.js']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-the-odin-project', 'extra-the-odin-project', 'The Odin Project', 'A free, open-source full-stack curriculum with guided projects and practical web development work.', 'A free, open-source full-stack curriculum with guided projects and practical web development work. Open this resource from its publisher or maintainer for the full material and current version.', 'course-docs', 'DOC', 'JavaScript / TS', array['JavaScript / TS']::text[], 'Beginner', 'BEGINNER', 'WEB', 'Project-Based Curriculum', 'https://www.theodinproject.com/paths', 'LEARN', 'Curated learning resource', array['Learning', 'JavaScript / TS', 'Web Development', 'Projects']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-scrimba-learn-react', 'extra-scrimba-learn-react', 'Scrimba: Learn React', 'Interactive lessons and projects introduce React components, state, effects, and application patterns.', 'Interactive lessons and projects introduce React components, state, effects, and application patterns. Open this resource from its publisher or maintainer for the full material and current version.', 'course-docs', 'DOC', 'JavaScript / TS', array['JavaScript / TS']::text[], 'Beginner', 'BEGINNER', 'INTERACTIVE', 'Interactive Course', 'https://scrimba.com/learn/learnreact', 'LEARN', 'Curated learning resource', array['Learning', 'JavaScript / TS', 'React', 'Frontend']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-mdn-javascript-course', 'extra-mdn-javascript-course', 'MDN: JavaScript First Steps', 'Structured tutorials teach the fundamentals of JavaScript and programming in the browser.', 'Structured tutorials teach the fundamentals of JavaScript and programming in the browser. Open this resource from its publisher or maintainer for the full material and current version.', 'course-docs', 'DOC', 'JavaScript / TS', array['JavaScript / TS']::text[], 'Beginner', 'BEGINNER', 'WEB', 'Learning Guide', 'https://developer.mozilla.org/en-US/docs/Learn/JavaScript/First_steps', 'LEARN', 'Curated learning resource', array['Learning', 'JavaScript / TS', 'JavaScript', 'MDN']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-cloudflare-learning', 'extra-cloudflare-learning', 'Cloudflare Learning Center', 'Readable guides explain networking, DNS, HTTP, security, and web infrastructure concepts.', 'Readable guides explain networking, DNS, HTTP, security, and web infrastructure concepts. Open this resource from its publisher or maintainer for the full material and current version.', 'course-docs', 'DOC', 'DevOps', array['DevOps']::text[], 'All Levels', null, 'WEB', 'Learning Library', 'https://www.cloudflare.com/learning/', 'LEARN', 'Curated learning resource', array['Learning', 'DevOps', 'Networking', 'Security']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-kaggle-learn', 'extra-kaggle-learn', 'Kaggle Learn', 'Short, hands-on courses cover Python, data visualization, SQL, machine learning, and AI.', 'Short, hands-on courses cover Python, data visualization, SQL, machine learning, and AI. Open this resource from its publisher or maintainer for the full material and current version.', 'course-docs', 'DOC', 'AI / ML', array['AI / ML']::text[], 'Beginner', 'BEGINNER', 'INTERACTIVE', 'Interactive Courses', 'https://www.kaggle.com/learn', 'LEARN', 'Curated learning resource', array['Learning', 'AI / ML', 'Data Science', 'Machine Learning']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-google-machine-learning-crash-course', 'extra-google-machine-learning-crash-course', 'Google Machine Learning Crash Course', 'Visual lessons and exercises introduce machine learning, neural networks, and responsible AI.', 'Visual lessons and exercises introduce machine learning, neural networks, and responsible AI. Open this resource from its publisher or maintainer for the full material and current version.', 'course-docs', 'DOC', 'AI / ML', array['AI / ML']::text[], 'Beginner', 'BEGINNER', 'INTERACTIVE', 'Interactive Course', 'https://developers.google.com/machine-learning/crash-course', 'LEARN', 'Curated learning resource', array['Learning', 'AI / ML', 'Google', 'Machine Learning']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-pytorch-learning', 'extra-pytorch-learning', 'PyTorch Tutorials', 'Official recipes and tutorials teach tensor operations, model training, and deployment workflows.', 'Official recipes and tutorials teach tensor operations, model training, and deployment workflows. Open this resource from its publisher or maintainer for the full material and current version.', 'course-docs', 'DOC', 'AI / ML', array['AI / ML']::text[], 'Intermediate', 'INTERMEDIATE', 'WEB', 'Official Tutorials', 'https://pytorch.org/tutorials/', 'LEARN', 'Curated learning resource', array['Learning', 'AI / ML', 'PyTorch', 'Deep Learning']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-roadmap-frontend', 'extra-roadmap-frontend', 'Frontend Developer Roadmap', 'A visual path through web fundamentals, browser APIs, frameworks, testing, and deployment.', 'A visual path through web fundamentals, browser APIs, frameworks, testing, and deployment. Open this resource from its publisher or maintainer for the full material and current version.', 'roadmap', 'ROADMAP', 'UI / CSS', array['UI / CSS']::text[], 'Beginner', 'BEGINNER', 'INTERACTIVE', 'Interactive Roadmap', 'https://roadmap.sh/frontend', 'ROADMAP', 'Curated learning resource', array['Learning', 'UI / CSS', 'Frontend', 'Career']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-roadmap-backend', 'extra-roadmap-backend', 'Backend Developer Roadmap', 'A guided map of APIs, databases, authentication, caching, deployment, and backend architecture.', 'A guided map of APIs, databases, authentication, caching, deployment, and backend architecture. Open this resource from its publisher or maintainer for the full material and current version.', 'roadmap', 'ROADMAP', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'Beginner', 'BEGINNER', 'INTERACTIVE', 'Interactive Roadmap', 'https://roadmap.sh/backend', 'ROADMAP', 'Curated learning resource', array['Learning', 'Multi-Language', 'Backend', 'Career']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-roadmap-fullstack', 'extra-roadmap-fullstack', 'Full Stack Developer Roadmap', 'A role-based overview connecting frontend, backend, databases, and delivery skills.', 'A role-based overview connecting frontend, backend, databases, and delivery skills. Open this resource from its publisher or maintainer for the full material and current version.', 'roadmap', 'ROADMAP', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'Beginner', 'BEGINNER', 'INTERACTIVE', 'Interactive Roadmap', 'https://roadmap.sh/full-stack', 'ROADMAP', 'Curated learning resource', array['Learning', 'Multi-Language', 'Full Stack', 'Career']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-roadmap-devops', 'extra-roadmap-devops', 'DevOps Roadmap', 'A progression through Linux, networking, containers, CI/CD, cloud, monitoring, and infrastructure automation.', 'A progression through Linux, networking, containers, CI/CD, cloud, monitoring, and infrastructure automation. Open this resource from its publisher or maintainer for the full material and current version.', 'roadmap', 'ROADMAP', 'DevOps', array['DevOps']::text[], 'Intermediate', 'INTERMEDIATE', 'INTERACTIVE', 'Interactive Roadmap', 'https://roadmap.sh/devops', 'ROADMAP', 'Curated learning resource', array['Learning', 'DevOps', 'Cloud']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-roadmap-aws', 'extra-roadmap-aws', 'AWS Cloud Developer Roadmap', 'A practical sequence for cloud fundamentals, AWS services, deployment, security, and operations.', 'A practical sequence for cloud fundamentals, AWS services, deployment, security, and operations. Open this resource from its publisher or maintainer for the full material and current version.', 'roadmap', 'ROADMAP', 'DevOps', array['DevOps']::text[], 'Intermediate', 'INTERMEDIATE', 'INTERACTIVE', 'Interactive Roadmap', 'https://roadmap.sh/aws', 'ROADMAP', 'Curated learning resource', array['Learning', 'DevOps', 'AWS', 'Cloud']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-roadmap-ai-data', 'extra-roadmap-ai-data', 'AI and Data Scientist Roadmap', 'A learning path through statistics, data analysis, machine learning, deep learning, and deployment.', 'A learning path through statistics, data analysis, machine learning, deep learning, and deployment. Open this resource from its publisher or maintainer for the full material and current version.', 'roadmap', 'ROADMAP', 'AI / ML', array['AI / ML']::text[], 'Intermediate', 'INTERMEDIATE', 'INTERACTIVE', 'Interactive Roadmap', 'https://roadmap.sh/ai-data-scientist', 'ROADMAP', 'Curated learning resource', array['Learning', 'AI / ML', 'Data Science', 'AI']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-roadmap-mlops', 'extra-roadmap-mlops', 'MLOps Roadmap', 'A map of model development, data pipelines, deployment, monitoring, and machine learning operations.', 'A map of model development, data pipelines, deployment, monitoring, and machine learning operations. Open this resource from its publisher or maintainer for the full material and current version.', 'roadmap', 'ROADMAP', 'AI / ML', array['AI / ML']::text[], 'Advanced', 'ADVANCED', 'INTERACTIVE', 'Interactive Roadmap', 'https://roadmap.sh/mlops', 'ROADMAP', 'Curated learning resource', array['Learning', 'AI / ML', 'MLOps', 'Machine Learning']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-roadmap-cybersecurity', 'extra-roadmap-cybersecurity', 'Cyber Security Roadmap', 'A structured introduction to security foundations, networks, operations, application security, and defense.', 'A structured introduction to security foundations, networks, operations, application security, and defense. Open this resource from its publisher or maintainer for the full material and current version.', 'roadmap', 'ROADMAP', 'DevOps', array['DevOps']::text[], 'Beginner', 'BEGINNER', 'INTERACTIVE', 'Interactive Roadmap', 'https://roadmap.sh/cyber-security', 'ROADMAP', 'Curated learning resource', array['Learning', 'DevOps', 'Security', 'Career']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-roadmap-ux', 'extra-roadmap-ux', 'UX Design Roadmap', 'A visual guide to research, interaction design, accessibility, prototyping, and design systems.', 'A visual guide to research, interaction design, accessibility, prototyping, and design systems. Open this resource from its publisher or maintainer for the full material and current version.', 'roadmap', 'ROADMAP', 'UI / CSS', array['UI / CSS']::text[], 'Beginner', 'BEGINNER', 'INTERACTIVE', 'Interactive Roadmap', 'https://roadmap.sh/ux-design', 'ROADMAP', 'Curated learning resource', array['Learning', 'UI / CSS', 'UX', 'Design']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-roadmap-qa', 'extra-roadmap-qa', 'QA Engineer Roadmap', 'A path through software testing, automation, APIs, CI pipelines, and quality engineering practices.', 'A path through software testing, automation, APIs, CI pipelines, and quality engineering practices. Open this resource from its publisher or maintainer for the full material and current version.', 'roadmap', 'ROADMAP', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'Beginner', 'BEGINNER', 'INTERACTIVE', 'Interactive Roadmap', 'https://roadmap.sh/qa', 'ROADMAP', 'Curated learning resource', array['Learning', 'Multi-Language', 'Testing', 'Career']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-roadmap-docker', 'extra-roadmap-docker', 'Docker Roadmap', 'Learn containers, images, networking, volumes, Compose, and deployment fundamentals.', 'Learn containers, images, networking, volumes, Compose, and deployment fundamentals. Open this resource from its publisher or maintainer for the full material and current version.', 'roadmap', 'ROADMAP', 'DevOps', array['DevOps']::text[], 'Beginner', 'BEGINNER', 'INTERACTIVE', 'Interactive Roadmap', 'https://roadmap.sh/docker', 'ROADMAP', 'Curated learning resource', array['Learning', 'DevOps', 'Docker', 'Containers']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-roadmap-kubernetes', 'extra-roadmap-kubernetes', 'Kubernetes Roadmap', 'A learning path through Kubernetes architecture, workloads, networking, storage, and operations.', 'A learning path through Kubernetes architecture, workloads, networking, storage, and operations. Open this resource from its publisher or maintainer for the full material and current version.', 'roadmap', 'ROADMAP', 'DevOps', array['DevOps']::text[], 'Intermediate', 'INTERMEDIATE', 'INTERACTIVE', 'Interactive Roadmap', 'https://roadmap.sh/kubernetes', 'ROADMAP', 'Curated learning resource', array['Learning', 'DevOps', 'Kubernetes', 'Cloud']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-roadmap-system-design', 'extra-roadmap-system-design', 'System Design Roadmap', 'A progressive guide to scalability, distributed systems, data storage, APIs, and reliability.', 'A progressive guide to scalability, distributed systems, data storage, APIs, and reliability. Open this resource from its publisher or maintainer for the full material and current version.', 'roadmap', 'ROADMAP', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'Advanced', 'ADVANCED', 'INTERACTIVE', 'Interactive Roadmap', 'https://roadmap.sh/system-design', 'ROADMAP', 'Curated learning resource', array['Learning', 'Multi-Language', 'Architecture', 'Distributed Systems']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-roadmap-graphql', 'extra-roadmap-graphql', 'GraphQL Roadmap', 'A topic map for schemas, queries, mutations, resolvers, clients, and API operations.', 'A topic map for schemas, queries, mutations, resolvers, clients, and API operations. Open this resource from its publisher or maintainer for the full material and current version.', 'roadmap', 'ROADMAP', 'JavaScript / TS', array['JavaScript / TS']::text[], 'Intermediate', 'INTERMEDIATE', 'INTERACTIVE', 'Interactive Roadmap', 'https://roadmap.sh/graphql', 'ROADMAP', 'Curated learning resource', array['Learning', 'JavaScript / TS', 'GraphQL', 'APIs']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-roadmap-typescript', 'extra-roadmap-typescript', 'TypeScript Roadmap', 'A guided path through type fundamentals, generics, narrowing, tooling, and application patterns.', 'A guided path through type fundamentals, generics, narrowing, tooling, and application patterns. Open this resource from its publisher or maintainer for the full material and current version.', 'roadmap', 'ROADMAP', 'JavaScript / TS', array['JavaScript / TS']::text[], 'Intermediate', 'INTERMEDIATE', 'INTERACTIVE', 'Interactive Roadmap', 'https://roadmap.sh/typescript', 'ROADMAP', 'Curated learning resource', array['Learning', 'JavaScript / TS', 'TypeScript', 'Frontend']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-roadmap-react', 'extra-roadmap-react', 'React Roadmap', 'A sequence covering React foundations, state, routing, data fetching, testing, and production patterns.', 'A sequence covering React foundations, state, routing, data fetching, testing, and production patterns. Open this resource from its publisher or maintainer for the full material and current version.', 'roadmap', 'ROADMAP', 'JavaScript / TS', array['JavaScript / TS']::text[], 'Beginner', 'BEGINNER', 'INTERACTIVE', 'Interactive Roadmap', 'https://roadmap.sh/react', 'ROADMAP', 'Curated learning resource', array['Learning', 'JavaScript / TS', 'React', 'Frontend']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-roadmap-angular', 'extra-roadmap-angular', 'Angular Roadmap', 'A structured path through TypeScript, components, services, routing, forms, and Angular tooling.', 'A structured path through TypeScript, components, services, routing, forms, and Angular tooling. Open this resource from its publisher or maintainer for the full material and current version.', 'roadmap', 'ROADMAP', 'JavaScript / TS', array['JavaScript / TS']::text[], 'Beginner', 'BEGINNER', 'INTERACTIVE', 'Interactive Roadmap', 'https://roadmap.sh/angular', 'ROADMAP', 'Curated learning resource', array['Learning', 'JavaScript / TS', 'Angular', 'Frontend']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-roadmap-vue', 'extra-roadmap-vue', 'Vue Roadmap', 'A guided learning sequence for Vue fundamentals, components, composition API, routing, and state.', 'A guided learning sequence for Vue fundamentals, components, composition API, routing, and state. Open this resource from its publisher or maintainer for the full material and current version.', 'roadmap', 'ROADMAP', 'JavaScript / TS', array['JavaScript / TS']::text[], 'Beginner', 'BEGINNER', 'INTERACTIVE', 'Interactive Roadmap', 'https://roadmap.sh/vue', 'ROADMAP', 'Curated learning resource', array['Learning', 'JavaScript / TS', 'Vue', 'Frontend']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-roadmap-python', 'extra-roadmap-python', 'Python Developer Roadmap', 'A topic map for Python syntax, packaging, testing, web development, data, and automation.', 'A topic map for Python syntax, packaging, testing, web development, data, and automation. Open this resource from its publisher or maintainer for the full material and current version.', 'roadmap', 'ROADMAP', 'Python', array['Python']::text[], 'Beginner', 'BEGINNER', 'INTERACTIVE', 'Interactive Roadmap', 'https://roadmap.sh/python', 'ROADMAP', 'Curated learning resource', array['Learning', 'Python', 'Career']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-roadmap-postgresql', 'extra-roadmap-postgresql', 'PostgreSQL Roadmap', 'A structured path through relational concepts, SQL, indexing, transactions, and operations.', 'A structured path through relational concepts, SQL, indexing, transactions, and operations. Open this resource from its publisher or maintainer for the full material and current version.', 'roadmap', 'ROADMAP', 'SQL', array['SQL']::text[], 'Intermediate', 'INTERMEDIATE', 'INTERACTIVE', 'Interactive Roadmap', 'https://roadmap.sh/postgresql-dba', 'ROADMAP', 'Curated learning resource', array['Learning', 'SQL', 'PostgreSQL', 'Databases']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-roadmap-blockchain', 'extra-roadmap-blockchain', 'Blockchain Developer Roadmap', 'An overview of cryptography, distributed ledgers, smart contracts, and blockchain application development.', 'An overview of cryptography, distributed ledgers, smart contracts, and blockchain application development. Open this resource from its publisher or maintainer for the full material and current version.', 'roadmap', 'ROADMAP', 'Solidity', array['Solidity']::text[], 'Intermediate', 'INTERMEDIATE', 'INTERACTIVE', 'Interactive Roadmap', 'https://roadmap.sh/blockchain', 'ROADMAP', 'Curated learning resource', array['Learning', 'Solidity', 'Blockchain', 'Web3']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-roadmap-prompt-engineering', 'extra-roadmap-prompt-engineering', 'Prompt Engineering Roadmap', 'A learning map for language model fundamentals, prompting patterns, evaluation, and responsible use.', 'A learning map for language model fundamentals, prompting patterns, evaluation, and responsible use. Open this resource from its publisher or maintainer for the full material and current version.', 'roadmap', 'ROADMAP', 'AI / ML', array['AI / ML']::text[], 'Beginner', 'BEGINNER', 'INTERACTIVE', 'Interactive Roadmap', 'https://roadmap.sh/prompt-engineering', 'ROADMAP', 'Curated learning resource', array['Learning', 'AI / ML', 'AI', 'LLM']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-extra-roadmap-technical-writer', 'extra-roadmap-technical-writer', 'Technical Writer Roadmap', 'A guide to technical communication, documentation systems, API writing, and content operations.', 'A guide to technical communication, documentation systems, API writing, and content operations. Open this resource from its publisher or maintainer for the full material and current version.', 'roadmap', 'ROADMAP', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'Beginner', 'BEGINNER', 'INTERACTIVE', 'Interactive Roadmap', 'https://roadmap.sh/technical-writer', 'ROADMAP', 'Curated learning resource', array['Learning', 'Multi-Language', 'Documentation', 'Career']::text[], array['Learning material is available from the linked publisher or maintainer', 'Maintained by the publisher, university, or project community', 'Useful for self-paced learning and reference']::text[], null, null, null, false, 'published'),
('res-pdf-8bfc87de693d', 'pdf-8bfc87de693d', '.NET Framework Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 1.7 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 1.7 MB', 'https://downloads.goalkicker.com/DotNETFrameworkBook/DotNETFrameworkNotesForProfessionals.pdf', 'PDF BOOK', '1.7 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-430bc3252b7e', 'pdf-430bc3252b7e', 'A Brief Introduction to Machine Learning for Engineers', 'Direct PDF - Machine Learning', 'PDF linked by Free Programming Books and served by arxiv.org. The file is 2.1 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 2.1 MB', 'https://arxiv.org/pdf/1709.02840', 'PDF BOOK', '2.1 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-fdbd545a46fd', 'pdf-fdbd545a46fd', 'A Computational Logic (1979)', 'Direct PDF - Mathematics', 'PDF linked by Free Programming Books and served by cs.utexas.edu. The file is 1.0 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 1.0 MB', 'https://www.cs.utexas.edu/~boyer/acl.pdf', 'PDF BOOK', '1.0 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-86c6fe081160', 'pdf-86c6fe081160', 'A Cool Brisk Walk Through Discrete Mathematics', 'Direct PDF - Pure, Mathematics', 'PDF linked by Open Textbook Library and served by stephendavies.org. The file is 1.7 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 1.7 MB', 'https://stephendavies.org/brisk.pdf', 'PDF BOOK', '1.7 MB PDF', array['Books', 'PDF', 'Study Material', 'Open Textbook Library']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-c497e42ed39b', 'pdf-c497e42ed39b', 'A First Course in Complex Analysis', 'Direct PDF - Mathematics', 'PDF linked by Free Programming Books and served by matthbeck.github.io. The file is 1.8 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 1.8 MB', 'https://matthbeck.github.io/papers/complex.pdf', 'PDF BOOK', '1.8 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-17f0bc1025f9', 'pdf-17f0bc1025f9', 'AiBook: A Human Survival Guide for When the AI Steals Your Girlfriend, Becomes Your Dog''s Best Friend, and Has Your Wi-Fi Password (password1)', 'Direct PDF - Artificial Intelligence', 'PDF linked by Free Programming Books and served by cdn.shoemoney.com. The file is 4.5 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 4.5 MB', 'https://cdn.shoemoney.com/aibook/AiBook.pdf', 'PDF BOOK', '4.5 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-00439f9c28ad', 'pdf-00439f9c28ad', 'Algorithms and Data Structures', 'Direct PDF - Algorithms & Data Structures', 'PDF linked by Free Programming Books and served by textbookequity.org. The file is 5.2 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 5.2 MB', 'https://textbookequity.org/Textbooks/Nievergelt_Algorithms%20and%20Data%20Structures08.pdf', 'PDF BOOK', '5.2 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-fbf59542cdbd', 'pdf-fbf59542cdbd', 'Algorithms for Reinforcement Learning', 'Direct PDF - Machine Learning', 'PDF linked by Free Programming Books and served by sites.ualberta.ca. The file is 1.5 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 1.5 MB', 'https://sites.ualberta.ca/~szepesva/papers/RLAlgsInMDPs.pdf', 'PDF BOOK', '1.5 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-3527c5d999c5', 'pdf-3527c5d999c5', 'Algorithms Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 2.6 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 2.6 MB', 'https://downloads.goalkicker.com/AlgorithmsBook/AlgorithmsNotesForProfessionals.pdf', 'PDF BOOK', '2.6 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-9f6b7b142d0d', 'pdf-9f6b7b142d0d', 'An Introduction to Cellular Automata', 'Direct PDF - Cellular Automata', 'PDF linked by Free Programming Books and served by ia801603.us.archive.org. The file is 9.0 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 9.0 MB', 'https://ia801603.us.archive.org/12/items/viviencellularautomata/vivien%20cellular%20automata.pdf', 'PDF BOOK', '9.0 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-16d80c70e03c', 'pdf-16d80c70e03c', 'Android® Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 11.9 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 11.9 MB', 'https://downloads.goalkicker.com/AndroidBook/AndroidNotesForProfessionals.pdf', 'PDF BOOK', '11.9 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-8f39d9dc13f4', 'pdf-8f39d9dc13f4', 'Angular 2 Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 1.7 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 1.7 MB', 'https://downloads.goalkicker.com/Angular2Book/Angular2NotesForProfessionals.pdf', 'PDF BOOK', '1.7 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-25c59180dd09', 'pdf-25c59180dd09', 'AngularJS Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 2.1 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 2.1 MB', 'https://downloads.goalkicker.com/AngularJSBook/AngularJSNotesForProfessionals.pdf', 'PDF BOOK', '2.1 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-de86186890d2', 'pdf-de86186890d2', 'Bash Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 1.7 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 1.7 MB', 'https://downloads.goalkicker.com/BashBook/BashNotesForProfessionals.pdf', 'PDF BOOK', '1.7 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-d034e93d807a', 'pdf-d034e93d807a', 'Blueprints: Creating, Describing, and Implementing Designs for Larger-scale Software Projects', 'Direct PDF - Computer Science', 'PDF linked by Open Textbook Library and served by stephendavies.org. The file is 10.8 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 10.8 MB', 'https://stephendavies.org/blue.pdf', 'PDF BOOK', '10.8 MB PDF', array['Books', 'PDF', 'Study Material', 'Open Textbook Library']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-a35097ae56e0', 'pdf-a35097ae56e0', 'Book of Proof', 'Direct PDF - Mathematics', 'PDF linked by Free Programming Books and served by richardhammack.github.io. The file is 1.8 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 1.8 MB', 'https://richardhammack.github.io/BookOfProof/Main.pdf', 'PDF BOOK', '1.8 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-1b30d0fc3b0c', 'pdf-1b30d0fc3b0c', 'C Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 2.4 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 2.4 MB', 'https://downloads.goalkicker.com/CBook/CNotesForProfessionals.pdf', 'PDF BOOK', '2.4 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-f12b3533381f', 'pdf-f12b3533381f', 'Clever Algorithms Nature-Inspired Programming Recipes', 'Direct PDF - Artificial Intelligence', 'PDF linked by Free Programming Books and served by raw.githubusercontent.com. The file is 1.8 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 1.8 MB', 'https://raw.githubusercontent.com/Jason2Brownlee/CleverAlgorithms/master/release/clever_algorithms.pdf', 'PDF BOOK', '1.8 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-1f727423cd01', 'pdf-1f727423cd01', 'Competitive Programmer''s Handbook', 'Direct PDF - Competitive Programming', 'PDF linked by Free Programming Books and served by cses.fi. The file is 1.0 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 1.0 MB', 'https://cses.fi/book/book.pdf', 'PDF BOOK', '1.0 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-463cf5d46018', 'pdf-463cf5d46018', 'Compiler Design in C (1990)', 'Direct PDF - Compiler Design', 'PDF linked by Free Programming Books and served by holub.com. The file is 18.3 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 18.3 MB', 'https://holub.com/goodies/compiler/compilerDesignInC.pdf', 'PDF BOOK', '18.3 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-6aa8d3cf67ab', 'pdf-6aa8d3cf67ab', 'Compiling Scala for the Java Virtual Machine', 'Direct PDF - Compiler Design', 'PDF linked by Free Programming Books and served by chara.epfl.ch. The file is 0.6 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 0.6 MB', 'https://chara.epfl.ch/~schinz/thesis-final-A4.pdf', 'PDF BOOK', '0.6 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-90419e01f3cc', 'pdf-90419e01f3cc', 'Computational Thinking', 'Direct PDF - Computer Science', 'PDF linked by Free Programming Books and served by cs.cmu.edu. The file is 0.1 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 0.1 MB', 'https://www.cs.cmu.edu/~15110-s13/Wing06-ct.pdf', 'PDF BOOK', '0.1 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-176b7a5ad392', 'pdf-176b7a5ad392', 'Computer Science Class XI', 'Direct PDF - Computer Science', 'PDF linked by Free Programming Books and served by cbseacademic.nic.in. The file is 14.0 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 14.0 MB', 'https://cbseacademic.nic.in/web_material/doc/cs/1_Computer-Science-Python-Book-Class-XI.pdf', 'PDF BOOK', '14.0 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-0894bcb4288f', 'pdf-0894bcb4288f', 'Computer Science Class XII', 'Direct PDF - Computer Science', 'PDF linked by Free Programming Books and served by cbseacademic.nic.in. The file is 13.2 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 13.2 MB', 'https://cbseacademic.nic.in/web_material/doc/cs/2_Computer_Science_Python_ClassXII.pdf', 'PDF BOOK', '13.2 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-153c86dd3ece', 'pdf-153c86dd3ece', 'Creative Commons: a user guide', 'Direct PDF - Licensing', 'PDF linked by Free Programming Books and served by dn760105.eu.archive.org. The file is 1.6 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 1.6 MB', 'https://dn760105.eu.archive.org/0/items/CreativeCommonsUserGuide/CreativeCommonsUserGuide.pdf', 'PDF BOOK', '1.6 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-ea50c56f7145', 'pdf-ea50c56f7145', 'CSS Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 3.3 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 3.3 MB', 'https://downloads.goalkicker.com/CSSBook/CSSNotesForProfessionals.pdf', 'PDF BOOK', '3.3 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-c43f38c92597', 'pdf-c43f38c92597', 'Data Mining Concepts and Techniques', 'Direct PDF - Data Science', 'PDF linked by Free Programming Books and served by ia600603.us.archive.org. The file is 12.0 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 12.0 MB', 'https://ia600603.us.archive.org/2/items/datamining_201811/DS-book%20u5.pdf', 'PDF BOOK', '12.0 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-ed7983546e1f', 'pdf-ed7983546e1f', 'Data Structures', 'Direct PDF - Algorithms & Data Structures', 'PDF linked by Free Programming Books and served by adityacse.weebly.com. The file is 9.4 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 9.4 MB', 'https://adityacse.weebly.com/uploads/2/4/0/7/24078687/data-structures.pdf', 'PDF BOOK', '9.4 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-f5e6324a020e', 'pdf-f5e6324a020e', 'Data Structures and Algorithm Analysis in C++', 'Direct PDF - Algorithms & Data Structures', 'PDF linked by Free Programming Books and served by people.cs.vt.edu. The file is 3.5 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 3.5 MB', 'https://people.cs.vt.edu/~shaffer/Book/C++3elatest.pdf', 'PDF BOOK', '3.5 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-e1e8d02efe53', 'pdf-e1e8d02efe53', 'Data Structures and Algorithm Analysis in Java', 'Direct PDF - Algorithms & Data Structures', 'PDF linked by Free Programming Books and served by people.cs.vt.edu. The file is 3.4 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 3.4 MB', 'https://people.cs.vt.edu/~shaffer/Book/JAVA3elatest.pdf', 'PDF BOOK', '3.4 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-dacd0959dfcb', 'pdf-dacd0959dfcb', 'Database Explorations', 'Direct PDF - Database', 'PDF linked by Free Programming Books and served by dcs.warwick.ac.uk. The file is 3.1 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 3.1 MB', 'https://www.dcs.warwick.ac.uk/~hugh/TTM/Database-Explorations-revision-2.pdf', 'PDF BOOK', '3.1 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-cfba270aa76e', 'pdf-cfba270aa76e', 'Database Fundamentals', 'Direct PDF - Database', 'PDF linked by Free Programming Books and served by public.dhe.ibm.com. The file is 5.1 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 5.1 MB', 'https://public.dhe.ibm.com/software/dw/db2/express-c/wiki/Database_fundamentals.pdf', 'PDF BOOK', '5.1 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-486a68027a21', 'pdf-486a68027a21', 'Database Management Systems Solutions Manual Third Edition', 'Direct PDF - Database', 'PDF linked by Free Programming Books and served by pages.cs.wisc.edu. The file is 1.0 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 1.0 MB', 'https://pages.cs.wisc.edu/~dbbook/openAccess/thirdEdition/solutions/ans3ed-oddonly.pdf', 'PDF BOOK', '1.0 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-f8c0d4f92253', 'pdf-f8c0d4f92253', 'Databases, Types, and The Relational Model: The Third Manifesto', 'Direct PDF - Database', 'PDF linked by Free Programming Books and served by dcs.warwick.ac.uk. The file is 3.4 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 3.4 MB', 'https://www.dcs.warwick.ac.uk/~hugh/TTM/DTATRM.pdf', 'PDF BOOK', '3.4 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-155a3b120885', 'pdf-155a3b120885', 'Deep into Pharo', 'Direct PDF - Computer Science', 'PDF linked by Open Textbook Library and served by files.pharo.org. The file is 7.3 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 7.3 MB', 'https://files.pharo.org/books-pdfs/deep-into-pharo/2013-DeepIntoPharo-EN.pdf', 'PDF BOOK', '7.3 MB PDF', array['Books', 'PDF', 'Study Material', 'Open Textbook Library']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-948c9c14aedf', 'pdf-948c9c14aedf', 'Designing Virtual Worlds', 'Direct PDF - Game Development', 'PDF linked by Free Programming Books and served by mud.co.uk. The file is 5.0 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 5.0 MB', 'https://mud.co.uk/richard/DesigningVirtualWorlds.pdf', 'PDF BOOK', '5.0 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-72ba7ab9f3cd', 'pdf-72ba7ab9f3cd', 'Entity Framework Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 1.5 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 1.5 MB', 'https://downloads.goalkicker.com/EntityFrameworkBook/EntityFrameworkNotesForProfessionals.pdf', 'PDF BOOK', '1.5 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-45478a0bad8f', 'pdf-45478a0bad8f', 'Excel® VBA Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 2.5 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 2.5 MB', 'https://downloads.goalkicker.com/ExcelVBABook/ExcelVBANotesForProfessionals.pdf', 'PDF BOOK', '2.5 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-9abaea452b7e', 'pdf-9abaea452b7e', 'Foundations of Constructive Probability Theory', 'Direct PDF - Mathematics', 'PDF linked by Free Programming Books and served by arxiv.org. The file is 4.3 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 4.3 MB', 'https://arxiv.org/pdf/1906.01803', 'PDF BOOK', '4.3 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-ba23441cc4ee', 'pdf-ba23441cc4ee', 'Foundations of Data Science', 'Direct PDF - Data Science', 'PDF linked by Free Programming Books and served by cs.cornell.edu. The file is 2.4 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 2.4 MB', 'https://www.cs.cornell.edu/jeh/book.pdf', 'PDF BOOK', '2.4 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-f4b59b7dbc0e', 'pdf-f4b59b7dbc0e', 'Fundamentals of Electrical Engineering I', 'Direct PDF - Electrical Engineering, Engineering & Technology', 'PDF linked by Open Textbook Library and served by ece.rice.edu. The file is 3.4 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 3.4 MB', 'https://www.ece.rice.edu/~dhj/courses/elec241/col10040.pdf', 'PDF BOOK', '3.4 MB PDF', array['Books', 'PDF', 'Study Material', 'Open Textbook Library']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-a14373ab7ecb', 'pdf-a14373ab7ecb', 'Fundamentos de sistemas operativos', 'Direct PDF - Engineering & Technology', 'PDF linked by Open Textbook Library and served by sistop.org. The file is 11.5 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 11.5 MB', 'https://sistop.org/pdf/sistemas_operativos.pdf', 'PDF BOOK', '11.5 MB PDF', array['Books', 'PDF', 'Study Material', 'Open Textbook Library']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-2681bb570033', 'pdf-2681bb570033', 'Git® Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 2.5 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 2.5 MB', 'https://downloads.goalkicker.com/GitBook/GitNotesForProfessionals.pdf', 'PDF BOOK', '2.5 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-5b16858e4887', 'pdf-5b16858e4887', 'Haskell Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 1.9 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 1.9 MB', 'https://downloads.goalkicker.com/HaskellBook/HaskellNotesForProfessionals.pdf', 'PDF BOOK', '1.9 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-9e4d104d63e3', 'pdf-9e4d104d63e3', 'Hibernate Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 0.7 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 0.7 MB', 'https://downloads.goalkicker.com/HibernateBook/HibernateNotesForProfessionals.pdf', 'PDF BOOK', '0.7 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-5d65fd0d29bd', 'pdf-5d65fd0d29bd', 'How to Think Like a Computer Scientist: Learning with Python', 'Direct PDF - Computer Science, Programming Languages', 'PDF linked by Open Textbook Library and served by greenteapress.com. The file is 1.0 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 1.0 MB', 'https://greenteapress.com/thinkpython/thinkCSpy/thinkCSpy.pdf', 'PDF BOOK', '1.0 MB PDF', array['Books', 'PDF', 'Study Material', 'Open Textbook Library']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-a507ddd2f8b7', 'pdf-a507ddd2f8b7', 'HTML5 Canvas Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 1.9 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 1.9 MB', 'https://downloads.goalkicker.com/HTML5CanvasBook/HTML5CanvasNotesForProfessionals.pdf', 'PDF BOOK', '1.9 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-20a7c4fa9d82', 'pdf-20a7c4fa9d82', 'HTML5 Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 1.3 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 1.3 MB', 'https://downloads.goalkicker.com/HTML5Book/HTML5NotesForProfessionals.pdf', 'PDF BOOK', '1.3 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-1dc1aeab28f5', 'pdf-1dc1aeab28f5', 'Information Retrieval: Implementing and Evaluating Search Engines', 'Direct PDF - Information Retrieval', 'PDF linked by Free Programming Books and served by mitmecsept.wordpress.com. The file is 4.2 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 4.2 MB', 'https://mitmecsept.wordpress.com/wp-content/uploads/2018/05/stefan-bc3bcttcher-charles-l-a-clarke-gordon-v-cormack-information-retrieval-implementing-and-evaluating-search-engines-2010-mit.pdf', 'PDF BOOK', '4.2 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-8f90aaa04689', 'pdf-8f90aaa04689', 'Internet Advertising: An Interplay among Advertisers, Online Publishers, Ad Exchanges and Web Users', 'Direct PDF - Data Science', 'PDF linked by Free Programming Books and served by arxiv.org. The file is 1.6 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 1.6 MB', 'https://arxiv.org/pdf/1206.1754v2', 'PDF BOOK', '1.6 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-c4906eec9c93', 'pdf-c4906eec9c93', 'Introduction to Game Theory: a Discovery Approach', 'Direct PDF - Applied, Mathematics', 'PDF linked by Open Textbook Library and served by nordstrommath.com. The file is 0.6 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 0.6 MB', 'https://nordstrommath.com/IGT2ndEd.pdf', 'PDF BOOK', '0.6 MB PDF', array['Books', 'PDF', 'Study Material', 'Open Textbook Library']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-226e4060d864', 'pdf-226e4060d864', 'Introduction to GNU Octave: A brief tutorial for linear algebra and calculus students', 'Direct PDF - Algebra, Calculus, Pure, Mathematics', 'PDF linked by Open Textbook Library and served by wcc.vccs.edu. The file is 17.0 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 17.0 MB', 'https://www.wcc.vccs.edu/sites/default/files/Introduction-to-GNU-Octave.pdf', 'PDF BOOK', '17.0 MB PDF', array['Books', 'PDF', 'Study Material', 'Open Textbook Library']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-1c0a5ffbbf34', 'pdf-1c0a5ffbbf34', 'Introduction to Statistical Thinking', 'Direct PDF - Computer Science, Applied, Mathematics, Statistics', 'PDF linked by Open Textbook Library and served by eleuven.github.io. The file is 2.3 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 2.3 MB', 'https://eleuven.github.io/statthink/statthink.pdf', 'PDF BOOK', '2.3 MB PDF', array['Books', 'PDF', 'Study Material', 'Open Textbook Library']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-2f8331cea2aa', 'pdf-2f8331cea2aa', 'iOS® Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 14.2 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 14.2 MB', 'https://downloads.goalkicker.com/iOSBook/iOSNotesForProfessionals.pdf', 'PDF BOOK', '14.2 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-4397b5ffda10', 'pdf-4397b5ffda10', 'Java, Java, Java: Object-Oriented Problem Solving', 'Direct PDF - Computer Science, Programming Languages', 'PDF linked by Open Textbook Library and served by cs.trincoll.edu. The file is 5.6 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 5.6 MB', 'https://www.cs.trincoll.edu/~ram/jjj/jjj-os-20170625.pdf', 'PDF BOOK', '5.6 MB PDF', array['Books', 'PDF', 'Study Material', 'Open Textbook Library']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-d7a5aea566ca', 'pdf-d7a5aea566ca', 'Java® Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 7.0 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 7.0 MB', 'https://downloads.goalkicker.com/JavaBook/JavaNotesForProfessionals.pdf', 'PDF BOOK', '7.0 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-faedc8111dd7', 'pdf-faedc8111dd7', 'JavaScript® Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 4.1 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 4.1 MB', 'https://downloads.goalkicker.com/JavaScriptBook/JavaScriptNotesForProfessionals.pdf', 'PDF BOOK', '4.1 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-edb1e04b0604', 'pdf-edb1e04b0604', 'jQuery® Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 0.9 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 0.9 MB', 'https://downloads.goalkicker.com/jQueryBook/jQueryNotesForProfessionals.pdf', 'PDF BOOK', '0.9 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-709fbf945656', 'pdf-709fbf945656', 'Kotlin® Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 1.0 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 1.0 MB', 'https://downloads.goalkicker.com/KotlinBook/KotlinNotesForProfessionals.pdf', 'PDF BOOK', '1.0 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-fbc7b4111a6b', 'pdf-fbc7b4111a6b', 'LaTeX Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 1.4 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 1.4 MB', 'https://downloads.goalkicker.com/LaTeXBook/LaTeXNotesForProfessionals.pdf', 'PDF BOOK', '1.4 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-ae4634308722', 'pdf-ae4634308722', 'Learning Algorithm', 'Direct PDF - Algorithms & Data Structures', 'PDF linked by Free Programming Books and served by riptutorial.com. The file is 3.6 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 3.6 MB', 'https://riptutorial.com/Download/algorithm.pdf', 'PDF BOOK', '3.6 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-d38d1531ccf1', 'pdf-d38d1531ccf1', 'Let''s Build a Compiler', 'Direct PDF - Compiler Design', 'PDF linked by Free Programming Books and served by stack.nl. The file is 1.1 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 1.1 MB', 'https://www.stack.nl/~marcov/compiler.pdf', 'PDF BOOK', '1.1 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-4cb3c195e24e', 'pdf-4cb3c195e24e', 'Linux® Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 0.8 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 0.8 MB', 'https://downloads.goalkicker.com/LinuxBook/LinuxNotesForProfessionals.pdf', 'PDF BOOK', '0.8 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-d01e0b603777', 'pdf-d01e0b603777', 'Mastering Generative AI and Prompt Engineering: A Practical Guide for Data Scientists', 'Direct PDF - Artificial Intelligence', 'PDF linked by Free Programming Books and served by datasciencehorizons.com. The file is 1.7 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 1.7 MB', 'https://datasciencehorizons.com/pub/Mastering_Generative_AI_Prompt_Engineering_Data_Science_Horizons_v2.pdf', 'PDF BOOK', '1.7 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-5a5d25a050e6', 'pdf-5a5d25a050e6', 'Mastering the FreeRTOS Real Time Kernel - a Hands On Tutorial Guide', 'Direct PDF - Embedded Systems', 'Official FreeRTOS Kernel Book (Release v1.1.0) PDF, 7.4 MB, published by FreeRTOS/Amazon Web Services. Visit the official source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 7.4 MB', 'https://github.com/FreeRTOS/FreeRTOS-Kernel-Book/releases/download/V1.1.0/Mastering-the-FreeRTOS-Real-Time-Kernel.v1.1.0.pdf', 'PDF BOOK', '7.4 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-dde96cd86906', 'pdf-dde96cd86906', 'Math in Society', 'Direct PDF - Mathematics', 'PDF linked by Open Textbook Library and served by opentextbookstore.com. The file is 8.3 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 8.3 MB', 'https://www.opentextbookstore.com/mathinsociety/2.5/MathinSociety.pdf', 'PDF BOOK', '8.3 MB PDF', array['Books', 'PDF', 'Study Material', 'Open Textbook Library']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-5f14f1539e4e', 'pdf-5f14f1539e4e', 'Mathematics for Machine Learning', 'Direct PDF - Machine Learning', 'PDF linked by Free Programming Books and served by gwthomas.github.io. The file is 0.7 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 0.7 MB', 'https://gwthomas.github.io/docs/math4ml.pdf', 'PDF BOOK', '0.7 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-979a8a48c890', 'pdf-979a8a48c890', 'MATLAB® Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 2.8 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 2.8 MB', 'https://downloads.goalkicker.com/MATLABBook/MATLABNotesForProfessionals.pdf', 'PDF BOOK', '2.8 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-7cbe515351d7', 'pdf-7cbe515351d7', 'Matters Computational: Ideas, Algorithms, Source Code', 'Direct PDF - Algorithms & Data Structures', 'PDF linked by Free Programming Books and served by jjj.de. The file is 3.3 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 3.3 MB', 'https://www.jjj.de/fxt/fxtbook.pdf', 'PDF BOOK', '3.3 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-a1a026dd13bf', 'pdf-a1a026dd13bf', 'Microsoft Technologies 3, DevOps for ASP.NET Core Developers', 'Direct PDF - 0 - Meta-Lists', 'PDF linked by Free Programming Books and served by raw.githubusercontent.com. The file is 2.7 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 2.7 MB', 'https://raw.githubusercontent.com/dotnet-architecture/eBooks/main/current/devops-aspnet-core/DevOps-for-ASP.NET-Core-Developers.pdf', 'PDF BOOK', '2.7 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-46b1c25662df', 'pdf-46b1c25662df', 'Microsoft® SQL Server® Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 2.6 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 2.6 MB', 'https://downloads.goalkicker.com/MicrosoftSQLServerBook/MicrosoftSQLServerNotesForProfessionals.pdf', 'PDF BOOK', '2.6 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-dd4bae97a59e', 'pdf-dd4bae97a59e', 'MongoDB® Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 0.9 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 0.9 MB', 'https://downloads.goalkicker.com/MongoDBBook/MongoDBNotesForProfessionals.pdf', 'PDF BOOK', '0.9 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-3caa6ca737d7', 'pdf-3caa6ca737d7', 'MySQL® Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 1.9 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 1.9 MB', 'https://downloads.goalkicker.com/MySQLBook/MySQLNotesForProfessionals.pdf', 'PDF BOOK', '1.9 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-80046320bbfc', 'pdf-80046320bbfc', 'Node.JS® Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 2.8 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 2.8 MB', 'https://downloads.goalkicker.com/NodeJSBook/NodeJSNotesForProfessionals.pdf', 'PDF BOOK', '2.8 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-36f0a394ba3f', 'pdf-36f0a394ba3f', 'Object-Oriented Reengineering Patterns', 'Direct PDF - Computer Science', 'PDF linked by Open Textbook Library and served by oscar.nierstrasz.org. The file is 2.7 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 2.7 MB', 'https://www.oscar.nierstrasz.org/files/oorp/OORP-2013-11-27.pdf', 'PDF BOOK', '2.7 MB PDF', array['Books', 'PDF', 'Study Material', 'Open Textbook Library']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-c52c78589e0a', 'pdf-c52c78589e0a', 'Objective-C® Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 1.3 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 1.3 MB', 'https://downloads.goalkicker.com/ObjectiveCBook/ObjectiveCNotesForProfessionals.pdf', 'PDF BOOK', '1.3 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-2957d5ece561', 'pdf-2957d5ece561', 'Oracle® Database Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 1.2 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 1.2 MB', 'https://downloads.goalkicker.com/OracleDatabaseBook/OracleDatabaseNotesForProfessionals.pdf', 'PDF BOOK', '1.2 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-14b74d85e424', 'pdf-14b74d85e424', 'Pattern Recognition and Machine Learning', 'Direct PDF - Machine Learning', 'PDF linked by Free Programming Books and served by microsoft.com. The file is 17.3 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 17.3 MB', 'https://www.microsoft.com/en-us/research/wp-content/uploads/2006/01/Bishop-Pattern-Recognition-and-Machine-Learning-2006.pdf', 'PDF BOOK', '17.3 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-425f647486d9', 'pdf-425f647486d9', 'Patterns, Predictions, And Actions: A story about machine learning', 'Direct PDF - Machine Learning', 'PDF linked by Free Programming Books and served by mlstory.org. The file is 1.9 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 1.9 MB', 'https://mlstory.org/pdf/patterns.pdf', 'PDF BOOK', '1.9 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-f25e40e4bc16', 'pdf-f25e40e4bc16', 'Perl® Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 1.2 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 1.2 MB', 'https://downloads.goalkicker.com/PerlBook/PerlNotesForProfessionals.pdf', 'PDF BOOK', '1.2 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-77fcda91ffd1', 'pdf-77fcda91ffd1', 'PHP Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 3.5 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 3.5 MB', 'https://downloads.goalkicker.com/PHPBook/PHPNotesForProfessionals.pdf', 'PDF BOOK', '3.5 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-4b78d4f88a13', 'pdf-4b78d4f88a13', 'PostgreSQL® Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 0.9 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 0.9 MB', 'https://downloads.goalkicker.com/PostgreSQLBook/PostgreSQLNotesForProfessionals.pdf', 'PDF BOOK', '0.9 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-ebe28626ef3c', 'pdf-ebe28626ef3c', 'PowerShell® Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 1.7 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 1.7 MB', 'https://downloads.goalkicker.com/PowerShellBook/PowerShellNotesForProfessionals.pdf', 'PDF BOOK', '1.7 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-49ba71fbe090', 'pdf-49ba71fbe090', 'Principles of Algorithmic Problem Solving', 'Direct PDF - Competitive Programming', 'PDF linked by Free Programming Books and served by jsannemo.se. The file is 2.7 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 2.7 MB', 'https://jsannemo.se/latest.pdf', 'PDF BOOK', '2.7 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-9272f140facf', 'pdf-9272f140facf', 'Producing Open Source Software: How to Run a Successful Free Software Project', 'Direct PDF - Computer Science', 'PDF linked by Open Textbook Library and served by producingoss.com. The file is 1.1 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 1.1 MB', 'https://producingoss.com/en/producingoss-letter.pdf', 'PDF BOOK', '1.1 MB PDF', array['Books', 'PDF', 'Study Material', 'Open Textbook Library']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-0a8f9a7dd8b6', 'pdf-0a8f9a7dd8b6', 'Programming Persistent Memory: A Comprehensive Guide for Developers', 'Direct PDF - Computer Science, Programming Languages', 'PDF linked by Open Textbook Library and served by link.springer.com. The file is 8.9 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 8.9 MB', 'https://link.springer.com/content/pdf/10.1007/978-1-4842-4932-1.pdf?pdf=button+sticky&error=cookies_not_supported&code=2bdb9d5c-8583-4fa1-b7ad-c769851d1a04', 'PDF BOOK', '8.9 MB PDF', array['Books', 'PDF', 'Study Material', 'Open Textbook Library']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-8a5c97950fbe', 'pdf-8a5c97950fbe', 'Purely Functional Data Structures', 'Direct PDF - Algorithms & Data Structures', 'PDF linked by Free Programming Books and served by cs.cmu.edu. The file is 0.6 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 0.6 MB', 'https://www.cs.cmu.edu/~rwh/students/okasaki.pdf', 'PDF BOOK', '0.6 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-159d6c7de708', 'pdf-159d6c7de708', 'Python® Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 6.1 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 6.1 MB', 'https://downloads.goalkicker.com/PythonBook/PythonNotesForProfessionals.pdf', 'PDF BOOK', '6.1 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-b64c4bd5173d', 'pdf-b64c4bd5173d', 'R Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 6.5 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 6.5 MB', 'https://downloads.goalkicker.com/RBook/RNotesForProfessionals.pdf', 'PDF BOOK', '6.5 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-7d6d9770279d', 'pdf-7d6d9770279d', 'React JS Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 1.0 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 1.0 MB', 'https://downloads.goalkicker.com/ReactJSBook/ReactJSNotesForProfessionals.pdf', 'PDF BOOK', '1.0 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-dc7aaeb9673d', 'pdf-dc7aaeb9673d', 'React Native Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 1.3 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 1.3 MB', 'https://downloads.goalkicker.com/ReactNativeBook/ReactNativeNotesForProfessionals.pdf', 'PDF BOOK', '1.3 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-fd73b7dbbd2c', 'pdf-fd73b7dbbd2c', 'Ruby on Rails® Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 2.1 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 2.1 MB', 'https://downloads.goalkicker.com/RubyOnRailsBook/RubyOnRailsNotesForProfessionals.pdf', 'PDF BOOK', '2.1 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-3d6f70d5efc4', 'pdf-3d6f70d5efc4', 'Ruby® Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 1.9 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 1.9 MB', 'https://downloads.goalkicker.com/RubyBook/RubyNotesForProfessionals.pdf', 'PDF BOOK', '1.9 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-6ee37b464764', 'pdf-6ee37b464764', 'Spring® Framework Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 0.8 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 0.8 MB', 'https://downloads.goalkicker.com/SpringFrameworkBook/SpringFrameworkNotesForProfessionals.pdf', 'PDF BOOK', '0.8 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-ffd231cc8f1b', 'pdf-ffd231cc8f1b', 'SQL Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 1.5 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 1.5 MB', 'https://downloads.goalkicker.com/SQLBook/SQLNotesForProfessionals.pdf', 'PDF BOOK', '1.5 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-0f852c4ecfe7', 'pdf-0f852c4ecfe7', 'Statistical Inference For Everyone', 'Direct PDF - Applied, Mathematics, Statistics', 'PDF linked by Open Textbook Library and served by raw.githubusercontent.com. The file is 6.2 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 6.2 MB', 'https://raw.githubusercontent.com/bblais/Statistical-Inference-for-Everyone/master/Statistical%20Inference%20For%20Everyone.pdf', 'PDF BOOK', '6.2 MB PDF', array['Books', 'PDF', 'Study Material', 'Open Textbook Library']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-3a9a5df1da5d', 'pdf-3a9a5df1da5d', 'Swift™ Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 2.7 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 2.7 MB', 'https://downloads.goalkicker.com/SwiftBook/SwiftNotesForProfessionals.pdf', 'PDF BOOK', '2.7 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-fc4b7fbb847d', 'pdf-fc4b7fbb847d', 'Tea Time Linear Algebra Explorations in Mathematics', 'Direct PDF - Algebra, Pure', 'PDF linked by Open Textbook Library and served by raw.githubusercontent.com. The file is 9.5 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 9.5 MB', 'https://raw.githubusercontent.com/lqbrin/tea-time-linear/main/TeaTimeLinearAlgebra-edition02.pdf', 'PDF BOOK', '9.5 MB PDF', array['Books', 'PDF', 'Study Material', 'Open Textbook Library']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-9cf863b32985', 'pdf-9cf863b32985', 'The Little Book of Deep Learning', 'Direct PDF - Machine Learning', 'PDF linked by Free Programming Books and served by fleuret.org. The file is 4.5 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 4.5 MB', 'https://fleuret.org/public/lbdl.pdf', 'PDF BOOK', '4.5 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-a6ce6a87f56c', 'pdf-a6ce6a87f56c', 'The Quest for Artificial Intelligence: A History of Ideas and Achievements', 'Direct PDF - Artificial Intelligence', 'PDF linked by Free Programming Books and served by ai.stanford.edu. The file is 15.3 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 15.3 MB', 'https://ai.stanford.edu/~nilsson/QAI/qai.pdf', 'PDF BOOK', '15.3 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-977ffa5b01df', 'pdf-977ffa5b01df', 'VBA Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 2.2 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 2.2 MB', 'https://downloads.goalkicker.com/VBABook/VBANotesForProfessionals.pdf', 'PDF BOOK', '2.2 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-557eb1892cc7', 'pdf-557eb1892cc7', 'Vi Improved -- Vim', 'Direct PDF - IDE and editors', 'PDF linked by Free Programming Books and served by truth.sk. The file is 3.7 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 3.7 MB', 'https://www.truth.sk/vim/vimbook-OPL.pdf', 'PDF BOOK', '3.7 MB PDF', array['Books', 'PDF', 'Study Material', 'Free Programming Books']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-9e9d5a03b7a9', 'pdf-9e9d5a03b7a9', 'Visual Basic® .NET Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 2.2 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 2.2 MB', 'https://downloads.goalkicker.com/VisualBasic_NETBook/VisualBasic_NETNotesForProfessionals.pdf', 'PDF BOOK', '2.2 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-5837aa64a887', 'pdf-5837aa64a887', 'Xamarin.Forms Notes for Professionals', 'Direct PDF - GoalKicker programming notes', 'PDF linked by GoalKicker and served by downloads.goalkicker.com. The file is 2.6 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 2.6 MB', 'https://downloads.goalkicker.com/XamarinFormsBook/XamarinFormsNotesForProfessionals.pdf', 'PDF BOOK', '2.6 MB PDF', array['Books', 'PDF', 'Study Material', 'GoalKicker']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published'),
('res-pdf-2a96cb21e94a', 'pdf-2a96cb21e94a', 'Yet Another Introductory Number Theory Textbook (Cryptology Emphasis Version)', 'Direct PDF - Applied', 'PDF linked by Open Textbook Library and served by poritz.net. The file is 0.8 MB; visit the source for its terms and current edition.', 'handbook', 'BOOK', 'Multi-Language', array['JavaScript / TS', 'Python', 'C', 'C++', 'C#', 'Java', 'PHP', 'Ruby', 'Swift', 'Kotlin', 'Dart', 'Go', 'Rust', 'Scala', 'Elixir', 'Haskell', 'Clojure', 'Erlang', 'OCaml', 'F#', 'Julia', 'R', 'MATLAB', 'Lua', 'Perl', 'Zig', 'Fortran', 'Solidity', 'Groovy', 'SQL', 'Bash / Shell']::text[], 'All Levels', null, 'PDF', 'PDF - 0.8 MB', 'https://www.poritz.net/jonathan/share/yaintt.pdf', 'PDF BOOK', '0.8 MB PDF', array['Books', 'PDF', 'Study Material', 'Open Textbook Library']::text[], array['Direct PDF link opens in the in-app viewer when permitted by the source', 'Use the PDF toolbar to download a local copy', 'The file stays hosted by its original source']::text[], null, null, null, false, 'published')
on conflict do nothing;

-- Duplicate catalog IDs now resolve to canonical resources.
insert into public.resource_aliases (alias_id, resource_id)
values
('res-learn-c', 'res-cs50'),
('res-learn-roadmap-sh', 'res-roadmap-sh'),
('res-learn-free-programming-books', 'res-free-books'),
('res-dsa-mit-youtube', 'res-dsa-mit-6006'),
('res-extra-eloquent-javascript', 'res-eloquent-js'),
('res-extra-javascript-info', 'res-js-info'),
('res-extra-rust-book', 'res-rust-book'),
('res-extra-git-book', 'res-pro-git'),
('res-extra-ostep', 'res-ostep'),
('res-extra-fullstack-open', 'res-fullstack-open'),
('res-extra-learn-html-css', 'res-web-dev'),
('res-extra-fastai-course', 'res-fastai')
on conflict (alias_id) do update set resource_id = excluded.resource_id;

-- Book details seed
-- Generated from src/data/freePdfBooks.ts. Re-run with: node scripts/generate-books-seed.mjs
-- Requires supabase/seed.sql (resources with type = BOOK) before this seed.
insert into public.book_details (
  id, category_id, cover_image_url, source_url, file_url, file_format,
  publisher, licence, file_size, download_allowed, table_of_contents,
  created_by, updated_at
)
values
('res-pdf-8bfc87de693d', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/DotNETFrameworkBook/DotNETFrameworkNotesForProfessionals.pdf', 'https://downloads.goalkicker.com/DotNETFrameworkBook/DotNETFrameworkNotesForProfessionals.pdf', 'PDF - 1.7 MB', 'GoalKicker', 'See source licence', 1782579, true, array[]::text[], null, now()),
('res-pdf-430bc3252b7e', 'computer-science-fundamentals', null, 'https://arxiv.org/pdf/1709.02840', null, 'PDF - 2.1 MB', 'Free Programming Books', 'See official source', 2202010, false, array[]::text[], null, now()),
('res-pdf-fdbd545a46fd', 'computer-science-fundamentals', null, 'https://www.cs.utexas.edu/~boyer/acl.pdf', null, 'PDF - 1.0 MB', 'Free Programming Books', 'See official source', 1048576, false, array[]::text[], null, now()),
('res-pdf-86c6fe081160', 'computer-science-fundamentals', null, 'https://stephendavies.org/brisk.pdf', 'https://stephendavies.org/brisk.pdf', 'PDF - 1.7 MB', 'Open Textbook Library', 'See source licence', 1782579, true, array[]::text[], null, now()),
('res-pdf-c497e42ed39b', 'computer-science-fundamentals', null, 'https://matthbeck.github.io/papers/complex.pdf', null, 'PDF - 1.8 MB', 'Free Programming Books', 'See official source', 1887437, false, array[]::text[], null, now()),
('res-pdf-17f0bc1025f9', 'computer-science-fundamentals', null, 'https://cdn.shoemoney.com/aibook/AiBook.pdf', null, 'PDF - 4.5 MB', 'Free Programming Books', 'See official source', 4718592, false, array[]::text[], null, now()),
('res-pdf-00439f9c28ad', 'computer-science-fundamentals', null, 'https://textbookequity.org/Textbooks/Nievergelt_Algorithms%20and%20Data%20Structures08.pdf', null, 'PDF - 5.2 MB', 'Free Programming Books', 'See official source', 5452595, false, array[]::text[], null, now()),
('res-pdf-fbf59542cdbd', 'computer-science-fundamentals', null, 'https://sites.ualberta.ca/~szepesva/papers/RLAlgsInMDPs.pdf', null, 'PDF - 1.5 MB', 'Free Programming Books', 'See official source', 1572864, false, array[]::text[], null, now()),
('res-pdf-3527c5d999c5', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/AlgorithmsBook/AlgorithmsNotesForProfessionals.pdf', 'https://downloads.goalkicker.com/AlgorithmsBook/AlgorithmsNotesForProfessionals.pdf', 'PDF - 2.6 MB', 'GoalKicker', 'See source licence', 2726298, true, array[]::text[], null, now()),
('res-pdf-9f6b7b142d0d', 'computer-science-fundamentals', null, 'https://ia801603.us.archive.org/12/items/viviencellularautomata/vivien%20cellular%20automata.pdf', null, 'PDF - 9.0 MB', 'Free Programming Books', 'See official source', 9437184, false, array[]::text[], null, now()),
('res-pdf-16d80c70e03c', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/AndroidBook/AndroidNotesForProfessionals.pdf', 'https://downloads.goalkicker.com/AndroidBook/AndroidNotesForProfessionals.pdf', 'PDF - 11.9 MB', 'GoalKicker', 'See source licence', 12478054, true, array[]::text[], null, now()),
('res-pdf-8f39d9dc13f4', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/Angular2Book/Angular2NotesForProfessionals.pdf', 'https://downloads.goalkicker.com/Angular2Book/Angular2NotesForProfessionals.pdf', 'PDF - 1.7 MB', 'GoalKicker', 'See source licence', 1782579, true, array[]::text[], null, now()),
('res-pdf-25c59180dd09', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/AngularJSBook/AngularJSNotesForProfessionals.pdf', 'https://downloads.goalkicker.com/AngularJSBook/AngularJSNotesForProfessionals.pdf', 'PDF - 2.1 MB', 'GoalKicker', 'See source licence', 2202010, true, array[]::text[], null, now()),
('res-pdf-de86186890d2', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/BashBook/BashNotesForProfessionals.pdf', 'https://downloads.goalkicker.com/BashBook/BashNotesForProfessionals.pdf', 'PDF - 1.7 MB', 'GoalKicker', 'See source licence', 1782579, true, array[]::text[], null, now()),
('res-pdf-d034e93d807a', 'computer-science-fundamentals', null, 'https://stephendavies.org/blue.pdf', 'https://stephendavies.org/blue.pdf', 'PDF - 10.8 MB', 'Open Textbook Library', 'See source licence', 11324621, true, array[]::text[], null, now()),
('res-pdf-a35097ae56e0', 'computer-science-fundamentals', null, 'https://richardhammack.github.io/BookOfProof/Main.pdf', null, 'PDF - 1.8 MB', 'Free Programming Books', 'See official source', 1887437, false, array[]::text[], null, now()),
('res-pdf-1b30d0fc3b0c', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/CBook/CNotesForProfessionals.pdf', 'https://downloads.goalkicker.com/CBook/CNotesForProfessionals.pdf', 'PDF - 2.4 MB', 'GoalKicker', 'See source licence', 2516582, true, array[]::text[], null, now()),
('res-pdf-f12b3533381f', 'computer-science-fundamentals', null, 'https://raw.githubusercontent.com/Jason2Brownlee/CleverAlgorithms/master/release/clever_algorithms.pdf', null, 'PDF - 1.8 MB', 'Free Programming Books', 'See official source', 1887437, false, array[]::text[], null, now()),
('res-pdf-1f727423cd01', 'computer-science-fundamentals', null, 'https://cses.fi/book/book.pdf', null, 'PDF - 1.0 MB', 'Free Programming Books', 'See official source', 1048576, false, array[]::text[], null, now()),
('res-pdf-463cf5d46018', 'computer-science-fundamentals', null, 'https://holub.com/goodies/compiler/compilerDesignInC.pdf', null, 'PDF - 18.3 MB', 'Free Programming Books', 'See official source', 19188941, false, array[]::text[], null, now()),
('res-pdf-6aa8d3cf67ab', 'computer-science-fundamentals', null, 'https://chara.epfl.ch/~schinz/thesis-final-A4.pdf', null, 'PDF - 0.6 MB', 'Free Programming Books', 'See official source', 629146, false, array[]::text[], null, now()),
('res-pdf-90419e01f3cc', 'computer-science-fundamentals', null, 'https://www.cs.cmu.edu/~15110-s13/Wing06-ct.pdf', null, 'PDF - 0.1 MB', 'Free Programming Books', 'See official source', 104858, false, array[]::text[], null, now()),
('res-pdf-176b7a5ad392', 'computer-science-fundamentals', null, 'https://cbseacademic.nic.in/web_material/doc/cs/1_Computer-Science-Python-Book-Class-XI.pdf', null, 'PDF - 14.0 MB', 'Free Programming Books', 'See official source', 14680064, false, array[]::text[], null, now()),
('res-pdf-0894bcb4288f', 'computer-science-fundamentals', null, 'https://cbseacademic.nic.in/web_material/doc/cs/2_Computer_Science_Python_ClassXII.pdf', null, 'PDF - 13.2 MB', 'Free Programming Books', 'See official source', 13841203, false, array[]::text[], null, now()),
('res-pdf-153c86dd3ece', 'computer-science-fundamentals', null, 'https://dn760105.eu.archive.org/0/items/CreativeCommonsUserGuide/CreativeCommonsUserGuide.pdf', null, 'PDF - 1.6 MB', 'Free Programming Books', 'See official source', 1677722, false, array[]::text[], null, now()),
('res-pdf-ea50c56f7145', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/CSSBook/CSSNotesForProfessionals.pdf', 'https://downloads.goalkicker.com/CSSBook/CSSNotesForProfessionals.pdf', 'PDF - 3.3 MB', 'GoalKicker', 'See source licence', 3460301, true, array[]::text[], null, now()),
('res-pdf-c43f38c92597', 'computer-science-fundamentals', null, 'https://ia600603.us.archive.org/2/items/datamining_201811/DS-book%20u5.pdf', null, 'PDF - 12.0 MB', 'Free Programming Books', 'See official source', 12582912, false, array[]::text[], null, now()),
('res-pdf-ed7983546e1f', 'computer-science-fundamentals', null, 'https://adityacse.weebly.com/uploads/2/4/0/7/24078687/data-structures.pdf', null, 'PDF - 9.4 MB', 'Free Programming Books', 'See official source', 9856614, false, array[]::text[], null, now()),
('res-pdf-f5e6324a020e', 'computer-science-fundamentals', null, 'https://people.cs.vt.edu/~shaffer/Book/C++3elatest.pdf', null, 'PDF - 3.5 MB', 'Free Programming Books', 'See official source', 3670016, false, array[]::text[], null, now()),
('res-pdf-e1e8d02efe53', 'computer-science-fundamentals', null, 'https://people.cs.vt.edu/~shaffer/Book/JAVA3elatest.pdf', null, 'PDF - 3.4 MB', 'Free Programming Books', 'See official source', 3565158, false, array[]::text[], null, now()),
('res-pdf-dacd0959dfcb', 'computer-science-fundamentals', null, 'https://www.dcs.warwick.ac.uk/~hugh/TTM/Database-Explorations-revision-2.pdf', null, 'PDF - 3.1 MB', 'Free Programming Books', 'See official source', 3250586, false, array[]::text[], null, now()),
('res-pdf-cfba270aa76e', 'computer-science-fundamentals', null, 'https://public.dhe.ibm.com/software/dw/db2/express-c/wiki/Database_fundamentals.pdf', null, 'PDF - 5.1 MB', 'Free Programming Books', 'See official source', 5347738, false, array[]::text[], null, now()),
('res-pdf-486a68027a21', 'computer-science-fundamentals', null, 'https://pages.cs.wisc.edu/~dbbook/openAccess/thirdEdition/solutions/ans3ed-oddonly.pdf', null, 'PDF - 1.0 MB', 'Free Programming Books', 'See official source', 1048576, false, array[]::text[], null, now()),
('res-pdf-f8c0d4f92253', 'computer-science-fundamentals', null, 'https://www.dcs.warwick.ac.uk/~hugh/TTM/DTATRM.pdf', null, 'PDF - 3.4 MB', 'Free Programming Books', 'See official source', 3565158, false, array[]::text[], null, now()),
('res-pdf-155a3b120885', 'computer-science-fundamentals', null, 'https://files.pharo.org/books-pdfs/deep-into-pharo/2013-DeepIntoPharo-EN.pdf', 'https://files.pharo.org/books-pdfs/deep-into-pharo/2013-DeepIntoPharo-EN.pdf', 'PDF - 7.3 MB', 'Open Textbook Library', 'See source licence', 7654605, true, array[]::text[], null, now()),
('res-pdf-948c9c14aedf', 'computer-science-fundamentals', null, 'https://mud.co.uk/richard/DesigningVirtualWorlds.pdf', null, 'PDF - 5.0 MB', 'Free Programming Books', 'See official source', 5242880, false, array[]::text[], null, now()),
('res-pdf-72ba7ab9f3cd', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/EntityFrameworkBook/EntityFrameworkNotesForProfessionals.pdf', 'https://downloads.goalkicker.com/EntityFrameworkBook/EntityFrameworkNotesForProfessionals.pdf', 'PDF - 1.5 MB', 'GoalKicker', 'See source licence', 1572864, true, array[]::text[], null, now()),
('res-pdf-45478a0bad8f', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/ExcelVBABook/ExcelVBANotesForProfessionals.pdf', 'https://downloads.goalkicker.com/ExcelVBABook/ExcelVBANotesForProfessionals.pdf', 'PDF - 2.5 MB', 'GoalKicker', 'See source licence', 2621440, true, array[]::text[], null, now()),
('res-pdf-9abaea452b7e', 'computer-science-fundamentals', null, 'https://arxiv.org/pdf/1906.01803', null, 'PDF - 4.3 MB', 'Free Programming Books', 'See official source', 4508877, false, array[]::text[], null, now()),
('res-pdf-ba23441cc4ee', 'computer-science-fundamentals', null, 'https://www.cs.cornell.edu/jeh/book.pdf', null, 'PDF - 2.4 MB', 'Free Programming Books', 'See official source', 2516582, false, array[]::text[], null, now()),
('res-pdf-f4b59b7dbc0e', 'computer-science-fundamentals', null, 'https://www.ece.rice.edu/~dhj/courses/elec241/col10040.pdf', 'https://www.ece.rice.edu/~dhj/courses/elec241/col10040.pdf', 'PDF - 3.4 MB', 'Open Textbook Library', 'See source licence', 3565158, true, array[]::text[], null, now()),
('res-pdf-a14373ab7ecb', 'computer-science-fundamentals', null, 'https://sistop.org/pdf/sistemas_operativos.pdf', 'https://sistop.org/pdf/sistemas_operativos.pdf', 'PDF - 11.5 MB', 'Open Textbook Library', 'See source licence', 12058624, true, array[]::text[], null, now()),
('res-pdf-2681bb570033', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/GitBook/GitNotesForProfessionals.pdf', 'https://downloads.goalkicker.com/GitBook/GitNotesForProfessionals.pdf', 'PDF - 2.5 MB', 'GoalKicker', 'See source licence', 2621440, true, array[]::text[], null, now()),
('res-pdf-5b16858e4887', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/HaskellBook/HaskellNotesForProfessionals.pdf', 'https://downloads.goalkicker.com/HaskellBook/HaskellNotesForProfessionals.pdf', 'PDF - 1.9 MB', 'GoalKicker', 'See source licence', 1992294, true, array[]::text[], null, now()),
('res-pdf-9e4d104d63e3', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/HibernateBook/HibernateNotesForProfessionals.pdf', 'https://downloads.goalkicker.com/HibernateBook/HibernateNotesForProfessionals.pdf', 'PDF - 0.7 MB', 'GoalKicker', 'See source licence', 734003, true, array[]::text[], null, now()),
('res-pdf-5d65fd0d29bd', 'computer-science-fundamentals', null, 'https://greenteapress.com/thinkpython/thinkCSpy/thinkCSpy.pdf', 'https://greenteapress.com/thinkpython/thinkCSpy/thinkCSpy.pdf', 'PDF - 1.0 MB', 'Open Textbook Library', 'See source licence', 1048576, true, array[]::text[], null, now()),
('res-pdf-a507ddd2f8b7', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/HTML5CanvasBook/HTML5CanvasNotesForProfessionals.pdf', 'https://downloads.goalkicker.com/HTML5CanvasBook/HTML5CanvasNotesForProfessionals.pdf', 'PDF - 1.9 MB', 'GoalKicker', 'See source licence', 1992294, true, array[]::text[], null, now()),
('res-pdf-20a7c4fa9d82', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/HTML5Book/HTML5NotesForProfessionals.pdf', 'https://downloads.goalkicker.com/HTML5Book/HTML5NotesForProfessionals.pdf', 'PDF - 1.3 MB', 'GoalKicker', 'See source licence', 1363149, true, array[]::text[], null, now()),
('res-pdf-1dc1aeab28f5', 'computer-science-fundamentals', null, 'https://mitmecsept.wordpress.com/wp-content/uploads/2018/05/stefan-bc3bcttcher-charles-l-a-clarke-gordon-v-cormack-information-retrieval-implementing-and-evaluating-search-engines-2010-mit.pdf', null, 'PDF - 4.2 MB', 'Free Programming Books', 'See official source', 4404019, false, array[]::text[], null, now()),
('res-pdf-8f90aaa04689', 'computer-science-fundamentals', null, 'https://arxiv.org/pdf/1206.1754v2', null, 'PDF - 1.6 MB', 'Free Programming Books', 'See official source', 1677722, false, array[]::text[], null, now()),
('res-pdf-c4906eec9c93', 'computer-science-fundamentals', null, 'https://nordstrommath.com/IGT2ndEd.pdf', 'https://nordstrommath.com/IGT2ndEd.pdf', 'PDF - 0.6 MB', 'Open Textbook Library', 'See source licence', 629146, true, array[]::text[], null, now()),
('res-pdf-226e4060d864', 'computer-science-fundamentals', null, 'https://www.wcc.vccs.edu/sites/default/files/Introduction-to-GNU-Octave.pdf', 'https://www.wcc.vccs.edu/sites/default/files/Introduction-to-GNU-Octave.pdf', 'PDF - 17.0 MB', 'Open Textbook Library', 'See source licence', 17825792, true, array[]::text[], null, now()),
('res-pdf-1c0a5ffbbf34', 'computer-science-fundamentals', null, 'https://eleuven.github.io/statthink/statthink.pdf', 'https://eleuven.github.io/statthink/statthink.pdf', 'PDF - 2.3 MB', 'Open Textbook Library', 'See source licence', 2411725, true, array[]::text[], null, now()),
('res-pdf-2f8331cea2aa', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/iOSBook/iOSNotesForProfessionals.pdf', 'https://downloads.goalkicker.com/iOSBook/iOSNotesForProfessionals.pdf', 'PDF - 14.2 MB', 'GoalKicker', 'See source licence', 14889779, true, array[]::text[], null, now()),
('res-pdf-4397b5ffda10', 'computer-science-fundamentals', null, 'https://www.cs.trincoll.edu/~ram/jjj/jjj-os-20170625.pdf', 'https://www.cs.trincoll.edu/~ram/jjj/jjj-os-20170625.pdf', 'PDF - 5.6 MB', 'Open Textbook Library', 'See source licence', 5872026, true, array[]::text[], null, now()),
('res-pdf-d7a5aea566ca', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/JavaBook/JavaNotesForProfessionals.pdf', 'https://downloads.goalkicker.com/JavaBook/JavaNotesForProfessionals.pdf', 'PDF - 7.0 MB', 'GoalKicker', 'See source licence', 7340032, true, array[]::text[], null, now()),
('res-pdf-faedc8111dd7', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/JavaScriptBook/JavaScriptNotesForProfessionals.pdf', 'https://downloads.goalkicker.com/JavaScriptBook/JavaScriptNotesForProfessionals.pdf', 'PDF - 4.1 MB', 'GoalKicker', 'See source licence', 4299162, true, array[]::text[], null, now()),
('res-pdf-edb1e04b0604', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/jQueryBook/jQueryNotesForProfessionals.pdf', 'https://downloads.goalkicker.com/jQueryBook/jQueryNotesForProfessionals.pdf', 'PDF - 0.9 MB', 'GoalKicker', 'See source licence', 943718, true, array[]::text[], null, now()),
('res-pdf-709fbf945656', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/KotlinBook/KotlinNotesForProfessionals.pdf', 'https://downloads.goalkicker.com/KotlinBook/KotlinNotesForProfessionals.pdf', 'PDF - 1.0 MB', 'GoalKicker', 'See source licence', 1048576, true, array[]::text[], null, now()),
('res-pdf-fbc7b4111a6b', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/LaTeXBook/LaTeXNotesForProfessionals.pdf', 'https://downloads.goalkicker.com/LaTeXBook/LaTeXNotesForProfessionals.pdf', 'PDF - 1.4 MB', 'GoalKicker', 'See source licence', 1468006, true, array[]::text[], null, now()),
('res-pdf-ae4634308722', 'computer-science-fundamentals', null, 'https://riptutorial.com/Download/algorithm.pdf', null, 'PDF - 3.6 MB', 'Free Programming Books', 'See official source', 3774874, false, array[]::text[], null, now()),
('res-pdf-d38d1531ccf1', 'computer-science-fundamentals', null, 'https://www.stack.nl/~marcov/compiler.pdf', null, 'PDF - 1.1 MB', 'Free Programming Books', 'See official source', 1153434, false, array[]::text[], null, now()),
('res-pdf-4cb3c195e24e', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/LinuxBook/LinuxNotesForProfessionals.pdf', 'https://downloads.goalkicker.com/LinuxBook/LinuxNotesForProfessionals.pdf', 'PDF - 0.8 MB', 'GoalKicker', 'See source licence', 838861, true, array[]::text[], null, now()),
('res-pdf-d01e0b603777', 'computer-science-fundamentals', null, 'https://datasciencehorizons.com/pub/Mastering_Generative_AI_Prompt_Engineering_Data_Science_Horizons_v2.pdf', null, 'PDF - 1.7 MB', 'Free Programming Books', 'See official source', 1782579, false, array[]::text[], null, now()),
('res-pdf-5a5d25a050e6', 'computer-science-fundamentals', null, 'https://github.com/FreeRTOS/FreeRTOS-Kernel-Book/releases/download/V1.1.0/Mastering-the-FreeRTOS-Real-Time-Kernel.v1.1.0.pdf', null, 'PDF - 7.4 MB', 'Free Programming Books', 'See official source', 7759462, false, array[]::text[], null, now()),
('res-pdf-dde96cd86906', 'computer-science-fundamentals', null, 'https://www.opentextbookstore.com/mathinsociety/2.5/MathinSociety.pdf', 'https://www.opentextbookstore.com/mathinsociety/2.5/MathinSociety.pdf', 'PDF - 8.3 MB', 'Open Textbook Library', 'See source licence', 8703181, true, array[]::text[], null, now()),
('res-pdf-5f14f1539e4e', 'computer-science-fundamentals', null, 'https://gwthomas.github.io/docs/math4ml.pdf', null, 'PDF - 0.7 MB', 'Free Programming Books', 'See official source', 734003, false, array[]::text[], null, now()),
('res-pdf-979a8a48c890', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/MATLABBook/MATLABNotesForProfessionals.pdf', 'https://downloads.goalkicker.com/MATLABBook/MATLABNotesForProfessionals.pdf', 'PDF - 2.8 MB', 'GoalKicker', 'See source licence', 2936013, true, array[]::text[], null, now()),
('res-pdf-7cbe515351d7', 'computer-science-fundamentals', null, 'https://www.jjj.de/fxt/fxtbook.pdf', null, 'PDF - 3.3 MB', 'Free Programming Books', 'See official source', 3460301, false, array[]::text[], null, now()),
('res-pdf-a1a026dd13bf', 'computer-science-fundamentals', null, 'https://raw.githubusercontent.com/dotnet-architecture/eBooks/main/current/devops-aspnet-core/DevOps-for-ASP.NET-Core-Developers.pdf', null, 'PDF - 2.7 MB', 'Free Programming Books', 'See official source', 2831155, false, array[]::text[], null, now()),
('res-pdf-46b1c25662df', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/MicrosoftSQLServerBook/MicrosoftSQLServerNotesForProfessionals.pdf', 'https://downloads.goalkicker.com/MicrosoftSQLServerBook/MicrosoftSQLServerNotesForProfessionals.pdf', 'PDF - 2.6 MB', 'GoalKicker', 'See source licence', 2726298, true, array[]::text[], null, now()),
('res-pdf-dd4bae97a59e', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/MongoDBBook/MongoDBNotesForProfessionals.pdf', 'https://downloads.goalkicker.com/MongoDBBook/MongoDBNotesForProfessionals.pdf', 'PDF - 0.9 MB', 'GoalKicker', 'See source licence', 943718, true, array[]::text[], null, now()),
('res-pdf-3caa6ca737d7', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/MySQLBook/MySQLNotesForProfessionals.pdf', 'https://downloads.goalkicker.com/MySQLBook/MySQLNotesForProfessionals.pdf', 'PDF - 1.9 MB', 'GoalKicker', 'See source licence', 1992294, true, array[]::text[], null, now()),
('res-pdf-80046320bbfc', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/NodeJSBook/NodeJSNotesForProfessionals.pdf', 'https://downloads.goalkicker.com/NodeJSBook/NodeJSNotesForProfessionals.pdf', 'PDF - 2.8 MB', 'GoalKicker', 'See source licence', 2936013, true, array[]::text[], null, now()),
('res-pdf-36f0a394ba3f', 'computer-science-fundamentals', null, 'https://www.oscar.nierstrasz.org/files/oorp/OORP-2013-11-27.pdf', 'https://www.oscar.nierstrasz.org/files/oorp/OORP-2013-11-27.pdf', 'PDF - 2.7 MB', 'Open Textbook Library', 'See source licence', 2831155, true, array[]::text[], null, now()),
('res-pdf-c52c78589e0a', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/ObjectiveCBook/ObjectiveCNotesForProfessionals.pdf', 'https://downloads.goalkicker.com/ObjectiveCBook/ObjectiveCNotesForProfessionals.pdf', 'PDF - 1.3 MB', 'GoalKicker', 'See source licence', 1363149, true, array[]::text[], null, now()),
('res-pdf-2957d5ece561', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/OracleDatabaseBook/OracleDatabaseNotesForProfessionals.pdf', 'https://downloads.goalkicker.com/OracleDatabaseBook/OracleDatabaseNotesForProfessionals.pdf', 'PDF - 1.2 MB', 'GoalKicker', 'See source licence', 1258291, true, array[]::text[], null, now()),
('res-pdf-14b74d85e424', 'computer-science-fundamentals', null, 'https://www.microsoft.com/en-us/research/wp-content/uploads/2006/01/Bishop-Pattern-Recognition-and-Machine-Learning-2006.pdf', null, 'PDF - 17.3 MB', 'Free Programming Books', 'See official source', 18140365, false, array[]::text[], null, now()),
('res-pdf-425f647486d9', 'computer-science-fundamentals', null, 'https://mlstory.org/pdf/patterns.pdf', null, 'PDF - 1.9 MB', 'Free Programming Books', 'See official source', 1992294, false, array[]::text[], null, now()),
('res-pdf-f25e40e4bc16', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/PerlBook/PerlNotesForProfessionals.pdf', 'https://downloads.goalkicker.com/PerlBook/PerlNotesForProfessionals.pdf', 'PDF - 1.2 MB', 'GoalKicker', 'See source licence', 1258291, true, array[]::text[], null, now()),
('res-pdf-77fcda91ffd1', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/PHPBook/PHPNotesForProfessionals.pdf', 'https://downloads.goalkicker.com/PHPBook/PHPNotesForProfessionals.pdf', 'PDF - 3.5 MB', 'GoalKicker', 'See source licence', 3670016, true, array[]::text[], null, now()),
('res-pdf-4b78d4f88a13', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/PostgreSQLBook/PostgreSQLNotesForProfessionals.pdf', 'https://downloads.goalkicker.com/PostgreSQLBook/PostgreSQLNotesForProfessionals.pdf', 'PDF - 0.9 MB', 'GoalKicker', 'See source licence', 943718, true, array[]::text[], null, now()),
('res-pdf-ebe28626ef3c', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/PowerShellBook/PowerShellNotesForProfessionals.pdf', 'https://downloads.goalkicker.com/PowerShellBook/PowerShellNotesForProfessionals.pdf', 'PDF - 1.7 MB', 'GoalKicker', 'See source licence', 1782579, true, array[]::text[], null, now()),
('res-pdf-49ba71fbe090', 'computer-science-fundamentals', null, 'https://jsannemo.se/latest.pdf', null, 'PDF - 2.7 MB', 'Free Programming Books', 'See official source', 2831155, false, array[]::text[], null, now()),
('res-pdf-9272f140facf', 'computer-science-fundamentals', null, 'https://producingoss.com/en/producingoss-letter.pdf', 'https://producingoss.com/en/producingoss-letter.pdf', 'PDF - 1.1 MB', 'Open Textbook Library', 'See source licence', 1153434, true, array[]::text[], null, now()),
('res-pdf-0a8f9a7dd8b6', 'computer-science-fundamentals', null, 'https://link.springer.com/content/pdf/10.1007/978-1-4842-4932-1.pdf?pdf=button+sticky&error=cookies_not_supported&code=2bdb9d5c-8583-4fa1-b7ad-c769851d1a04', 'https://link.springer.com/content/pdf/10.1007/978-1-4842-4932-1.pdf?pdf=button+sticky&error=cookies_not_supported&code=2bdb9d5c-8583-4fa1-b7ad-c769851d1a04', 'PDF - 8.9 MB', 'Open Textbook Library', 'See source licence', 9332326, true, array[]::text[], null, now()),
('res-pdf-8a5c97950fbe', 'computer-science-fundamentals', null, 'https://www.cs.cmu.edu/~rwh/students/okasaki.pdf', null, 'PDF - 0.6 MB', 'Free Programming Books', 'See official source', 629146, false, array[]::text[], null, now()),
('res-pdf-159d6c7de708', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/PythonBook/PythonNotesForProfessionals.pdf', 'https://downloads.goalkicker.com/PythonBook/PythonNotesForProfessionals.pdf', 'PDF - 6.1 MB', 'GoalKicker', 'See source licence', 6396314, true, array[]::text[], null, now()),
('res-pdf-b64c4bd5173d', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/RBook/RNotesForProfessionals.pdf', 'https://downloads.goalkicker.com/RBook/RNotesForProfessionals.pdf', 'PDF - 6.5 MB', 'GoalKicker', 'See source licence', 6815744, true, array[]::text[], null, now()),
('res-pdf-7d6d9770279d', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/ReactJSBook/ReactJSNotesForProfessionals.pdf', 'https://downloads.goalkicker.com/ReactJSBook/ReactJSNotesForProfessionals.pdf', 'PDF - 1.0 MB', 'GoalKicker', 'See source licence', 1048576, true, array[]::text[], null, now()),
('res-pdf-dc7aaeb9673d', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/ReactNativeBook/ReactNativeNotesForProfessionals.pdf', 'https://downloads.goalkicker.com/ReactNativeBook/ReactNativeNotesForProfessionals.pdf', 'PDF - 1.3 MB', 'GoalKicker', 'See source licence', 1363149, true, array[]::text[], null, now()),
('res-pdf-fd73b7dbbd2c', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/RubyOnRailsBook/RubyOnRailsNotesForProfessionals.pdf', 'https://downloads.goalkicker.com/RubyOnRailsBook/RubyOnRailsNotesForProfessionals.pdf', 'PDF - 2.1 MB', 'GoalKicker', 'See source licence', 2202010, true, array[]::text[], null, now()),
('res-pdf-3d6f70d5efc4', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/RubyBook/RubyNotesForProfessionals.pdf', 'https://downloads.goalkicker.com/RubyBook/RubyNotesForProfessionals.pdf', 'PDF - 1.9 MB', 'GoalKicker', 'See source licence', 1992294, true, array[]::text[], null, now()),
('res-pdf-6ee37b464764', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/SpringFrameworkBook/SpringFrameworkNotesForProfessionals.pdf', 'https://downloads.goalkicker.com/SpringFrameworkBook/SpringFrameworkNotesForProfessionals.pdf', 'PDF - 0.8 MB', 'GoalKicker', 'See source licence', 838861, true, array[]::text[], null, now()),
('res-pdf-ffd231cc8f1b', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/SQLBook/SQLNotesForProfessionals.pdf', 'https://downloads.goalkicker.com/SQLBook/SQLNotesForProfessionals.pdf', 'PDF - 1.5 MB', 'GoalKicker', 'See source licence', 1572864, true, array[]::text[], null, now()),
('res-pdf-0f852c4ecfe7', 'computer-science-fundamentals', null, 'https://raw.githubusercontent.com/bblais/Statistical-Inference-for-Everyone/master/Statistical%20Inference%20For%20Everyone.pdf', 'https://raw.githubusercontent.com/bblais/Statistical-Inference-for-Everyone/master/Statistical%20Inference%20For%20Everyone.pdf', 'PDF - 6.2 MB', 'Open Textbook Library', 'See source licence', 6501171, true, array[]::text[], null, now()),
('res-pdf-3a9a5df1da5d', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/SwiftBook/SwiftNotesForProfessionals.pdf', 'https://downloads.goalkicker.com/SwiftBook/SwiftNotesForProfessionals.pdf', 'PDF - 2.7 MB', 'GoalKicker', 'See source licence', 2831155, true, array[]::text[], null, now()),
('res-pdf-fc4b7fbb847d', 'computer-science-fundamentals', null, 'https://raw.githubusercontent.com/lqbrin/tea-time-linear/main/TeaTimeLinearAlgebra-edition02.pdf', 'https://raw.githubusercontent.com/lqbrin/tea-time-linear/main/TeaTimeLinearAlgebra-edition02.pdf', 'PDF - 9.5 MB', 'Open Textbook Library', 'See source licence', 9961472, true, array[]::text[], null, now()),
('res-pdf-9cf863b32985', 'computer-science-fundamentals', null, 'https://fleuret.org/public/lbdl.pdf', null, 'PDF - 4.5 MB', 'Free Programming Books', 'See official source', 4718592, false, array[]::text[], null, now()),
('res-pdf-a6ce6a87f56c', 'computer-science-fundamentals', null, 'https://ai.stanford.edu/~nilsson/QAI/qai.pdf', null, 'PDF - 15.3 MB', 'Free Programming Books', 'See official source', 16043213, false, array[]::text[], null, now()),
('res-pdf-977ffa5b01df', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/VBABook/VBANotesForProfessionals.pdf', 'https://downloads.goalkicker.com/VBABook/VBANotesForProfessionals.pdf', 'PDF - 2.2 MB', 'GoalKicker', 'See source licence', 2306867, true, array[]::text[], null, now()),
('res-pdf-557eb1892cc7', 'computer-science-fundamentals', null, 'https://www.truth.sk/vim/vimbook-OPL.pdf', null, 'PDF - 3.7 MB', 'Free Programming Books', 'See official source', 3879731, false, array[]::text[], null, now()),
('res-pdf-9e9d5a03b7a9', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/VisualBasic_NETBook/VisualBasic_NETNotesForProfessionals.pdf', 'https://downloads.goalkicker.com/VisualBasic_NETBook/VisualBasic_NETNotesForProfessionals.pdf', 'PDF - 2.2 MB', 'GoalKicker', 'See source licence', 2306867, true, array[]::text[], null, now()),
('res-pdf-5837aa64a887', 'computer-science-fundamentals', null, 'https://downloads.goalkicker.com/XamarinFormsBook/XamarinFormsNotesForProfessionals.pdf', 'https://downloads.goalkicker.com/XamarinFormsBook/XamarinFormsNotesForProfessionals.pdf', 'PDF - 2.6 MB', 'GoalKicker', 'See source licence', 2726298, true, array[]::text[], null, now()),
('res-pdf-2a96cb21e94a', 'computer-science-fundamentals', null, 'https://www.poritz.net/jonathan/share/yaintt.pdf', 'https://www.poritz.net/jonathan/share/yaintt.pdf', 'PDF - 0.8 MB', 'Open Textbook Library', 'See source licence', 838861, true, array[]::text[], null, now())
on conflict (id) do nothing;

-- Roadmap seed
-- Generated from src/data/roadmaps.ts. Re-run with: node scripts/generate-roadmap-seed.mjs
-- 8 roadmaps, 33 stages, 65 recommended links (36 matched to catalog).
insert into public.roadmaps (
  id, name, tagline, level_range, total_hours, total_hours_label,
  badge_color, gradient_class, sort_order
)
values
('ts-react', 'TypeScript & React', 'Modern type-safe frontend & full-stack web architecture', 'Beginner → Production', 48, '~48 hours', 'bg-blue-600', 'pastel-panel-blue', 1),
('python-ai', 'Python & AI Engineering', 'From clean Python backends to PyTorch & production LLM apps', 'Beginner → Applied AI', 56, '~56 hours', 'bg-emerald-600', 'pastel-panel-mint', 2),
('rust-systems', 'Rust Systems', 'Safe, fearless concurrency, CLI tools, and high-throughput backends', 'Intermediate → Systems', 50, '~50 hours', 'bg-orange-600', 'pastel-panel-amber', 3),
('go-backend', 'Go Cloud & APIs', 'Simple, fast, reliable backend services built the idiomatic Go way', 'Beginner → Cloud Scale', 38, '~38 hours', 'bg-cyan-600', 'pastel-panel-lavender', 4),
('devops-cloud', 'DevOps & Cloud', 'Containers, CI/CD automation, Terraform IaC & observability', 'Beginner → SRE', 44, '~44 hours', 'bg-indigo-600', 'pastel-panel-blue', 5),
('java', 'Java', 'From core language skills to modern JVM application development', 'Beginner → Production', 48, '~48 hours', 'bg-orange-600', 'pastel-panel-amber', 6),
('cpp', 'C++', 'Modern C++, resource safety, the standard library, and systems projects', 'Beginner → Systems', 52, '~52 hours', 'bg-indigo-600', 'pastel-panel-blue', 7),
('dsa', 'Data Structures & Algorithms', 'Build algorithmic thinking from complexity basics to advanced problem solving', 'Beginner → Advanced', 100, '~100+ hours', 'bg-violet-600', 'pastel-panel-blue', 8)
on conflict (id) do nothing;

insert into public.roadmap_stages (
  id, roadmap_id, step_number, title, summary,
  estimated_hours, estimated_hours_label, topics
)
values
('ts-1', 'ts-react', 1, 'Modern JavaScript & DOM Foundations', 'ES2023+ syntax, closures, async/await, Fetch API, and semantic HTML/CSS Grid.', 10, '10h', array['Closures, scope & event loop', 'Promises, async/await & error handling', 'Array methods, destructuring & ES modules', 'CSS Flexbox, Grid & responsive breakpoints']::text[]),
('ts-2', 'ts-react', 2, 'TypeScript Type System Mastery', 'Structural typing, union narrowing, generics, and strict tsconfig discipline.', 12, '12h', array['Interfaces vs type aliases & literal types', 'Discriminated unions & exhaustive checks', 'Generic constraints & utility types', 'Runtime schema validation with Zod']::text[]),
('ts-3', 'ts-react', 3, 'React Architecture & State Management', 'Component composition, custom hooks, TanStack Query, and accessible UI systems.', 14, '14h', array['State vs derived state & immutable updates', 'Custom hooks & Context boundaries', 'Server state caching with TanStack Query', 'Accessible UI primitives & Tailwind CSS']::text[]),
('ts-4', 'ts-react', 4, 'Performance, Testing & Deployment', 'Vite bundling, code-splitting, Playwright E2E tests, and Web Vitals optimization.', 12, '12h', array['Bundle analysis & lazy route splitting', 'Unit tests (Vitest) & E2E (Playwright)', 'Core Web Vitals (LCP, INP, CLS)', 'CI/CD previews & edge deployment']::text[]),
('py-1', 'python-ai', 1, 'Pythonic Core & Tooling', 'Data structures, comprehensions, type hints, pytest, and modern uv packaging.', 12, '12h', array['Lists, dicts, sets, generators & decorators', 'Type hints with mypy / pyright', 'Virtual environments with uv & Ruff linting', 'Unit testing & fixtures with pytest']::text[]),
('py-2', 'python-ai', 2, 'APIs, Async & Databases', 'FastAPI services, Pydantic v2 validation, async SQLAlchemy, and Postgres.', 14, '14h', array['FastAPI dependency injection & OpenAPI', 'Pydantic v2 models & settings management', 'Asyncio concurrency & connection pooling', 'Migrations with Alembic & SQL']::text[]),
('py-3', 'python-ai', 3, 'Machine Learning & PyTorch Foundations', 'NumPy vectorization, tensors, autograd, and fine-tuning neural architectures.', 16, '16h', array['NumPy broadcasting & pandas pipelines', 'PyTorch tensors, training loops & loss curves', 'Embeddings & semantic similarity search', 'Hugging Face transformers ecosystem']::text[]),
('py-4', 'python-ai', 4, 'LLM Applications, RAG & Evaluation', 'Structured outputs, pgvector hybrid search, tool calling, and automated evals.', 14, '14h', array['Chunking, reranking & hybrid retrieval', 'JSON schema constrained decoding', 'Automated eval suites & latency budgets', 'Containerized inference deployment']::text[]),
('rs-1', 'rust-systems', 1, 'Ownership, Borrowing & Lifetimes', 'Understand stack vs heap, move semantics, slices, and the borrow checker.', 14, '14h', array['Ownership rules & zero-copy borrowing', 'Structs, enums & exhaustive pattern matching', 'Option<T> & Result<T, E> error ergonomics', 'Cargo workspaces, clippy & rustfmt']::text[]),
('rs-2', 'rust-systems', 2, 'Traits, Generics & Smart Pointers', 'Zero-cost polymorphism, iterators, closures, Box, Rc, Arc, and Mutex.', 12, '12h', array['Trait bounds, impl Trait & dyn Trait', 'Iterator combinators & custom traits', 'Interior mutability (RefCell, Mutex, RwLock)', 'Ergonomic errors with anyhow & thiserror']::text[]),
('rs-3', 'rust-systems', 3, 'Async Rust with Tokio & Axum', 'Futures, async runtimes, concurrent tasks, and blazing-fast HTTP services.', 14, '14h', array['Futures, Pin & Tokio work-stealing runtime', 'Channels (mpsc, broadcast, watch)', 'Building JSON APIs with Axum & Serde', 'Database access with SQLx compile-time checks']::text[]),
('rs-4', 'rust-systems', 4, 'Profiling, Unsafe Boundaries & Wasm', 'Benchmarking with Criterion, FFI interop, and compiling Rust to WebAssembly.', 10, '10h', array['Benchmarking & flamegraphs', 'Structured tracing with tracing crate', 'WebAssembly modules via wasm-bindgen', 'Release profile optimization & LTO']::text[]),
('go-1', 'go-backend', 1, 'Go Language Essentials', 'Packages, slices, maps, structs, interfaces, and explicit error handling.', 8, '8h', array['Value semantics, pointers & slices internals', 'Implicit interfaces & small interface design', 'Errors as values, %w wrapping & errors.Is', 'Go modules & standard project layout']::text[]),
('go-2', 'go-backend', 2, 'Concurrency & Context Propagation', 'Goroutines, channels, select statements, sync primitives, and cancellation.', 10, '10h', array['Goroutine lifecycle & preventing leaks', 'Buffered vs unbuffered channels & select', 'sync.WaitGroup, errgroup & atomic ops', 'Request timeouts with context.Context']::text[]),
('go-3', 'go-backend', 3, 'Production HTTP, gRPC & Postgres', 'net/http routing, middleware chains, sqlc type-safe SQL, and graceful shutdown.', 12, '12h', array['Go 1.22+ enhanced net/http ServeMux', 'Structured logging with log/slog', 'Type-safe SQL with sqlc or pgx', 'Graceful shutdown on SIGTERM']::text[]),
('go-4', 'go-backend', 4, 'Testing, Profiling & Distroless Deploys', 'Table-driven tests, pprof CPU/memory profiles, and 15MB scratch containers.', 8, '8h', array['Table-driven tests & fuzz testing', 'Race detector (-race) in CI', 'pprof heap & goroutine diagnostics', 'Multi-stage Dockerfile to distroless']::text[]),
('ops-1', 'devops-cloud', 1, 'Linux, Networking & Shell Scripting', 'Processes, permissions, DNS, TLS, reverse proxies, and bash/POSIX basics.', 10, '10h', array['File permissions, systemd & journalctl', 'TCP/IP, DNS, HTTP/2 & TLS certificates', 'SSH hardening & firewall rules (ufw)', 'Nginx / Caddy reverse proxy configs']::text[]),
('ops-2', 'devops-cloud', 2, 'Containers & CI/CD Pipelines', 'Multi-stage Dockerfiles, Compose stacks, and automated GitHub Actions.', 12, '12h', array['Image layers, caching & non-root users', 'Docker Compose networks & healthchecks', 'GitHub Actions matrix builds & caching', 'Container vulnerability scanning (Trivy)']::text[]),
('ops-3', 'devops-cloud', 3, 'Kubernetes & Infrastructure as Code', 'Pods, Deployments, Ingress, Helm charts, and declarative Terraform modules.', 12, '12h', array['Control plane, Pods, Services & Ingress', 'ConfigMaps, Secrets & resource quotas', 'Terraform state, providers & modules', 'GitOps with ArgoCD']::text[]),
('ops-4', 'devops-cloud', 4, 'Monitoring, Logs & Incident Response', 'Prometheus metrics, Grafana dashboards, OpenTelemetry & SLOs.', 10, '10h', array['Four Golden Signals & SLO error budgets', 'Prometheus PromQL & Grafana alerting', 'Distributed tracing with OpenTelemetry', 'Blameless postmortems & runbooks']::text[]),
('java-1', 'java', 1, 'Java Basics & Object-Oriented Programming', 'Build a strong foundation in syntax, types, control flow, classes, and interfaces.', 12, '12h', array['Variables, types & control flow', 'Methods, classes & objects', 'Inheritance, interfaces & records', 'Exceptions and basic debugging']::text[]),
('java-2', 'java', 2, 'Collections, Generics & Testing', 'Use Java collections and generics to build reusable, testable programs.', 12, '12h', array['Collections Framework & Streams', 'Generics and type bounds', 'JUnit tests and assertions', 'Build tools with Maven or Gradle']::text[]),
('java-3', 'java', 3, 'JVM, Concurrency & Data', 'Understand the JVM and build reliable applications that work with databases and concurrent tasks.', 12, '12h', array['JVM memory and garbage collection', 'Threads, executors & virtual threads', 'SQL and JDBC fundamentals', 'HTTP clients and JSON APIs']::text[]),
('java-4', 'java', 4, 'Spring, APIs & Production Projects', 'Apply Java skills to a tested backend service and prepare it for deployment.', 12, '12h', array['Spring Boot REST APIs', 'Persistence and validation', 'Integration testing & observability', 'Container builds and deployment']::text[]),
('cpp-1', 'cpp', 1, 'Modern C++ Foundations', 'Learn the core syntax and build programs with functions, types, and control flow.', 12, '12h', array['Compilation, source files & build basics', 'Types, variables & control flow', 'Functions, references & namespaces', 'Strings, arrays & debugging']::text[]),
('cpp-2', 'cpp', 2, 'Classes & Resource Safety', 'Model programs with classes and use modern C++ ownership patterns safely.', 14, '14h', array['Classes, constructors & encapsulation', 'RAII and smart pointers', 'Move semantics and value categories', 'Errors, exceptions & assertions']::text[]),
('cpp-3', 'cpp', 3, 'STL, Templates & Concurrency', 'Use standard containers and algorithms, then learn reusable templates and concurrency.', 14, '14h', array['Containers, iterators & algorithms', 'Templates, concepts & ranges', 'Lambdas and callable objects', 'Threads, futures & synchronization']::text[]),
('cpp-4', 'cpp', 4, 'Build Systems & Portfolio Projects', 'Create a complete C++ project with a reproducible build, tests, and clear documentation.', 12, '12h', array['CMake and dependency management', 'Unit tests and sanitizers', 'Profiling and performance basics', 'CLI, game, or systems capstone']::text[]),
('dsa-1', 'dsa', 1, 'Foundations & Complexity', 'Build problem-solving habits and understand how to measure time and space costs.', 12, '12h', array['Big O, Big Theta & Big Omega', 'Recursion and iteration', 'Arrays, strings and hashing', 'Two pointers, sliding window & prefix sums']::text[]),
('dsa-2', 'dsa', 2, 'Core Data Structures', 'Choose and implement structures that organize data for efficient operations.', 22, '22h', array['Linked lists, stacks & queues', 'Trees, BSTs, heaps & tries', 'Hash maps and sets', 'Union-find and range query structures']::text[]),
('dsa-3', 'dsa', 3, 'Sorting, Searching & Graphs', 'Learn reusable techniques for ordering data, searching spaces, and modeling relationships.', 24, '24h', array['Binary search and sorting', 'BFS, DFS and topological ordering', 'Shortest paths and minimum spanning trees', 'Graph representations and traversal']::text[]),
('dsa-4', 'dsa', 4, 'Algorithmic Patterns', 'Recognize common problem structures and select an approach with clear correctness reasoning.', 24, '24h', array['Greedy algorithms and invariants', 'Backtracking and pruning', 'Dynamic programming and state design', 'Intervals, bit manipulation and string algorithms']::text[]),
('dsa-5', 'dsa', 5, 'Practice, Review & Implement', 'Solve progressively harder problems in your chosen language and explain trade-offs clearly.', 30, '30h+', array['Topic-based practice and spaced review', 'Complexity and edge-case analysis', 'Implement structures in Java, C++, Python or another language', 'Timed mock interviews and contest practice']::text[])
on conflict (id) do nothing;

insert into public.roadmap_stage_resources (
  stage_id, resource_id, title, type, url, sort_order
)
values
('ts-1', null, 'MDN JavaScript Guide', 'Docs', 'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide', 1),
('ts-1', 'res-js-info', 'JavaScript.info', 'Free Book', 'https://javascript.info', 2),
('ts-2', 'res-ts-roadmap', 'TypeScript Official Handbook', 'Docs', 'https://www.typescriptlang.org/docs/handbook/intro.html', 1),
('ts-2', null, 'Total TypeScript Beginners', 'Free Course', 'https://www.totaltypescript.com/tutorials/beginners-typescript', 2),
('ts-3', null, 'React.dev Learn', 'Interactive', 'https://react.dev/learn', 1),
('ts-3', 'res-shadcn-ui', 'shadcn/ui Component Patterns', 'GitHub', 'https://github.com/shadcn-ui/ui', 2),
('ts-4', 'res-playwright', 'Playwright Documentation', 'Docs', 'https://playwright.dev', 1),
('ts-4', null, 'web.dev Performance', 'Guide', 'https://web.dev/learn/performance', 2),
('py-1', null, 'Official Python Tutorial', 'Docs', 'https://docs.python.org/3/tutorial/', 1),
('py-1', 'res-extra-harvard-cs50-python', 'CS50P — Intro to Python', 'Free Course', 'https://cs50.harvard.edu/python/', 2),
('py-2', null, 'FastAPI Official Docs', 'Docs', 'https://fastapi.tiangolo.com', 1),
('py-2', null, 'SQLAlchemy 2.0 Tutorial', 'Docs', 'https://docs.sqlalchemy.org', 2),
('py-3', 'res-fastai', 'fast.ai Deep Learning', 'Free Course', 'https://course.fast.ai', 1),
('py-3', 'res-extra-pytorch-learning', 'PyTorch Tutorials', 'Docs', 'https://pytorch.org/tutorials/', 2),
('py-4', 'res-hf-llm', 'Hugging Face LLM Course', 'Free Course', 'https://huggingface.co/learn/llm-course', 1),
('py-4', null, 'pgvector on GitHub', 'GitHub', 'https://github.com/pgvector/pgvector', 2),
('rs-1', 'res-rust-book', 'The Rust Programming Language', 'Book', 'https://doc.rust-lang.org/book/', 1),
('rs-1', null, 'Rustlings Interactive Exercises', 'GitHub', 'https://github.com/rust-lang/rustlings', 2),
('rs-2', null, 'Rust by Example', 'Reference', 'https://doc.rust-lang.org/rust-by-example/', 1),
('rs-2', 'res-comprehensive-rust', 'Comprehensive Rust (Google)', 'Course', 'https://google.github.io/comprehensive-rust/', 2),
('rs-3', null, 'Tokio Official Tutorial', 'Docs', 'https://tokio.rs/tokio/tutorial', 1),
('rs-3', null, 'Axum Web Framework', 'GitHub', 'https://github.com/tokio-rs/axum', 2),
('rs-4', 'res-rust-perf-book', 'Rust Performance Book', 'Free Book', 'https://nnethercote.github.io/perf-book/', 1),
('rs-4', null, 'Rust and WebAssembly', 'Book', 'https://rustwasm.github.io/docs/book/', 2),
('go-1', 'res-extra-go-tour', 'A Tour of Go', 'Interactive', 'https://go.dev/tour/', 1),
('go-1', 'res-go-by-example', 'Go by Example', 'Reference', 'https://gobyexample.com', 2),
('go-2', null, 'Effective Go', 'Docs', 'https://go.dev/doc/effective_go', 1),
('go-2', null, 'Learn Go with Tests', 'Free Book', 'https://quii.gitbook.io/learn-go-with-tests', 2),
('go-3', null, 'Go Standard Library net/http', 'Docs', 'https://pkg.go.dev/net/http', 1),
('go-3', null, 'sqlc Documentation', 'Tool', 'https://docs.sqlc.dev', 2),
('go-4', null, 'Go Diagnostics Guide', 'Docs', 'https://go.dev/doc/diagnostics', 1),
('ops-1', null, 'Linux Journey', 'Interactive', 'https://linuxjourney.com', 1),
('ops-1', 'res-missing-semester', 'Missing Semester (MIT)', 'Free Course', 'https://missing.csail.mit.edu', 2),
('ops-2', null, 'Docker Curriculum', 'Guide', 'https://docker-curriculum.com', 1),
('ops-2', null, 'GitHub Actions Docs', 'Docs', 'https://docs.github.com/actions', 2),
('ops-3', 'res-devops-roadmap', 'Kubernetes Official Tutorials', 'Docs', 'https://kubernetes.io/docs/tutorials/', 1),
('ops-3', null, 'Terraform Tutorials', 'Docs', 'https://developer.hashicorp.com/terraform/tutorials', 2),
('ops-4', null, 'Google SRE Book (Free)', 'Free Book', 'https://sre.google/sre-book/table-of-contents/', 1),
('java-1', null, 'Dev.java: Getting Started', 'Official Docs', 'https://dev.java/learn/getting-started/', 1),
('java-1', 'res-learn-java-giraffe-playlist', 'Java Beginner Playlist', 'YouTube Playlist', 'https://www.youtube.com/playlist?list=PLLAZ4kZ9dFpPpdR_9IQBUDLjYalvdrGGb', 2),
('java-2', 'res-learn-java', 'Dev.java Tutorials', 'Official Tutorials', 'https://dev.java/learn/', 1),
('java-2', 'res-learn-java-algorithms', 'TheAlgorithms Java', 'GitHub Repo', 'https://github.com/TheAlgorithms/Java', 2),
('java-3', null, 'Java Language Basics', 'Official Docs', 'https://dev.java/learn/language-basics/', 1),
('java-3', 'res-learn-java-roadmap', 'Java Roadmap', 'Interactive Roadmap', 'https://roadmap.sh/java', 2),
('java-4', null, 'Spring Guides', 'Official Guides', 'https://spring.io/guides', 1),
('java-4', 'res-learn-java-roadmap', 'Java Developer Roadmap', 'Roadmap', 'https://roadmap.sh/java', 2),
('cpp-1', 'res-learn-cpp', 'LearnCpp.com', 'Free Course', 'https://www.learncpp.com/', 1),
('cpp-1', 'res-learn-cpp-cherno-playlist', 'C++ Beginner Playlist', 'YouTube Playlist', 'https://www.youtube.com/playlist?list=PLlrATfBNZ98dudnM48yfGUldqGD0S4FFb', 2),
('cpp-2', null, 'C++ Core Guidelines', 'Guidelines', 'https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines', 1),
('cpp-2', 'res-learn-cpp-roadmap', 'C++ Roadmap', 'Interactive Roadmap', 'https://roadmap.sh/cpp', 2),
('cpp-3', null, 'C++ Reference', 'Language Reference', 'https://en.cppreference.com/w/', 1),
('cpp-3', 'res-learn-cpp-algorithms', 'TheAlgorithms C++', 'GitHub Repo', 'https://github.com/TheAlgorithms/C-Plus-Plus', 2),
('cpp-4', null, 'CMake Tutorial', 'Official Docs', 'https://cmake.org/cmake/help/latest/guide/tutorial/', 1),
('cpp-4', 'res-learn-cpp-roadmap', 'C++ Developer Roadmap', 'Roadmap', 'https://roadmap.sh/cpp', 2),
('dsa-1', 'res-dsa-mit-6006', 'MIT 6.006: Algorithms', 'University Course', 'https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/lecture-videos/', 1),
('dsa-1', 'res-dsa-opendsa', 'OpenDSA', 'Interactive Textbook', 'https://opendsa.org/home/books', 2),
('dsa-2', 'res-dsa-williampfiset', 'William Fiset Data Structures Playlist', 'YouTube Playlist', 'https://www.youtube.com/playlist?list=PLDV1Zeh2NRsB6SWUrDFW2RmDotAfPbeHu', 1),
('dsa-2', 'res-dsa-visualgo', 'VisuAlgo', 'Interactive Visualizer', 'https://visualgo.net/en', 2),
('dsa-3', 'res-dsa-cp-algorithms', 'CP-Algorithms', 'Reference', 'https://cp-algorithms.com/', 1),
('dsa-3', 'res-dsa-mit-6006', 'MIT Algorithms Lectures', 'Video Lectures', 'https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/resources/lecture-videos/', 2),
('dsa-4', 'res-dsa-neetcode-roadmap', 'NeetCode Roadmap', 'Practice Roadmap', 'https://neetcode.io/roadmap', 1),
('dsa-4', 'res-tech-interview', 'Tech Interview Handbook', 'Patterns & Notes', 'https://github.com/yangshun/tech-interview-handbook', 2),
('dsa-5', 'res-dsa-leetcode', 'LeetCode Problem Set', 'Practice Platform', 'https://leetcode.com/problemset/', 1),
('dsa-5', 'res-dsa-cses', 'CSES Problem Set', 'Practice Platform', 'https://cses.fi/problemset/', 2),
('dsa-5', 'res-dsa-the-algorithms', 'TheAlgorithms', 'Multi-Language Repository', 'https://github.com/TheAlgorithms', 3)
on conflict (stage_id, url) do nothing;

-- Project catalog seed
-- Phase 2 curated project catalog seed.
-- Additive only: uses ON CONFLICT DO NOTHING and never modifies existing rows.
-- GitHub links are intentionally NULL unless a verified repository exists.

insert into public.project_categories (slug, name, description, sort_order) values
  ('web-development', 'Web Development', 'Responsive sites, APIs, and full-stack web applications.', 1),
  ('app-development', 'App Development', 'Cross-platform and mobile-first applications.', 2),
  ('artificial-intelligence', 'Artificial Intelligence', 'LLM applications, agents, and retrieval systems.', 3),
  ('machine-learning', 'Machine Learning', 'Predictive modeling, evaluation, and recommender systems.', 4),
  ('data-science', 'Data Science', 'Exploratory analysis, visualization, and data storytelling.', 5),
  ('cybersecurity', 'Cybersecurity', 'Defensive tooling, auditing, and secure engineering.', 6),
  ('software-development', 'Software Development', 'Architecture, testing, tooling, and maintainable code.', 7),
  ('cloud-computing', 'Cloud Computing', 'Containers, CI/CD, infrastructure, and reliability.', 8),
  ('game-development', 'Game Development', 'Interactive games, physics, and real-time graphics.', 9),
  ('open-source', 'Open Source', 'Community tooling and contribution workflows.', 10),
  ('computer-vision', 'Computer Vision', 'Image and video understanding pipelines.', 11),
  ('automation', 'Automation', 'Scripts and workflows that remove repetitive work.', 12)
on conflict (slug) do nothing;

insert into public.project_technologies (slug, name, sort_order) values
  ('typescript', 'TypeScript', 1),
  ('react', 'React', 2),
  ('nextjs', 'Next.js', 3),
  ('nodejs', 'Node.js', 4),
  ('postgresql', 'PostgreSQL', 5),
  ('supabase', 'Supabase', 6),
  ('tailwindcss', 'Tailwind CSS', 7),
  ('python', 'Python', 8),
  ('fastapi', 'FastAPI', 9),
  ('pandas', 'pandas', 10),
  ('scikit-learn', 'scikit-learn', 11),
  ('pytorch', 'PyTorch', 12),
  ('opencv', 'OpenCV', 13),
  ('docker', 'Docker', 14),
  ('kubernetes', 'Kubernetes', 15),
  ('terraform', 'Terraform', 16),
  ('aws', 'AWS', 17),
  ('linux', 'Linux', 18),
  ('bash', 'Bash', 19),
  ('flutter', 'Flutter', 20),
  ('react-native', 'React Native', 21),
  ('threejs', 'Three.js', 22),
  ('git', 'Git', 23),
  ('github-actions', 'GitHub Actions', 24),
  ('playwright', 'Playwright', 25),
  ('redis', 'Redis', 26),
  ('nginx', 'NGINX', 27)
on conflict (slug) do nothing;

insert into public.projects (
  id, slug, title, short_description, problem_statement, objectives, difficulty,
  category_slug, required_skills, technology_slugs, prerequisites, core_features,
  advanced_features, implementation_steps, milestones, learning_outcomes,
  related_resource_ids, related_book_ids, github_url, is_published
) values
  ('proj-dev-resource-dashboard', 'dev-resource-dashboard', 'Personal Developer Resource Dashboard', 'Build a responsive dashboard that organizes bookmarks, reading status, and learning progress in one place.', 'Developers collect links across browser bookmarks, notes, and repositories, making it hard to see what they have saved or finished.', array['Model bookmarks and progress with clear relational tables', 'Build a responsive dashboard with real user-specific data', 'Implement accessible empty, loading, and error states']::text[], 'BEGINNER', 'web-development', array['HTML semantics', 'CSS layout', 'TypeScript basics', 'REST APIs']::text[], array['typescript', 'react', 'postgresql', 'supabase', 'tailwindcss']::text[], array['Basic JavaScript and Git', 'A local Node.js environment']::text[], array['Save and remove resource links', 'Filter by category and status', 'Show real bookmark and completion counts', 'Sign-in required for private data']::text[], array['Full-text search with ranking', 'Keyboard shortcuts and command palette', 'Export to JSON or Markdown']::text[], '[{"title":"Design the data model","description":"Define users, resources, and saved_items tables with unique constraints.","topics":["Primary keys","Foreign keys","Indexes"]},{"title":"Build the API and access rules","description":"Expose authenticated CRUD endpoints and enforce owner-only access.","topics":["Session auth","Row-level security","Input validation"]},{"title":"Create the dashboard UI","description":"Compose stat cards, saved lists, and responsive navigation.","topics":["Grid layout","Skeletons","Empty states"]},{"title":"Test and deploy","description":"Verify authorization boundaries and production build before deployment.","topics":["Build check","Auth tests","Deployment"]}]'::jsonb, '[{"title":"Schema ready","outcome":"Tables and constraints migrate cleanly."},{"title":"Private CRUD","outcome":"Signed-in users manage only their own items."},{"title":"Dashboard shipped","outcome":"Responsive UI reflects live data."}]'::jsonb, array['Relational data modeling', 'Authenticated full-stack development', 'Accessible dashboard design']::text[], array['res-mdn', 'res-react-docs', 'res-supabase']::text[], array['res-pdf-cfba270aa76e']::text[], null, true),
  ('proj-markdown-knowledge-base', 'markdown-knowledge-base', 'Searchable Markdown Knowledge Base', 'Create a personal wiki that stores Markdown notes, tags them, and supports fast full-text search.', 'Plain note folders quickly become unsearchable and lack structured tagging or clean reading views.', array['Parse and render Markdown safely', 'Index note content for full-text search', 'Support tagging, pagination, and editing history']::text[], 'INTERMEDIATE', 'web-development', array['React', 'PostgreSQL search', 'Markdown sanitization', 'API design']::text[], array['typescript', 'nextjs', 'postgresql', 'supabase', 'tailwindcss']::text[], array['Experience with a React framework', 'Comfort with SQL queries']::text[], array['Create, edit, and delete notes', 'Render Markdown with sanitized HTML', 'Search by title, body, and tags', 'Paginate results']::text[], array['Version snapshots per note', 'Backlinks between notes', 'Offline draft autosave']::text[], '[{"title":"Define note schema","description":"Store title, body, tags, and timestamps with owner keys.","topics":["Normalization","Tag arrays","GIN indexes"]},{"title":"Implement safe rendering","description":"Sanitize Markdown output and prevent script injection.","topics":["Markdown AST","Sanitizers","CSP"]},{"title":"Add search and filters","description":"Use database full-text search with tag filtering.","topics":["tsvector","Ranking","Pagination"]},{"title":"Polish the editor","description":"Add autosave, previews, and keyboard shortcuts.","topics":["Debouncing","Optimistic UI","Accessibility"]}]'::jsonb, '[{"title":"Editor works","outcome":"Notes save and render safely."},{"title":"Search works","outcome":"Results rank by relevance with filters."},{"title":"Hardened","outcome":"Owner-only access and sanitization tested."}]'::jsonb, array['Safe Markdown pipelines', 'Database search indexes', 'Editor UX patterns']::text[], array['res-fullstack-open', 'res-mdn', 'res-extra-postgres-book']::text[], array['res-pdf-2681bb570033']::text[], null, true),
  ('proj-offline-expense-tracker', 'offline-expense-tracker', 'Offline-First Expense Tracker', 'Build a mobile-friendly expense logger that works offline and syncs when connectivity returns.', 'Expense apps often fail on unreliable connections and lose entries when a network request drops.', array['Design a local-first data store', 'Implement optimistic writes and sync conflict handling', 'Provide clear monthly summaries']::text[], 'BEGINNER', 'app-development', array['Mobile UI basics', 'Local storage', 'Async state management']::text[], array['react-native', 'typescript', 'postgresql', 'supabase']::text[], array['Basic TypeScript', 'Familiarity with component state']::text[], array['Add and edit expenses with category and amount', 'View totals by month and category', 'Persist entries offline', 'Sync to a signed-in account']::text[], array['Receipt image attachments', 'Recurring expense reminders', 'CSV export']::text[], '[{"title":"Model expenses","description":"Define amount, currency, category, date, and sync status fields.","topics":["Local schema","Validation","Dates"]},{"title":"Build local-first writes","description":"Queue mutations locally and replay them on reconnect.","topics":["Optimistic UI","Retry queue","Idempotency"]},{"title":"Add summaries","description":"Aggregate by month and category with charts or bars.","topics":["Grouping","Accessible charts"]},{"title":"Verify edge cases","description":"Test airplane mode, duplicate submissions, and empty states.","topics":["Offline QA","Conflict handling"]}]'::jsonb, '[{"title":"Offline logging","outcome":"Entries survive reloads without network."},{"title":"Sync","outcome":"Queued writes reconcile after reconnect."},{"title":"Reports","outcome":"Monthly totals match stored data."}]'::jsonb, array['Offline-first architecture', 'Mobile form design', 'Sync reliability']::text[], array['res-react-docs', 'res-extra-the-odin-project']::text[], array['res-pdf-cfba270aa76e']::text[], null, true),
  ('proj-focus-habits-app', 'focus-habits-app', 'Focus & Habit Studio', 'Design a cross-platform habit tracker with focus sessions, streaks, and local notifications.', 'Habit apps can feel punishing when a day is missed and rarely connect focus sessions with long-term consistency.', array['Model flexible habit schedules', 'Implement streak recovery without fabricated data', 'Schedule accessible local notifications']::text[], 'INTERMEDIATE', 'app-development', array['React Native or Flutter', 'Date arithmetic', 'Local notifications']::text[], array['flutter', 'react-native', 'typescript', 'supabase']::text[], array['Mobile SDK setup', 'State management fundamentals']::text[], array['Create daily and weekly habits', 'Log completions with timestamps', 'Show real streaks and completion rates', 'Start a timed focus session']::text[], array['Calendar heatmap', 'Gentle streak repair rules', 'Cloud backup and sync']::text[], '[{"title":"Design the schedule model","description":"Represent weekdays, intervals, and completion logs separately.","topics":["Recurrence","Time zones","Normalization"]},{"title":"Implement tracking UI","description":"Build one-tap logging with undo and clear feedback.","topics":["Gestures","Undo","Accessibility"]},{"title":"Add notifications","description":"Schedule local reminders and handle permission states.","topics":["Permissions","Local scheduling"]},{"title":"Validate analytics","description":"Compute streaks from real completion rows only.","topics":["Aggregation","Unit tests"]}]'::jsonb, '[{"title":"Habit CRUD","outcome":"Schedules and logs persist."},{"title":"Reminders","outcome":"Notifications respect user permissions."},{"title":"Insights","outcome":"Stats derive strictly from logged completions."}]'::jsonb, array['Recurrence modeling', 'Mobile notification handling', 'Data-accurate analytics']::text[], array['res-odin-project', 'res-mdn']::text[], array['res-pdf-90419e01f3cc']::text[], null, true),
  ('proj-llm-study-assistant', 'llm-study-assistant', 'Grounded LLM Study Assistant', 'Build a question-answering assistant that cites passages from your own notes instead of inventing answers.', 'General chatbots hallucinate when asked about personal notes and cannot show where an answer came from.', array['Chunk and embed user-owned notes', 'Retrieve relevant passages before generation', 'Display citations and refuse unsupported answers']::text[], 'INTERMEDIATE', 'artificial-intelligence', array['Python', 'Embeddings', 'Prompt engineering', 'Evaluation']::text[], array['python', 'fastapi', 'postgresql', 'supabase', 'pytorch']::text[], array['Python fundamentals', 'Basic HTTP APIs']::text[], array['Upload plain-text or Markdown notes', 'Split notes into overlapping chunks', 'Retrieve top passages by similarity', 'Answer with source snippets']::text[], array['Hybrid keyword plus vector search', 'Answer faithfulness scoring', 'Streaming responses with cancellation']::text[], '[{"title":"Prepare documents","description":"Normalize text and create retrievable chunks with offsets.","topics":["Chunking","Metadata","Cleaning"]},{"title":"Build retrieval","description":"Embed chunks and rank them for each question.","topics":["Embeddings","Cosine similarity","Indexes"]},{"title":"Ground generation","description":"Constrain the prompt to retrieved passages and cite sources.","topics":["Grounding","Refusal behavior","Citations"]},{"title":"Evaluate quality","description":"Create a small test set for faithfulness and retrieval recall.","topics":["Test sets","Metrics","Regression checks"]}]'::jsonb, '[{"title":"Ingestion","outcome":"Notes become searchable chunks."},{"title":"Cited answers","outcome":"Responses include verifiable source passages."},{"title":"Evaluation","outcome":"Unsupported-answer rate is measured."}]'::jsonb, array['Retrieval-augmented generation', 'Grounding and citation discipline', 'LLM evaluation']::text[], array['res-hf-llm', 'res-fastapi-docs', 'res-awesome-llm-apps']::text[], array['res-pdf-430bc3252b7e']::text[], null, true),
  ('proj-grounded-pr-review-agent', 'grounded-pr-review-agent', 'Grounded Pull Request Review Agent', 'Create a review assistant that flags concrete code issues with file and line evidence.', 'Automated review bots often produce vague or false-positive comments that slow down engineering teams.', array['Analyze diffs and relevant repository context', 'Require file-line evidence for every finding', 'Measure precision against human review labels']::text[], 'ADVANCED', 'artificial-intelligence', array['Python', 'Git internals', 'Static analysis', 'Evaluation design']::text[], array['python', 'fastapi', 'github-actions', 'postgresql']::text[], array['LLM application experience', 'Understanding of CI pipelines']::text[], array['Inspect changed files and tests', 'Classify findings by severity', 'Attach exact diff context to each comment', 'Avoid speculative style advice']::text[], array['Repository-specific rule memory', 'Multi-file dependency analysis', 'Human feedback loop for false positives']::text[], '[{"title":"Extract diff context","description":"Parse patches and gather only relevant surrounding code.","topics":["Diff parsing","Token budgets"]},{"title":"Design structured findings","description":"Enforce file, line, severity, and evidence fields.","topics":["Schema validation","Grounding"]},{"title":"Integrate with CI","description":"Post findings on pull requests with rate limits.","topics":["Webhooks","Idempotency","Permissions"]},{"title":"Evaluate precision","description":"Compare against reviewed historical pull requests.","topics":["Labeled datasets","False-positive analysis"]}]'::jsonb, '[{"title":"Diff analyzer","outcome":"Context extraction is deterministic."},{"title":"Structured review","outcome":"Every finding includes evidence."},{"title":"CI integration","outcome":"Runs safely with least-privilege tokens."}]'::jsonb, array['Agent reliability', 'Code-review automation', 'Evaluation rigor']::text[], array['res-hf-llm', 'res-pro-git', 'res-extra-mit-software-construction']::text[], array['res-pdf-00439f9c28ad']::text[], null, true),
  ('proj-churn-prediction', 'churn-prediction', 'Explainable Customer Churn Prediction', 'Train, evaluate, and explain a tabular classification model on a public churn dataset.', 'A high accuracy score alone does not tell a business which factors drive churn or whether a model is fair and calibrated.', array['Build a leak-free preprocessing pipeline', 'Compare baseline and tree-based models', 'Explain predictions with feature attributions']::text[], 'INTERMEDIATE', 'machine-learning', array['Python', 'pandas', 'scikit-learn', 'Model evaluation']::text[], array['python', 'pandas', 'scikit-learn', 'fastapi']::text[], array['Statistics basics', 'Python data handling']::text[], array['Load and profile a public tabular dataset', 'Split before imputation to avoid leakage', 'Compare at least two model families', 'Report precision, recall, ROC-AUC, and calibration']::text[], array['SHAP feature explanations', 'Threshold tuning for business cost', 'Model drift monitoring']::text[], '[{"title":"Explore the data","description":"Inspect missing values, class balance, and suspicious leakage columns.","topics":["EDA","Class imbalance","Leakage"]},{"title":"Build pipelines","description":"Combine encoding, scaling, and imputation inside cross-validation.","topics":["ColumnTransformer","Cross-validation"]},{"title":"Evaluate honestly","description":"Measure multiple metrics and calibration on a held-out split.","topics":["Confusion matrix","ROC-AUC","Brier score"]},{"title":"Explain and serve","description":"Add local feature attributions and a minimal inference endpoint.","topics":["Explainability","Inference API"]}]'::jsonb, '[{"title":"Clean baseline","outcome":"Leak-free pipeline with baseline score."},{"title":"Model comparison","outcome":"Metrics documented for each candidate."},{"title":"Explanations","outcome":"Per-prediction drivers available."}]'::jsonb, array['Leak-free ML pipelines', 'Evaluation beyond accuracy', 'Interpretable model reporting']::text[], array['res-extra-kaggle-learn', 'res-extra-google-machine-learning-crash-course', 'res-extra-roadmap-ai-data']::text[], array['res-pdf-430bc3252b7e', 'res-pdf-ba23441cc4ee']::text[], null, true),
  ('proj-learning-recommender', 'learning-recommender', 'Content-Based Learning Resource Recommender', 'Recommend learning resources from tags, difficulty, and learner progress without fabricating popularity signals.', 'Learners need relevant next steps based on topics and skill level, not generic popularity rankings.', array['Build representations from real catalog metadata', 'Rank candidates with transparent scoring', 'Evaluate usefulness with offline behavioral splits']::text[], 'ADVANCED', 'machine-learning', array['Python', 'Feature engineering', 'Ranking metrics', 'MLOps basics']::text[], array['python', 'pandas', 'scikit-learn', 'fastapi', 'postgresql']::text[], array['Intermediate Python', 'Familiarity with vector similarity']::text[], array['Ingest catalog titles, tags, and difficulty', 'Compute similarity between items and learner profile', 'Respect completed items and skill preference', 'Expose why each item was recommended']::text[], array['Sequential path constraints', 'A/B test instrumentation', 'Cold-start onboarding questionnaire']::text[], '[{"title":"Model the catalog","description":"Normalize tags and encode difficulty consistently.","topics":["Feature extraction","Normalization"]},{"title":"Score candidates","description":"Combine tag similarity and level fit with transparent weights.","topics":["Cosine similarity","Ranking"]},{"title":"Validate offline","description":"Split interactions chronologically and measure recall@k.","topics":["Temporal splits","Recall@k","NDCG"]},{"title":"Serve explanations","description":"Return matched topics alongside each recommendation.","topics":["Explainable ranking","API design"]}]'::jsonb, '[{"title":"Catalog vectors","outcome":"Every resource has reproducible features."},{"title":"Ranking service","outcome":"Recommendations include reasons."},{"title":"Offline evaluation","outcome":"Ranking quality measured on held-out history."}]'::jsonb, array['Recommender system design', 'Offline ranking evaluation', 'Transparent ML product decisions']::text[], array['res-extra-think-stats', 'res-extra-roadmap-ai-data', 'res-system-design-primer']::text[], array['res-pdf-c43f38c92597']::text[], null, true),
  ('proj-public-data-explorer', 'public-data-explorer', 'Public Dataset Explorer', 'Turn an open CSV dataset into a clean, interactive analysis dashboard with reproducible charts.', 'One-off notebooks are hard to share and often hide data-cleaning decisions from readers.', array['Document every cleaning step', 'Build filters and aggregations over a public dataset', 'Present accessible charts with clear captions']::text[], 'BEGINNER', 'data-science', array['Python or TypeScript', 'Data cleaning', 'Chart accessibility']::text[], array['python', 'pandas', 'react', 'typescript']::text[], array['Basic programming', 'Spreadsheet literacy']::text[], array['Load a verified public CSV', 'Profile missing values and outliers', 'Provide category, date, and numeric filters', 'Show summary tables and annotated charts']::text[], array['Reproducible data pipeline with versioned snapshots', 'Downloadable filtered CSV', 'Unit tests for aggregation logic']::text[], '[{"title":"Pick and document a dataset","description":"Record source, license, columns, and known caveats.","topics":["Data provenance","Licensing"]},{"title":"Clean reproducibly","description":"Write a script that produces the analysis table from raw data.","topics":["Types","Missing values","Outliers"]},{"title":"Build the explorer","description":"Add filters, sorting, and accessible visualizations.","topics":["Aggregation","Chart captions","Responsive layout"]},{"title":"Publish findings","description":"Summarize honest limitations next to the charts.","topics":["Communication","Bias caveats"]}]'::jsonb, '[{"title":"Reproducible dataset","outcome":"Raw to clean transform is scripted."},{"title":"Interactive filters","outcome":"Charts update from real records."},{"title":"Documented caveats","outcome":"Limitations visible to readers."}]'::jsonb, array['Reproducible EDA', 'Data storytelling', 'Accessible visualizations']::text[], array['res-extra-openstax-data-science', 'res-extra-freecodecamp-data-analysis', 'res-extra-kaggle-learn']::text[], array['res-pdf-ba23441cc4ee']::text[], null, true),
  ('proj-security-headers-auditor', 'security-headers-auditor', 'Website Security Headers Auditor', 'Build a CLI that checks HTTP security headers and TLS configuration for a site you own or are authorized to test.', 'Security headers are easy to misconfigure and regressions are rarely noticed during routine deployments.', array['Inspect key response headers', 'Explain each finding in plain language', 'Produce machine-readable reports for CI']::text[], 'BEGINNER', 'cybersecurity', array['HTTP basics', 'Python or Node.js', 'CLI design']::text[], array['python', 'fastapi', 'github-actions']::text[], array['Command-line comfort', 'Basic HTTP knowledge']::text[], array['Fetch a target URL safely with a timeout', 'Check CSP, HSTS, X-Content-Type-Options, Referrer-Policy, and frame protections', 'Grade findings with actionable explanations', 'Export JSON and Markdown reports']::text[], array['CI gate with configurable baseline', 'Multiple URL batch checks', 'Historical diff of header changes']::text[], '[{"title":"Learn the headers","description":"Research each header and common safe configurations.","topics":["CSP","HSTS","Frame options"]},{"title":"Implement the scanner","description":"Write a bounded HTTP client with clear timeouts and redirects.","topics":["HTTP client","Timeouts","Error handling"]},{"title":"Write the reporter","description":"Return both human-readable and JSON output.","topics":["CLI flags","Exit codes","Reports"]},{"title":"Add CI usage","description":"Run checks against authorized staging URLs on deploy.","topics":["GitHub Actions","Baselines"]}]'::jsonb, '[{"title":"Scanner","outcome":"Headers parsed with bounded timeouts."},{"title":"Report","outcome":"Findings include remediation guidance."},{"title":"CI gate","outcome":"Regressions fail the pipeline."}]'::jsonb, array['HTTP security fundamentals', 'Defensive CLI tooling', 'Automated security checks']::text[], array['res-extra-roadmap-cybersecurity', 'res-extra-harvard-cs50-cybersecurity', 'res-mdn']::text[], array['res-pdf-ed7983546e1f']::text[], null, true),
  ('proj-password-hygiene-cli', 'password-hygiene-cli', 'Local Password Hygiene Toolkit', 'Create a local-only CLI that audits password strength and checks k-anonymity breach endpoints without sending passwords.', 'People reuse weak passwords and are often unsure how to check exposure without leaking credentials to a third party.', array['Implement offline strength estimation', 'Use k-anonymity range queries responsibly', 'Never log or persist raw secrets']::text[], 'INTERMEDIATE', 'cybersecurity', array['Python', 'Cryptographic hashing', 'Secure CLI practices']::text[], array['python', 'bash', 'github-actions']::text[], array['Understanding of hashing', 'CLI development experience']::text[], array['Estimate entropy and detect common patterns offline', 'Query only a hash prefix for breach checks', 'Report matches without storing input', 'Provide clear remediation advice']::text[], array['Passphrase generator with diceware wordlists', 'Local encrypted audit history of hashes only', 'Automated unit tests for secret handling']::text[], '[{"title":"Design threat model","description":"Document what leaves the machine and what never does.","topics":["Threat modeling","Secret handling"]},{"title":"Implement offline checks","description":"Score length, variety, and known weak patterns.","topics":["Entropy","Wordlists"]},{"title":"Add k-anonymity check","description":"Send only the first five hash characters over HTTPS.","topics":["SHA-1","Range queries","Rate limits"]},{"title":"Harden the CLI","description":"Avoid shell history, logging, and core dumps of secrets.","topics":["Secure input","Tests"]}]'::jsonb, '[{"title":"Offline scoring","outcome":"No network required for basic checks."},{"title":"Private breach check","outcome":"Only a hash prefix is transmitted."},{"title":"Security review","outcome":"No secrets appear in logs or tests."}]'::jsonb, array['Applied cryptography', 'Privacy-preserving API design', 'Secure CLI engineering']::text[], array['res-extra-roadmap-cybersecurity', 'res-extra-harvard-cs50-cybersecurity', 'res-cyberchef']::text[], array['res-pdf-a35097ae56e0']::text[], null, true),
  ('proj-accessible-design-system', 'accessible-design-system', 'Accessible Component Library & Docs', 'Build a small, documented design system with keyboard-safe components and visual regression checks.', 'Duplicated ad-hoc components drift in styling and frequently break keyboard or screen-reader behavior.', array['Create consistent design tokens', 'Implement accessible primitives', 'Document usage with live examples and tests']::text[], 'INTERMEDIATE', 'software-development', array['React', 'TypeScript', 'WCAG basics', 'Component testing']::text[], array['typescript', 'react', 'tailwindcss', 'playwright']::text[], array['React and TypeScript experience', 'Basic CSS custom properties']::text[], array['Define color, spacing, and typography tokens', 'Build Button, Input, Dialog, and Select primitives', 'Support light and dark themes', 'Add keyboard and focus-visible behavior']::text[], array['Automated accessibility checks in CI', 'Visual regression snapshots', 'Tree-shakeable package build']::text[], '[{"title":"Define tokens","description":"Map semantic color and spacing variables for both themes.","topics":["Design tokens","Contrast"]},{"title":"Build primitives","description":"Implement focus management, ARIA attributes, and composition.","topics":["ARIA","Focus traps","Controlled state"]},{"title":"Write docs","description":"Show do and do-not examples for each component.","topics":["Documentation","Usage guidelines"]},{"title":"Automate checks","description":"Add keyboard interaction and accessibility tests.","topics":["Playwright","axe checks","CI"]}]'::jsonb, '[{"title":"Token layer","outcome":"Themes share one semantic contract."},{"title":"Core primitives","outcome":"Keyboard and screen-reader behavior verified."},{"title":"CI checks","outcome":"Regressions caught automatically."}]'::jsonb, array['Design-system architecture', 'Accessibility engineering', 'Component testing']::text[], array['res-extra-web-accessibility-book', 'res-patterns-dev', 'res-tailwind-docs']::text[], array['res-pdf-ea50c56f7145']::text[], null, true),
  ('proj-container-blue-green-deploy', 'container-blue-green-deploy', 'Blue/Green Container Deployment Pipeline', 'Design a zero-downtime deployment pipeline with health checks, migrations, and a tested rollback path.', 'Naive deployments replace running containers before readiness is verified, causing outages and unsafe schema changes.', array['Build immutable container images', 'Route traffic only after health checks pass', 'Separate expand-and-contract migrations from releases', 'Practice rollback in a staging environment']::text[], 'ADVANCED', 'cloud-computing', array['Docker', 'Linux networking', 'CI/CD', 'Observability']::text[], array['docker', 'kubernetes', 'terraform', 'aws', 'github-actions', 'nginx']::text[], array['Container fundamentals', 'Basic cloud networking']::text[], array['Build pinned, reproducible images', 'Deploy a green stack alongside blue', 'Run readiness and smoke checks', 'Switch traffic atomically and retain blue for rollback']::text[], array['Canary percentage rollout', 'Automated rollback on error-rate spikes', 'Infrastructure drift detection']::text[], '[{"title":"Containerize the app","description":"Use multi-stage builds, non-root users, and pinned dependencies.","topics":["Dockerfile","Layers","Secrets"]},{"title":"Provision infrastructure","description":"Describe networking and compute declaratively with Terraform.","topics":["IaC","State","Least privilege"]},{"title":"Implement deployment","description":"Deploy green, probe health, then switch the router.","topics":["Health checks","Routing","Rollback"]},{"title":"Rehearse failure","description":"Simulate a bad release and verify rollback time.","topics":["Chaos drills","Alerts","Runbooks"]}]'::jsonb, '[{"title":"Reproducible image","outcome":"Identical digest deploys across environments."},{"title":"Zero-downtime switch","outcome":"Traffic moves only after green is healthy."},{"title":"Rollback drill","outcome":"Recovery steps are documented and tested."}]'::jsonb, array['Production deployment design', 'Safe database evolution', 'Incident readiness']::text[], array['res-extra-roadmap-devops', 'res-extra-roadmap-kubernetes', 'res-devops-exercises']::text[], array['res-pdf-2681bb570033']::text[], null, true),
  ('proj-browser-2d-platformer', 'browser-2d-platformer', 'Browser 2D Platformer', 'Build a small platformer with fixed-timestep physics, collision detection, and level progression.', 'Frame-rate dependent movement and messy collision handling make browser games feel broken across devices.', array['Implement a fixed-timestep game loop', 'Handle tile collisions deterministically', 'Add levels, checkpoints, and accessible controls']::text[], 'BEGINNER', 'game-development', array['JavaScript or TypeScript', 'Canvas 2D', 'Basic physics']::text[], array['typescript', 'threejs', 'playwright']::text[], array['Basic JavaScript', 'Comfort with arrays and coordinates']::text[], array['Render a tile-based level on Canvas', 'Move with acceleration, gravity, and jumping', 'Resolve solid-tile collisions', 'Track coins, lives, and level completion']::text[], array['Variable jump height and coyote time', 'Moving platforms', 'Level editor with JSON export']::text[], '[{"title":"Create the game loop","description":"Separate fixed updates from rendering with a clamped delta.","topics":["requestAnimationFrame","Fixed timestep"]},{"title":"Implement tile physics","description":"Resolve horizontal and vertical collisions independently.","topics":["AABB","Swept checks","Axis separation"]},{"title":"Author levels","description":"Load maps from simple JSON grids with checkpoints.","topics":["Tilemaps","Serialization"]},{"title":"Polish controls","description":"Add keyboard, touch controls, and pause/resume.","topics":["Input mapping","Accessibility"]}]'::jsonb, '[{"title":"Stable loop","outcome":"Motion is consistent across refresh rates."},{"title":"Collision","outcome":"Player cannot tunnel through tiles."},{"title":"Playable levels","outcome":"Win and restart states work."}]'::jsonb, array['Real-time game loops', 'Collision detection', 'Input handling']::text[], array['res-js-info', 'res-build-your-own-x', 'res-mdn']::text[], array['res-pdf-1f727423cd01']::text[], null, true),
  ('proj-open-source-issue-triage', 'open-source-issue-triage', 'Open Source Good-First-Issue Finder', 'Create a small tool that filters open issues by labels, language, and freshness to help new contributors get started.', 'New contributors waste time scanning inactive repos or issues that require deep domain knowledge.', array['Consume a public API respectfully with caching', 'Filter issues by real metadata', 'Contribute a clean, documented tool others can extend']::text[], 'BEGINNER', 'open-source', array['Git and GitHub basics', 'API calls', 'TypeScript']::text[], array['typescript', 'nodejs', 'postgresql']::text[], array['GitHub account', 'Basic HTTP and JSON']::text[], array['Fetch issues with beginner-friendly labels', 'Filter by language and last activity', 'Sort by recency and comment count', 'Save favorite repositories locally']::text[], array['Rate-limit-aware background refresh', 'Export a curated weekly digest', 'Repository health indicators']::text[], '[{"title":"Study the API","description":"Review authentication, rate limits, and issue search fields.","topics":["REST API","Rate limits"]},{"title":"Build the fetch layer","description":"Cache responses and handle quota errors gracefully.","topics":["Caching","Error states"]},{"title":"Create the UI","description":"Present filters and issue cards with clear metadata.","topics":["Filtering","Responsive cards"]},{"title":"Open-source it","description":"Add README, license, contributing guide, and tests.","topics":["Documentation","Community"]}]'::jsonb, '[{"title":"API client","outcome":"Respects rate limits and caches results."},{"title":"Filters","outcome":"Results match selected labels and languages."},{"title":"Public repo","outcome":"Contribution docs and tests included."}]'::jsonb, array['Public API integration', 'Open-source collaboration', 'Rate-limit engineering']::text[], array['res-pro-git', 'res-public-apis', 'res-extra-roadmap-frontend']::text[], array['res-pdf-2681bb570033']::text[], null, true),
  ('proj-realtime-object-detection', 'realtime-object-detection', 'Real-Time Webcam Object Detection', 'Run an on-device object detection model on webcam frames with latency and accuracy measurements.', 'Sending video streams to a remote service raises privacy concerns and adds unpredictable latency.', array['Preprocess frames efficiently', 'Run inference locally with measurable latency', 'Display overlays with clear confidence labels']::text[], 'ADVANCED', 'computer-vision', array['Python', 'OpenCV', 'Model optimization', 'Performance profiling']::text[], array['python', 'opencv', 'pytorch', 'fastapi']::text[], array['Intermediate Python', 'Basic linear algebra']::text[], array['Capture frames from a camera or video file', 'Resize and normalize inputs consistently', 'Run a pre-trained detector locally', 'Draw bounding boxes and class labels']::text[], array['Model quantization for CPU inference', 'Frame skipping and backpressure handling', 'FPS and latency dashboard']::text[], '[{"title":"Set up capture","description":"Read frames with bounded queues and clean shutdown.","topics":["OpenCV","Backpressure"]},{"title":"Integrate a model","description":"Load a documented pre-trained detector and map outputs.","topics":["Inference","Post-processing","NMS"]},{"title":"Optimize","description":"Profile preprocessing and inference separately.","topics":["Quantization","Batching","Profiling"]},{"title":"Display and measure","description":"Render overlays and report real frame timings.","topics":["Overlay drawing","Metrics"]}]'::jsonb, '[{"title":"Detection works","outcome":"Bounding boxes align with objects."},{"title":"Latency budget","outcome":"Frame time measured and documented."},{"title":"Privacy preserved","outcome":"No video leaves the device."}]'::jsonb, array['Computer-vision pipelines', 'Model optimization', 'Real-time performance engineering']::text[], array['res-extra-pytorch-learning', 'res-fastai', 'res-extra-roadmap-mlops']::text[], array['res-pdf-430bc3252b7e']::text[], null, true),
  ('proj-dev-environment-bootstrap', 'dev-environment-bootstrap', 'Idempotent Dev Environment Bootstrap', 'Write a safe dotfiles and bootstrap script that sets up a fresh developer machine repeatably.', 'Manual machine setup is slow, undocumented, and produces subtle differences between teammates and CI.', array['Make every step idempotent', 'Avoid overwriting existing user files', 'Document prerequisites and rollback']::text[], 'BEGINNER', 'automation', array['Bash', 'Linux basics', 'Git']::text[], array['bash', 'linux', 'git', 'github-actions']::text[], array['A Unix-like shell', 'Basic Git usage']::text[], array['Install pinned base tools', 'Link dotfiles without clobbering existing files', 'Verify installed tool versions', 'Print an actionable setup summary']::text[], array['Dry-run mode', 'OS-specific package managers', 'Encrypted secret templates']::text[], '[{"title":"Inventory your tools","description":"List packages, versions, and config files needed.","topics":["Dependencies","Version pinning"]},{"title":"Write idempotent installers","description":"Check before installing or linking anything.","topics":["Bash conditionals","Safe symlinks","Backups"]},{"title":"Add verification","description":"Assert that every required command is available.","topics":["Smoke checks","Exit codes"]},{"title":"Test on a clean environment","description":"Use a container or fresh VM to validate end to end.","topics":["Containers","Documentation"]}]'::jsonb, '[{"title":"Dry run","outcome":"Planned changes listed without modifying files."},{"title":"Fresh setup","outcome":"Clean machine reaches working state."},{"title":"Repeat run","outcome":"Second run makes no destructive changes."}]'::jsonb, array['Idempotent scripting', 'Developer ergonomics', 'Safe file operations']::text[], array['res-extra-linux-command-line', 'res-missing-semester', 'res-extra-roadmap-devops']::text[], array['res-pdf-de86186890d2']::text[], null, true),
  ('proj-encrypted-backup-orchestrator', 'encrypted-backup-orchestrator', 'Scheduled Encrypted Backup Orchestrator', 'Automate encrypted backups with retention rules, integrity checks, and restore drills.', 'Backups that are never tested or encrypted are a false sense of security.', array['Encrypt backups before leaving the host', 'Verify integrity with checksums', 'Automate pruning and scheduled restore tests']::text[], 'INTERMEDIATE', 'automation', array['Bash or Python', 'Encryption basics', 'Cron or systemd timers']::text[], array['bash', 'python', 'linux', 'github-actions']::text[], array['File permissions knowledge', 'Basic cryptography concepts']::text[], array['Archive selected directories with predictable names', 'Encrypt with a documented key management approach', 'Write and verify checksums', 'Rotate backups by retention policy']::text[], array['Incremental snapshots', 'Off-site object storage sync', 'Automated monthly restore verification']::text[], '[{"title":"Define backup policy","description":"Document scope, frequency, retention, and key custody.","topics":["Policy","Key management"]},{"title":"Build the archive step","description":"Create consistent snapshots and verify file lists.","topics":["Archiving","Exclusions"]},{"title":"Encrypt and checksum","description":"Encrypt output and store a separate integrity manifest.","topics":["Encryption","Checksums"]},{"title":"Test restores","description":"Schedule a restore into a temp directory and compare files.","topics":["Restore drills","Alerting"]}]'::jsonb, '[{"title":"Encrypted archive","outcome":"Ciphertext and checksum produced."},{"title":"Retention","outcome":"Old backups pruned safely."},{"title":"Restore verified","outcome":"Restored files match the source snapshot."}]'::jsonb, array['Reliable automation', 'Backup security', 'Disaster-recovery discipline']::text[], array['res-extra-linux-command-line', 'res-extra-roadmap-devops', 'res-devops-exercises']::text[], array['res-pdf-de86186890d2']::text[], null, true)
on conflict (id) do nothing;
