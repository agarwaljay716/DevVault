# DEVVAULT Bug Fix Report (Phase 2.5)

## Scope
Stabilization/polish pass. No redesign, no rebuild, no destructive DB changes.

## Bugs found / fixed

### 1) Raw Supabase errors hidden in Project Hub data loaders (fixed)
- **Area:** Project Hub / shared Phase 2 data loader
- **Root cause:** `src/lib/projects.ts` and `src/lib/phase2-data.ts` threw raw Supabase error objects (`throw error`). UI handlers often expect `Error.message`, causing opaque failures.
- **Fix:** normalized to `throw new Error(phase2ErrorMessage(error))`.
- **Files:** `src/lib/projects.ts`, `src/lib/phase2-data.ts`
- **Test:** `npx tsc --noEmit` PASS, `npm test` PASS.

### 2) Book progress save failed with missing table/schema cache (previously fixed, documented)
- **Root cause:** `user_book_progress` migration not applied/schema cache stale on target Supabase.
- **Fix:** idempotent repair migration `supabase/migrations/202612250003_ensure_book_progress_schema.sql` + clearer frontend error.
- **Status:** code/migration ready; live Supabase application required.

### 3) Book progress save failed with FK `user_book_progress_book_id_fkey` (previously fixed, documented)
- **Root cause:** local OPEN_PDF catalog IDs (`open-pdf-*`) were not present in `public.resources`, while FK correctly references `public.resources(id)`.
- **Fix:** idempotent sync migration `supabase/migrations/202612250004_sync_open_pdf_books.sql` (499 valid rows, 1 invalid title skipped), stable IDs preserved, frontend local fallback for unsynced IDs.
- **Status:** code/migration ready; live Supabase write/read verification required.

### 4) Topic progress save errors opaque / RPC-missing fragility (previously fixed)
- **Root cause:** raw Supabase errors not normalized; save path depended on RPC presence.
- **Fix:** normalized errors + session check + safe fallback in `src/lib/backend.ts`; rollback/logging in `src/app/App.tsx`.
- **Status:** fixed in code; live Supabase verification still needed.

### 5) User-specific progress UI state leak on sign-out/session loss (previously fixed)
- **Root cause:** book/topic progress state not reset on sign-out/no-session.
- **Fix:** reset state in `src/app/App.tsx`.
- **Status:** fixed.

### 6) External link rel hardening (fixed)
- **Area:** Resource detail page
- **Root cause:** external link used `target="_blank"` with `rel="noreferrer"` only.
- **Fix:** changed to `rel="noopener noreferrer"`.
- **File:** `src/app/resources/[id]/page.tsx`
- **Test:** `npx tsc --noEmit` PASS.

## Bugs not fixed (needs live environment / product decision)
- Live Supabase migration application and end-to-end auth/DB/RLS tests not executable in this environment.
- Real browser console/mobile QA not executed.
- Guest topic/book progress persistence is limited/local by design (book progress now cached locally; topic progress is not persisted locally).
