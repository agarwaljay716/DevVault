# Book Progress Fix Report

**Date:** 2026-12-25  
**Issue:** `Could not save book status. Could not find the table 'public.user_book_progress' in the schema cache.`

## Root cause (confirmed from code/migrations)

1. **The table is already defined in the repo migration** `supabase/migrations/202612240001_phase1_learning_progress.sql` (creates `public.user_book_progress` with PK `(user_id, book_id)`, FK to `auth.users` and `public.resources`, status check, index, RLS, and owner-only policy).
2. **The frontend is already correct**: `src/lib/backend.ts` reads/writes `public.user_book_progress` with the expected columns (`user_id`, `book_id`, `status`, `updated_at`).
3. **The reported error is a Supabase/PostgREST schema-cache error.** This means one of:
   - the migration was **not applied** to the target Supabase project (most likely), or
   - it was applied but PostgREST schema cache was stale.

I could not verify the live Supabase project state because no Supabase credentials/service access are available in this environment.

## Database fix (version-controlled)

Added an idempotent repair migration:

- `supabase/migrations/202612250003_ensure_book_progress_schema.sql`

What it does (safe to run multiple times):
- `CREATE TABLE IF NOT EXISTS public.user_book_progress (...)`
- adds unique PK `(user_id, book_id)` (prevents duplicates)
- FK `user_id -> auth.users(id) ON DELETE CASCADE`
- FK `book_id -> public.resources(id) ON DELETE CASCADE`
- status check (`NOT_STARTED`, `CURRENTLY_READING`, `COMPLETED`)
- index on `(user_id, status)`
- enables RLS
- recreates owner-only policy (`using/check auth.uid() = user_id`)
- grants `select, insert, update, delete` to `authenticated`
- runs `NOTIFY pgrst, 'reload schema';`

No existing tables/data are deleted. No RLS weakened.

`supabase/setup.sql` was regenerated and includes this migration.

## Frontend fix (safe)

Updated `src/lib/backend.ts`:
- `setBookProgress()` now checks for an active session, uses the authenticated session user for the upsert (RLS-safe), normalizes Supabase errors, and returns a clear actionable message when the table is missing from schema cache.
- `getBookProgress()` already tolerates missing table during rollout and now uses normalized missing-object detection.

## Security

RLS remains enabled and owner-only:
- Read/insert/update/delete allowed only where `user_id = (select auth.uid())`.
- No public write access.
- No service-role key exposed.

## How to apply in Supabase (required)

1. Open Supabase Dashboard → your project → **SQL Editor**.
2. Run the migration SQL (recommended): paste contents of `supabase/migrations/202612250003_ensure_book_progress_schema.sql` and execute.
   - Alternatively run `supabase/migrations/202612240001_phase1_learning_progress.sql` (original) and then run `NOTIFY pgrst, 'reload schema';`
   - For a fresh/full setup, `supabase/setup.sql` includes the fix.
3. Confirm table exists:
   ```sql
   select to_regclass('public.user_book_progress') as table_name;
   ```
4. Confirm API schema cache sees it:
   ```sql
   notify pgrst, 'reload schema';
   ```
5. In the app, sign in and retry changing book status.

## Verification status

**Code/migration verification (done):**
- `npx tsc --noEmit` — PASS
- `npm test` — PASS (19/19)
- SQL migration reviewed for idempotency, FK, unique PK, RLS, grants, schema reload.

**Live Supabase verification (NOT done here):** could not apply migration or test real authenticated read/write against the target Supabase project (no credentials). The issue should be resolved after applying the migration above; if it persists, check that the app is pointed at the same Supabase project and that the migration ran without errors.

## Requested manual test checklist (after migration is applied)

1. Mark a book as currently reading.
2. Change it to completed.
3. Change it back to unread/not started.
4. Refresh the page.
5. Log out and log back in.
6. Verify status persists.
7. Test with a second account to verify data isolation.
