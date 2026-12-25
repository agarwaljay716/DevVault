# DEVVAULT Production Migration Reconciliation Report

**Project:** DEVVAULT (`E:\DEVAULT`)  
**Scope:** Local migrations `202612230001` through `202612260001` (`supabase/migrations/`)  
**Date:** 2026-12-25  
**Mode:** READ-ONLY audit. No SQL executed. No DB connection made. No migration files modified. No `db push` / migration repair run.

## 1) Evidence used (and limits)

### User-verified production facts (provided)
- `202612230001` is substantially reflected in production, including core tables, `resources` columns, functions, and views. Legacy `public.books` table is absent.
- `202612230002`: `profiles.skill_level` is missing.
- `202612240001`: `user_roadmap_topic_progress` and `set_roadmap_topic_progress` are missing.
- `202612250001`: `collections` and `collection_items` are missing.
- `202612250002`: project-related tables are missing.
- `202612250003`: `user_book_progress` exists with RLS.
- `202612250004`: 499 Open PDF resources and 499 book details exist.
- `202612260001`: status must be determined from complete verification output (not provided here).
- Remote migration history currently records only migrations through `202612220002`.

### Audit limit (strict rule compliance)
- I did **not** execute SQL and did **not** inspect remote schema directly. Remote-object status below is based on the user-verified facts plus migration-file analysis. Where evidence is incomplete, status is marked **Needs verification**.
- A migration is **not** considered applied merely because some objects exist.

## 2) Chronological migration-by-migration status

| Version | File | Status (evidence-based) | Decision |
|---|---|---|---|
| 202612230001 | `202612230001_phase1_data_model.sql` | **Substantially applied in DB effect; remote history missing** (verified core tables/columns/functions/views present; `public.books` absent). Some sub-objects not individually re-verified (policies/indexes/constraints/triggers/data backfill completeness). | **Do NOT re-run SQL blindly.** After read-only verification confirms no missing critical objects, mark as applied in migration history (reconciliation). |
| 202612230002 | `202612230002_skill_level_preferences.sql` | **Not applied** (verified `profiles.skill_level` missing). | **SQL execution required** (safe/idempotent). Then history will record on normal migration apply; if repaired manually, mark applied only after SQL is confirmed. |
| 202612240001 | `202612240001_phase1_learning_progress.sql` | **Partially applied / overlapping**. Book-progress table exists with RLS (verified), but this may come from 250003 overlap. Verified missing: `user_roadmap_topic_progress` table and `set_roadmap_topic_progress` function. | **SQL execution required** (idempotent). Do not mark as fully applied. Apply SQL, then record/reconcile version. |
| 202612250001 | `202612250001_phase2_collections.sql` | **Not applied** (verified `collections` and `collection_items` missing). | **SQL execution required** (idempotent). |
| 202612250002 | `202612250002_phase2_projects.sql` | **Not applied** (verified project-related tables missing). | **SQL execution required** (idempotent, but has dependencies). |
| 202612250003 | `202612250003_ensure_book_progress_schema.sql` | **Applied in effect (book-progress repair subset); history missing**. Verified `user_book_progress` exists with RLS. This overlaps with 240001’s book-progress portion. | **No SQL needed** if D verification confirms index/policy/grants/checks present. Safe to mark as applied after verification. |
| 202612250004 | `202612250004_sync_open_pdf_books.sql` | **Applied in effect; history missing**. Verified 499 Open PDF resources and 499 matching book details exist. | **No SQL needed** if G verification confirms category row and absence of `open-pdf-437`. Safe to mark as applied after verification. |
| 202612260001 | `202612260001_phase3_foundation.sql` | **Unknown / needs verification** (no complete verification output provided). | **Do not mark applied or execute blindly.** Run H verification first. If missing, SQL execution required; if present, reconcile history. |

## 3) Verified existing objects (from provided evidence)

- 001: core Phase 1 tables present; `resources` columns present; Phase 1 functions/views present; `public.books` absent.
- 003/240001 overlap: `public.user_book_progress` exists with RLS enabled (policy existence implied by user statement “with RLS” context but should be rechecked explicitly).
- 004: 499 Open PDF `resources` rows and 499 corresponding `book_details` rows exist.

## 4) Missing objects (from provided evidence)

- 002: `public.profiles.skill_level` column (and therefore its check constraint/grant state should be treated as missing/untrusted until verified).
- 240001: `public.user_roadmap_topic_progress` table; `public.set_roadmap_topic_progress(text,text,boolean)` function. (Book-progress index/policy details not fully verified.)
- 250001: `public.collections`, `public.collection_items` (and their indexes/triggers/function/policies).
- 250002: project-related tables (`project_categories`, `project_technologies`, `projects`, `project_bookmarks`, `user_recent_views`) and related functions/policies/triggers/indexes.
- 260001: unknown.

## 5) Risks and dependencies

### Dependency order (must respect)
1. `202612230001` (foundation: enums/functions/views/unified resources/book_details/roadmap tables/RLS helpers like `touch_updated_at`, `private.is_admin`).
2. `202612230002` depends on `profiles` (after 001 grant baseline).
3. `202612240001` depends on `auth.users`, `resources`, `roadmap_stages` (001).
4. `202612250001` depends on `touch_updated_at`, `resources`, auth/RLS helpers.
5. `202612250002` depends on `touch_updated_at`, `private.is_admin`, `resources`, `difficulty_level`, pg_trgm/GIN ops.
6. `202612250003` depends on `auth.users`/`resources`; overlaps 240001 book-progress subset.
7. `202612250004` depends on 001 book schema (`book_categories/resources/book_details` + constraints/enums).
8. `202612260001` depends on `touch_updated_at`, `private.is_admin`, `difficulty_level`, `auth.users`.

### Specific risks
- **001 is not safe to blindly re-run:** contains destructive/data-moving operations (drops legacy `books`, dedupe/delete alias rows/bookmarks, data migrations) and at least one non-idempotent pattern (`ADD CONSTRAINT ... NOT VALID` without guard). Even though “substantially applied”, re-running can fail or cause unintended effects.
- **240001/250003 overlap:** 250003 duplicates 240001’s `user_book_progress` table/index/policy and adds `NOTIFY pgrst`. DB evidence shows book-progress object exists, but does **not** prove topic-progress objects/function exist. Marking 240001 as applied without SQL would leave missing schema.
- **250004:** idempotent by `ON CONFLICT (id) DO NOTHING` (data only) but large insert; reapplying is unnecessary. It will not update existing rows.
- **250002:** has strict trigger validation for project references/tech slugs; schema apply is fine, but later data inserts must satisfy constraints.
- **History drift:** remote history only through `202612220002` means Supabase may attempt to apply 001+ on next migration push. This is the main production risk.
- **Unknown 260001:** applying or repairing blindly risks duplicate-history or missing-schema errors.

### Non-idempotent / destructive notes (by file)
- **001:** destructive/data-moving + some non-idempotent DDL risk (see above). **Do not re-execute casually.**
- **002:** idempotent (`IF NOT EXISTS`, drop constraint if exists); safe.
- **240001:** idempotent (`IF NOT EXISTS`, drop policy if exists, create or replace function); safe.
- **250001:** idempotent; safe.
- **250002:** idempotent; safe.
- **250003:** idempotent; includes `NOTIFY pgrst` side effect; safe.
- **250004:** idempotent data inserts (`ON CONFLICT DO NOTHING`); safe but unnecessary if already applied.
- **260001:** idempotent schema patterns; safe if prerequisites present.

## 6) Read-only verification SQL (run manually in Supabase SQL editor; DO NOT run via CLI automation)

```sql
-- A. Migration history
select version, name, inserted_at
from supabase_migrations.schema_migrations
order by version;
```

```sql
-- B. 001 spot checks (sub-objects / policies / constraints)
select to_regclass('public.book_details') as book_details,
       to_regclass('public.resource_aliases') as resource_aliases,
       to_regclass('public.roadmaps') as roadmaps,
       to_regclass('public.roadmap_stages') as roadmap_stages,
       to_regclass('public.roadmap_stage_resources') as roadmap_stage_resources,
       to_regclass('public.flags') as flags,
       to_regclass('public.saved_tags') as saved_tags,
       to_regclass('public.roadmap_views') as roadmap_views,
       to_regclass('public.teams') as teams,
       to_regclass('public.team_members') as team_members,
       to_regclass('public.team_resources') as team_resources,
       to_regclass('public.books') as legacy_books;
select column_name from information_schema.columns
where table_schema='public' and table_name='resources'
  and column_name in ('type','difficulty','format','format_label','author','stars','last_updated','normalized_url','is_featured')
order by column_name;
select routine_name from information_schema.routines
where routine_schema='public' and routine_name in ('search_published_resources','search_published_books','touch_updated_at','set_roadmap_stage_progress')
order by routine_name;
```

```sql
-- C. 002
select column_name, column_default, is_nullable
from information_schema.columns
where table_schema='public' and table_name='profiles' and column_name='skill_level';
select conname from pg_constraint c
join pg_class t on t.oid=c.conrelid join pg_namespace n on n.oid=t.relnamespace
where n.nspname='public' and t.relname='profiles' and conname='profiles_skill_level_check';
```

```sql
-- D. 240001 / 250003 overlap
select to_regclass('public.user_book_progress') as user_book_progress,
       to_regclass('public.user_roadmap_topic_progress') as user_roadmap_topic_progress;
select c.relname, c.relrowsecurity
from pg_class c join pg_namespace n on n.oid=c.relnamespace
where n.nspname='public' and c.relname in ('user_book_progress','user_roadmap_topic_progress');
select tablename, policyname, cmd from pg_policies
where schemaname='public' and tablename in ('user_book_progress','user_roadmap_topic_progress')
order by tablename, policyname;
select indexname from pg_indexes
where schemaname='public' and tablename in ('user_book_progress','user_roadmap_topic_progress')
order by tablename, indexname;
select routine_name from information_schema.routines
where routine_schema='public' and routine_name in ('set_roadmap_topic_progress');
```

```sql
-- E. 250001
select to_regclass('public.collections') as collections, to_regclass('public.collection_items') as collection_items;
select tablename, policyname, cmd from pg_policies
where schemaname='public' and tablename in ('collections','collection_items')
order by tablename, policyname;
```

```sql
-- F. 250002
select to_regclass('public.project_categories') as project_categories,
       to_regclass('public.project_technologies') as project_technologies,
       to_regclass('public.projects') as projects,
       to_regclass('public.project_bookmarks') as project_bookmarks,
       to_regclass('public.user_recent_views') as user_recent_views;
select routine_name from information_schema.routines
where routine_schema='public' and routine_name in ('validate_project_references','record_recent_view')
order by routine_name;
```

```sql
-- G. 250004
select count(*) as open_pdf_resources from public.resources where id like 'open-pdf-%';
select count(*) as open_pdf_book_details from public.book_details where id like 'open-pdf-%';
select exists(select 1 from public.resources where id='open-pdf-437') as has_open_pdf_437;
select id, name from public.book_categories where id='open-programming-books';
```

```sql
-- H. 260001
select typname from pg_type t join pg_namespace n on n.oid=t.typnamespace
where n.nspname='public' and typname in ('content_visibility','showcase_status','moderation_status','report_status','opportunity_type','dsa_progress_status')
order by typname;
select table_name from information_schema.tables
where table_schema='public' and table_name in (
 'developer_profiles','showcase_projects','project_likes','project_comments','project_reports',
 'discussion_threads','discussion_comments','dsa_topics','dsa_problem_progress',
 'interview_questions','interview_attempts','resume_profiles','opportunity_listings',
 'ai_saved_generations','ai_usage_logs')
order by table_name;
select tablename, policyname from pg_policies
where schemaname='public' and tablename in (
 'developer_profiles','showcase_projects','project_likes','project_comments','project_reports',
 'discussion_threads','discussion_comments','dsa_topics','dsa_problem_progress',
 'interview_questions','interview_attempts','resume_profiles','opportunity_listings',
 'ai_saved_generations','ai_usage_logs')
order by tablename, policyname;
```

## 7) Exact safe commands to execute in the correct order (DO NOT RUN without approval)

> Preconditions: take/confirm Supabase backup/snapshot; run verification SQL A-H first; have production DB credentials available locally; do **not** use `db push`.

### Step 0 — Read-only verification (manual SQL editor)
- Run queries A-H above and save results.

### Step 1 — Reconcile history for migrations already applied in effect (only after A-H confirms)
If A confirms versions are missing and B/G confirm objects/data exist:

```powershell
# Link project (no DB changes) - run only if not already linked
npx supabase link --project-ref <PROJECT_REF>

# Mark as applied ONLY after evidence confirms
npx supabase migration repair --status applied 202612230001
npx supabase migration repair --status applied 202612250003
npx supabase migration repair --status applied 202612250004
```

**Guardrails:** do NOT mark 001 applied unless B checks confirm required objects/policies are present. Do NOT mark 003/004 unless D/G evidence matches.

### Step 2 — Apply missing schema migrations in order (SQL execution required)
Apply these to the **linked/targeted production project** only after backup + Step 1 verification. Preferred method: Supabase SQL Editor (manual, reviewed) using the exact local migration files in this order.

```powershell
# If using CLI execution (explicitly approved later), execute in order only:
npx supabase db execute --linked --file supabase/migrations/202612230002_skill_level_preferences.sql
npx supabase db execute --linked --file supabase/migrations/202612240001_phase1_learning_progress.sql
npx supabase db execute --linked --file supabase/migrations/202612250001_phase2_collections.sql
npx supabase db execute --linked --file supabase/migrations/202612250002_phase2_projects.sql
```

Notes:
- 240001 is safe even if `user_book_progress` already exists (idempotent); it will also create missing `user_roadmap_topic_progress` and `set_roadmap_topic_progress`.
- Do **not** run 250003/250004 again unless verification shows missing objects/data.
- Do **not** run 001.

### Step 3 — Decide 260001 based on H verification
If H shows Phase 3 objects/enums missing:

```powershell
npx supabase db execute --linked --file supabase/migrations/202612260001_phase3_foundation.sql
```

If H shows all 260001 objects present but history missing:

```powershell
npx supabase migration repair --status applied 202612260001
```

### Step 4 — Verify post-state (read-only)
- Re-run A-H.
- Confirm `supabase_migrations.schema_migrations` contains every version that is actually applied.

## 8) Which migrations can safely be marked as applied

**Only after read-only verification confirms matching DB state:**
- `202612230001` — **Yes, conditionally** (history reconciliation only; do not re-run SQL). Condition: B verification confirms critical objects/policies/functions/views are present.
- `202612250003` — **Yes** (DB effect already verified by user: `user_book_progress` exists with RLS; D confirms remaining index/policy).
- `202612250004` — **Yes** (DB effect already verified by user: 499 resources + 499 book_details; G confirms category/no 437).
- `202612260001` — **Only if H verification proves fully present** (unknown now).

**Not safe to mark applied now:**
- `202612230002` (missing `skill_level`).
- `202612240001` (missing topic-progress table/function; partial overlap only).
- `202612250001` (missing tables).
- `202612250002` (missing tables).

## 9) Which migrations need SQL execution

- **Required:** `202612230002`, `202612240001`, `202612250001`, `202612250002`.
- **Conditional:** `202612260001` (execute only if H verification shows missing).
- **Do not execute:** `202612230001` (destructive/data-moving risk; already substantially applied), `202612250003` (already in effect), `202612250004` (already in effect) unless verification disproves.

## 10) Final production deployment procedure (after approval)

1. **Freeze/coordinate:** pause schema changes and deploys during reconciliation window.
2. **Backup:** confirm Supabase backup/PITR/snapshot is available.
3. **Read-only verify:** run SQL A-H and save output.
4. **Reconcile history first for already-applied migrations:** mark 001/003/004 (and 260001 only if proven present) as applied.
5. **Apply missing migrations in order:** 002 -> 240001 -> 250001 -> 250002 -> (260001 only if missing).
6. **Post-verify:** rerun A-H; confirm app-critical flows (auth/profile skill level, roadmap topic progress, collections, project hub, book progress, open-pdf catalog, Phase 3 tables if applied).
7. **Deploy app code:** only after schema/history is consistent.
8. **Record outcome:** update migration reconciliation notes with exact versions applied/repaired and verification timestamps.

## Status
Report produced. **No SQL executed. No migration repair/push performed. No files modified except this report.** Awaiting approval before any changes.
