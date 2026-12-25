import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const read = (path) => fs.readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const collections = read('supabase/migrations/202612250001_phase2_collections.sql');
const projects = read('supabase/migrations/202612250002_phase2_projects.sql');
const projectsSeed = read('supabase/projects_seed.sql');

test('Phase 2 collections migration enables strict owner-only RLS and duplicate prevention', () => {
  assert.match(collections, /create table if not exists public\.collections/);
  assert.match(collections, /create table if not exists public\.collection_items/);
  assert.match(collections, /primary key \(collection_id, item_type, item_id\)/);
  assert.match(collections, /create unique index if not exists collections_owner_name_unique\s+on public\.collections \(user_id, lower\(btrim\(name\)\)\)/);
  assert.match(collections, /alter table public\.collections enable row level security/);
  assert.match(collections, /alter table public\.collection_items enable row level security/);
  assert.match(collections, /Users manage own collections[\s\S]*using \(\(select auth\.uid\(\)\) = user_id\)[\s\S]*with check \(\(select auth\.uid\(\)\) = user_id\)/);
  assert.match(collections, /create or replace function public\.validate_collection_item\(\)[\s\S]*security definer[\s\S]*set search_path = ''/);
  assert.doesNotMatch(collections, /\b(drop table|truncate|delete from)\b/i);
});

test('Phase 2 projects migration enforces admin control and user-owned bookmarks/views', () => {
  for (const table of ['project_categories', 'project_technologies', 'projects', 'project_bookmarks', 'user_recent_views']) {
    assert.match(projects, new RegExp(`alter table public\\.${table} enable row level security`));
  }
  assert.match(projects, /create policy "Admins create projects"[\s\S]*private\.is_admin\(\)/);
  assert.match(projects, /create policy "Admins update projects"[\s\S]*private\.is_admin\(\)/);
  assert.match(projects, /create policy "Admins delete projects"[\s\S]*private\.is_admin\(\)/);
  assert.match(projects, /github_url text check \([\s\S]*github_url is null/);
  assert.match(projects, /create or replace function public\.record_recent_view[\s\S]*security definer[\s\S]*set search_path = ''/);
  assert.match(projects, /if viewer is null then\s*raise exception 'Authentication required';/);
  assert.doesNotMatch(projects, /\b(drop table|truncate|delete from)\b/i);
});

test('Phase 2 project seed contains no fabricated GitHub repository URLs', () => {
  assert.match(projectsSeed, /insert into public\.project_categories/);
  assert.match(projectsSeed, /insert into public\.project_technologies/);
  assert.match(projectsSeed, /insert into public\.projects/);
  assert.doesNotMatch(projectsSeed, /'https:\/\/github\.com/i);
});
