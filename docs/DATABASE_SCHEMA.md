# DEVVAULT Database Schema (Phase 1 + Phase 2)

This document summarizes the schema defined by `supabase/migrations/` and related seed files. It is additive; Phase 2 does not modify existing Phase 1 tables.

## Core / Phase 1 (existing)

### `private.admin_email_allowlist`
- `email` (text, PK) — normalized lowercase admin emails.
- Used by `private.is_admin()`.

### `public.profiles`
- `id` uuid PK references `auth.users(id)` cascade
- `email` text
- `name` text
- `focus_role` text (default `Frontend Developer`)
- `avatar_color` text
- `google_id` text (unique when set)
- `role` `public.user_role` (`USER`/`ADMIN`, default `USER`)
- `skill_level` text (`Beginner`/`Intermediate`/`Advanced`/`Not sure yet`)
- timestamps
- RLS: user can select/update own profile (limited columns); admins can select.

### `public.resources`
- Canonical published catalog content (resources + books as type `BOOK`).
- Key fields: `id`, `title`, `subtitle`, `description`, `url`, `type`, `category`, `tags[]`, `author`, `level`, `language`, `format`, `source_platform`, `source_domain`, `status`, `quality_score`, etc.
- RLS: public read published; admin manage.

### `public.saved_resources`
- `user_id` uuid FK auth.users
- `resource_id` text FK resources
- PK `(user_id, resource_id)`
- RLS: owner-only CRUD.

### `public.roadmap_progress`
- `user_id`, `stage_id`, `is_completed`, timestamps
- PK `(user_id, stage_id)`
- RLS: owner-only.

### `public.user_book_progress` (Phase 1 learning progress)
- `user_id`, `book_id`, `status` (`NOT_STARTED|CURRENTLY_READING|COMPLETED`), timestamps
- RLS: owner-only.

### `public.user_roadmap_topic_progress` (Phase 1 learning progress)
- `user_id`, `stage_id`, `topic`, timestamps
- RLS: owner-only.

### Supporting Phase 1 objects
- `public.book_categories`, `public.books` (books library model)
- `public.bookmarks` (security-invoker view)
- `public.saved_tags`, `public.roadmap_views`
- `public.flags`, teams tables (`teams`, `team_members`, `team_resources`)
- `public.roadmaps`, `public.roadmap_stages`, `public.roadmap_stage_resources`
- Storage buckets: `devvault-resource-files`, `devvault-book-files`
- RPC/helpers: `search_published_resources`, `search_published_books`, `set_roadmap_stage_progress`, `set_roadmap_topic_progress`, `is_current_user_admin()`, `private.is_admin()`, etc.

## Phase 2 (additive)

### `public.collections`
Owner-private collection metadata.

| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK | `gen_random_uuid()` |
| `user_id` | uuid FK `auth.users(id)` | owner, cascade delete |
| `name` | text | required, max 80 |
| `description` | text | default `''`, max 500 |
| `created_at` | timestamptz | default now |
| `updated_at` | timestamptz | auto-touched |

Constraints/indexes:
- unique `(user_id, lower(btrim(name)))` (`collections_user_name_unique`)
- index `(user_id, updated_at desc)`

RLS: authenticated owner-only `for all` using/checking `auth.uid() = user_id`.

### `public.collection_items`
Items inside a collection (resource or book).

| Column | Type | Notes |
|---|---|---|
| `collection_id` | uuid FK `collections(id)` | cascade delete |
| `item_type` | text | `RESOURCE` or `BOOK` |
| `item_id` | text | references `resources.id` via trigger validation |
| `created_at` | timestamptz | default now |

Constraints/indexes:
- PK `(collection_id, item_type, item_id)` prevents duplicates
- index `(collection_id, created_at desc)`
- index `(item_type, item_id)`

Validation trigger `validate_collection_item()`:
- `RESOURCE` must exist as published `resources` row where `type <> 'BOOK'`
- `BOOK` must exist as published `resources` row where `type = 'BOOK'`

RLS: authenticated owner-only via parent collection ownership; with-check also verifies parent ownership.

### `public.project_categories`
Admin-managed project category metadata.

- `slug` text PK (slug pattern)
- `name`, `description`, `sort_order`, `is_active`, timestamps

RLS: public select active (or admin); admin manage.

### `public.project_technologies`
Admin-managed technology metadata.

- `slug` text PK
- `name`, `sort_order`, `is_active`, timestamps

RLS: public select active (or admin); admin manage.

### `public.projects`
Published project blueprints.

Key fields:
- identity: `id` (`proj-*`), `slug` unique, `title`, `short_description`
- content: `problem_statement`, `objectives[]`, `required_skills[]`, `prerequisites[]`, `core_features[]`, `advanced_features[]`, `implementation_steps jsonb[]`, `milestones jsonb[]`, `learning_outcomes[]`
- classification: `difficulty` (`public.difficulty_level`), `category_slug` FK, `technology_slugs[]`
- relations: `related_resource_ids[]`, `related_book_ids[]`
- link: `github_url` nullable, CHECK matches `https://github.com/<owner>/<repo>` only
- publishing: `is_published`, `created_by`, timestamps

Validation trigger `validate_project_references()`:
- technology slugs must exist in `project_technologies`
- related resource IDs must exist as published non-book resources
- related book IDs must exist as published BOOK resources

RLS:
- select: published for anon/authenticated, or admin
- insert/update/delete: admin only (`private.is_admin()`); insert requires `created_by = auth.uid()`

### `public.project_bookmarks`
User-owned saved projects.

- `user_id` uuid FK auth.users
- `project_id` text FK projects
- `created_at`
- PK `(user_id, project_id)`

RLS: owner-only; insert/update checks ensure target project is published.

### `public.user_recent_views`
Durable recent views for dashboard.

- `user_id` uuid FK auth.users
- `item_type` text (`RESOURCE`/`BOOK`/`PROJECT`)
- `item_id` text
- `viewed_at` timestamptz
- PK `(user_id, item_type, item_id)`

RLS: owner-only.

RPC: `public.record_recent_view(target_type text, target_id text)`
- `security definer`, `search_path = ''`
- requires authenticated user
- validates item exists and is visible/published
- upserts viewed_at

## Seed files

- `supabase/seed.sql` / `supabase/books_seed.sql` / `supabase/roadmaps_seed.sql` — existing content.
- `supabase/projects_seed.sql` — Phase 2 categories/technologies/projects (no fake GitHub URLs).

## Migration files (Phase 2)

- `supabase/migrations/202612250001_phase2_collections.sql`
- `supabase/migrations/202612250002_phase2_projects.sql`
