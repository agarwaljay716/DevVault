# Book Progress Fix Report

**Date:** 2026-12-25  
**Issues reported:**
1. `Could not save book status. Could not find the table 'public.user_book_progress' in the schema cache.`
2. `insert or update on table "user_book_progress" violates foreign key constraint "user_book_progress_book_id_fkey"` (`Key is not present in table "resources"`)

## Actual root cause

### Issue 1 — missing table / schema cache
- The table is defined in repo migration `supabase/migrations/202612240001_phase1_learning_progress.sql`.
- The frontend uses the correct table/columns (`public.user_book_progress`: `user_id`, `book_id`, `status`, `updated_at`).
- The Supabase/PostgREST error means the target Supabase project had not applied that migration (or schema cache was stale).

### Issue 2 — FK violation (`user_book_progress_book_id_fkey`)
- `user_book_progress.book_id` correctly references `public.resources(id)` (books are unified into `public.resources` with `type='BOOK'` by Phase 1 migration `202612230001_phase1_data_model.sql`).
- DEVVAULT also renders local static catalog books that are **not DB rows** in `public.resources`:
  - `FREE_PDF_BOOKS` use `res-pdf-*` IDs (present in seed/resources when seeded)
  - `OPEN_PDF_BOOKS` use `open-pdf-*` IDs (local-only external catalog records; not present in `public.resources`)
- When a user changes reading status for a local-only book ID that does not exist in `public.resources`, the FK constraint correctly rejects the insert/update. This is an ID/source mismatch (local-only catalog ID vs DB resource FK), not a broken FK.

## Fixes applied (safe)

### Database (version-controlled, idempotent)
- Added `supabase/migrations/202612250003_ensure_book_progress_schema.sql`
  - creates/ensures `public.user_book_progress` table
  - PK `(user_id, book_id)` prevents duplicates
  - FKs: `user_id -> auth.users(id)`, `book_id -> public.resources(id)` (correct for unified DB book resources)
  - status check (`NOT_STARTED`, `CURRENTLY_READING`, `COMPLETED`)
  - index `(user_id, status)`
  - RLS enabled + owner-only policy (`auth.uid() = user_id`)
  - grants to `authenticated`
  - `NOTIFY pgrst, 'reload schema';`
- Regenerated `supabase/setup.sql` to include the migration.

### Frontend (minimal)
- `src/lib/backend.ts`
  - normalized Supabase errors (real message/code preserved)
  - `setBookProgress()` validates session and uses authenticated session user for RLS-safe upsert
  - missing schema-cache/table case returns an actionable message
- `src/app/App.tsx` / `src/utils/storage.ts`
  - book progress is cached locally (browser) for resilience
  - for signed-in users, DB progress is loaded and merged
  - if DB save fails with FK `23503` for a local-only catalog book (not present in `public.resources`), the status is kept locally and the UI shows a clear info message (no fake DB rows inserted, FK/RLS unchanged)

## Why the FK was kept
The FK to `public.resources(id)` is the correct relationship for DB-backed book records in DEVVAULT's unified catalog. It was **not disabled**. The fix handles local-only catalog IDs safely without inserting fake resource records.

## How to apply in Supabase

Run in Supabase SQL Editor (target project):

```sql
-- supabase/migrations/202612250003_ensure_book_progress_schema.sql
```

(Or run the full migration file contents.)

Then verify:

```sql
select to_regclass('public.user_book_progress') as table_name;
notify pgrst, 'reload schema';
```

Also ensure the resource/book catalog migrations/seeds were applied so DB-backed books exist in `public.resources` (e.g. `supabase/seed.sql` / setup flow).

## Tests performed

- `npx tsc --noEmit` — PASS
- `npm test` — PASS (19/19)
- Static verification: FK target is `public.resources(id)` (correct for unified book resources); frontend now handles local-only catalog IDs without FK error.

## Live tests NOT performed (blocked)

No live Supabase credentials/access in this environment, so I could not execute:
- real DB migration application on the target project
- real authenticated book-status save/refresh/re-login persistence
- second-account isolation test

Run these after applying migrations:
1. Mark a DB-backed book as currently reading.
2. Change to completed.
3. Change back to unread/not started.
4. Refresh page.
5. Log out/log back in.
6. Verify status persists.
7. Test with a second account (no cross-user access).

## Files changed

- `supabase/migrations/202612250003_ensure_book_progress_schema.sql` (new)
- `supabase/setup.sql` (regenerated)
- `src/lib/backend.ts`
- `src/app/App.tsx`
- `src/utils/storage.ts`
- `docs/BOOK_PROGRESS_FIX_REPORT.md`
