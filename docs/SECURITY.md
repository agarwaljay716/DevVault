# DEVVAULT Security (Phase 2)

## Security model overview

DEVVAULT uses Supabase Auth + PostgreSQL Row Level Security (RLS) as the primary data-access control boundary. The frontend uses the Supabase publishable (anon) key only; privileged operations are constrained by RLS and admin checks.

## Authentication

- Supabase Auth handles email/password and OAuth (Google/GitHub flows present in app).
- Session is obtained client-side via Supabase SDK; server API routes verify bearer tokens with `supabase.auth.getUser(token)`.
- `getPublicUser()` maps auth user to app profile data.

## Authorization

### Admins
- Admin status is determined server-side by `public.is_current_user_admin()` / `private.is_admin()`.
- `private.is_admin()` checks: profile role is `ADMIN` OR confirmed email exists in `private.admin_email_allowlist`.
- Admin-only API routes use `requireAdmin()` (`src/lib/server-api.ts`), which verifies token and admin status before using a user-scoped Supabase client.

### Ordinary users
- Can only access/mutate their own rows in user-owned tables.
- Cannot create/update/delete/publish projects or project metadata.

## RLS policies (Phase 2 focus)

### Collections (`collections`, `collection_items`)
- RLS enabled on both tables.
- Owner-only `for all` policies (`auth.uid() = user_id`).
- `collection_items` also requires parent collection ownership in USING/WITH CHECK.
- Duplicate prevention: PK `(collection_id, item_type, item_id)` and unique collection name per user (case-insensitive).
- Validation trigger ensures items reference published catalog resources/books.

### Projects
- `project_categories` / `project_technologies`: public can select active rows; only admins can insert/update/delete.
- `projects`: public/anon/authenticated can select only published rows (admins can select all); only admins can insert/update/delete.
- `project_bookmarks`: owner-only CRUD; insert/update allowed only for published projects.
- `user_recent_views`: owner-only CRUD.
- `record_recent_view` RPC is `security definer` with fixed `search_path`, requires auth, validates visible target before upsert.

## Input validation

- Admin project API (`src/app/api/admin/projects/route.ts`) validates:
  - entity type
  - string lengths / slug formats
  - difficulty enum
  - array bounds
  - implementation steps/milestones JSON shape
  - GitHub URL format (`https://github.com/<owner>/<repo>` only); invalid/non-matching URLs rejected
- DB constraints/checks reinforce validation (slug regexes, difficulty enum, GitHub URL regex, JSONB array checks).
- Collection name/description constraints enforced in DB and UI.

## Secrets and keys

- No Supabase service-role key is used in frontend code.
- Client uses publishable/anon key (`NEXT_PUBLIC_SUPABASE_*` / publishable key env).
- `.env.local` is not committed; `.env.example` contains placeholders.

## Data integrity / safety

- Additive migrations only; no destructive Phase 1 schema changes.
- Foreign keys use cascade where appropriate for user-owned data.
- Triggers maintain `updated_at`.
- Project seed contains no fabricated GitHub repository links.

## Security verification performed (this pass)

- Static review of Phase 2 migrations/RLS policies and admin API guards.
- `npm run test` passed, including contracts checking:
  - collections owner-only RLS / duplicate prevention
  - projects admin control / bookmark ownership / recent view RPC
  - no fake GitHub URLs in project seed
- `npm run build` and `npx tsc --noEmit` passed.

## Recommended live verification (Supabase project)

Run after applying migrations on the target Supabase project:
- Confirm anon cannot read `collections`, `collection_items`, `project_bookmarks`, `user_recent_views`.
- Confirm authenticated user A cannot read/write user B collection/bookmark/recent views.
- Confirm non-admin cannot insert/update/delete `projects`, `project_categories`, `project_technologies`.
- Confirm admin can manage projects and metadata.
- Confirm `record_recent_view` rejects invalid/non-visible targets.
