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
