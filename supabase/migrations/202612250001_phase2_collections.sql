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
  updated_at timestamptz not null default now()
);
create unique index if not exists collections_owner_name_unique
  on public.collections (user_id, lower(btrim(name)));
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
