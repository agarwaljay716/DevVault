# DEVVAULT Security Audit Report (Phase 2.5)

## Method
Static code review of auth, Supabase clients, API routes, SQL migrations/RLS, and env handling. Local smoke checks for admin API auth rejection. No live Supabase role-session penetration test.

## Checks

### Authentication / authorization
- Supabase Auth used for sessions (`src/lib/supabase.ts`, `src/app/App.tsx`).
- Server admin routes use `requireAdmin()` (`src/lib/server-api.ts`), which validates bearer token and checks `is_current_user_admin` RPC.
- Admin APIs (`/api/admin/resources`, `/api/admin/projects`, `/api/admin/flags`) are server-gated.
- Smoke: unauthenticated `/api/admin/projects` and `/api/admin/resources` returned 401.

### RLS / database
- RLS enabled in migrations for user-owned tables (saved resources/progress/book progress/collections/bookmarks/recent views) and admin-managed tables.
- Policies are owner-scoped (`auth.uid() = user_id`) or admin-scoped (`private.is_admin()`).
- `user_book_progress` repair migration keeps FK to `public.resources(id)` and owner-only RLS.
- Open PDF sync migration inserts catalog data only (no user data, no RLS weakening).

### Secrets / env
- No `service_role` key usage in `src/`.
- `.env.local` not tracked; `.env.example` contains placeholders only.
- Client uses publishable/anon key.

### Input / links
- Admin project API validates IDs/slugs/lengths/enums/URLs and rate-limits.
- External links generally use `target="_blank"` with `rel="noopener noreferrer"` in reviewed UI.

## Findings
- **No critical secret exposure found in source.**
- **No RLS bypass added.**
- **Operational risk:** live Supabase project may be missing required migrations; this breaks functionality and can confuse users, but does not itself expose private data.
- **Limitation:** live cross-user RLS verification (two real users/admin) not executed.

## Recommendations
1. Apply all migrations to target Supabase project in order.
2. Run live RLS tests (user A cannot read/write user B data; non-admin cannot mutate admin tables).
3. Verify CSP/security headers in deployed environment.
4. Run dependency audit in CI (`npm audit` / managed scanner) before production release.
