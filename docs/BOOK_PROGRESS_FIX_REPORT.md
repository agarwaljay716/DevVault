# Book Progress Fix Report

**Date:** 2026-12-25  
**Issues reported:**
1. `Could not save book status. Could not find the table 'public.user_book_progress' in the schema cache.`
2. `insert or update on table "user_book_progress" violates foreign key constraint "user_book_progress_book_id_fkey"` (`Key is not present in table "resources"`)

## Implementation plan (followed)

1. Audited book catalogs (`FREE_PDF_BOOKS`, `OPEN_PDF_BOOKS`), DB schema (`resources`, `book_details`, `user_book_progress`), and frontend save/load flow.
2. Confirmed FK is correct (`user_book_progress.book_id -> public.resources.id`) and kept it.
3. Identified local-only book IDs not present in `public.resources`.
4. Generated a version-controlled, idempotent SQL migration to sync missing OPEN_PDF books into unified `resources` + `book_details`.
5. Kept frontend IDs stable (same IDs used in migration) and added safe fallback/error handling for unsynced catalog cases.
6. Ran local typecheck/tests. Live Supabase write/read tests still required.

## Actual root cause

### Issue 1 — missing table / schema cache
- `user_book_progress` was defined by migration `supabase/migrations/202612240001_phase1_learning_progress.sql` but the target Supabase project had not applied it / schema cache was stale.

### Issue 2 — FK violation
- `user_book_progress.book_id` correctly references `public.resources(id)` (unified catalog; books are `resources.type='BOOK'`).
- The Books UI includes local/static catalogs:
  - `FREE_PDF_BOOKS` (`res-pdf-*`) — present in repo seed (`supabase/seed.sql` / `books_seed.sql`) when seed is applied.
  - `OPEN_PDF_BOOKS` (`open-pdf-*`, 500 items) — local catalog records not previously inserted into `public.resources`/`book_details`.
- Saving progress for an `open-pdf-*` ID (or any ID missing from `public.resources`) correctly triggered FK rejection because the referenced resource row did not exist.

## Fixes applied

### 1) Book progress table/schema cache repair (idempotent)
- `supabase/migrations/202612250003_ensure_book_progress_schema.sql`
  - ensures `public.user_book_progress` exists
  - PK `(user_id, book_id)` prevents duplicates
  - FKs to `auth.users(id)` and `public.resources(id)` (kept)
  - status check, index, RLS owner-only policy, grants
  - `NOTIFY pgrst, 'reload schema';`

### 2) OPEN_PDF_BOOKS catalog sync into unified resources (idempotent)
- `supabase/migrations/202612250004_sync_open_pdf_books.sql` (generated from `src/data/openPdfBooks.ts`)
  - inserts missing `book_categories` row `open-programming-books` (if missing)
  - inserts 500 OPEN_PDF_BOOKS into `public.resources` as `type='BOOK'`, `status='published'`
  - inserts matching rows into `public.book_details`
  - uses `ON CONFLICT (id) DO NOTHING` (no duplicates)
  - preserves existing records; no dynamic inserts on user actions
  - `NOTIFY pgrst, 'reload schema';`
- Generator script: `scripts/generate-open-pdf-seed.mjs`

### 3) Frontend safety/mapping
- Book IDs remain stable and consistent (`open-pdf-*` now maps to same DB resource IDs created by migration; `res-pdf-*` already map to seeded resources).
- `src/lib/backend.ts`: session-validated save, normalized errors, actionable missing-schema message.
- `src/app/App.tsx` + `src/utils/storage.ts`: local progress cache/merge; if a signed-in save hits FK for an unsynced catalog ID, app keeps local status and shows a clear info message (no invalid request loop, no FK/RLS weakening).

## Security checks

- `user_book_progress` RLS enabled, owner-only (`auth.uid() = user_id`).
- FK to `public.resources(id)` preserved.
- No service-role key exposed.
- No fake/dynamic resource inserts on status change.

## Verification performed (local)

- `npx tsc --noEmit` — PASS
- `npm test` — PASS (19/19)
- Migration generation confirmed: 500 OPEN_PDF rows.

## Live Supabase verification required (NOT completed)

I could not test actual Supabase writes/reads (no live Supabase credentials/access). **Do not report success until these pass on the target Supabase project after applying migrations:**

1. Apply `supabase/migrations/202612250003_ensure_book_progress_schema.sql`
2. Apply `supabase/migrations/202612250004_sync_open_pdf_books.sql`
3. Confirm catalog/seed exists for `res-pdf-*` resources (or apply `supabase/setup.sql` for full setup)
4. Test DB-backed book: currently reading → completed → unread → refresh → logout/login persists
5. Test FREE_PDF_BOOK status change + persistence
6. Test OPEN_PDF_BOOK status change + persistence
7. Test with a second account (isolation, no cross-user access)

## Files changed

- `supabase/migrations/202612250003_ensure_book_progress_schema.sql`
- `supabase/migrations/202612250004_sync_open_pdf_books.sql`
- `scripts/generate-open-pdf-seed.mjs`
- `supabase/setup.sql`
- `src/lib/backend.ts`
- `src/app/App.tsx`
- `src/utils/storage.ts`
- `docs/BOOK_PROGRESS_FIX_REPORT.md`
