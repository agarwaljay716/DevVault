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
