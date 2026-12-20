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
