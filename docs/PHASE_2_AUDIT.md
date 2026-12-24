# DEVVAULT Phase 2 — Repository & Architecture Audit

Audit date: 2026-12-24
Baseline commit: `22229c6` (`docs: add repository cleanup report`)
Scope: full repository, Supabase schema/migrations/RLS, Phase 1 features, admin permissions, reusable code, and Phase 2 readiness.

> No implementation code, schema, or configuration was modified in Stage 1. This document is the authoritative audit and implementation plan for Stages 2–6.

## 1. Existing architecture

### Stack
- **Next.js 16.5.3 App Router + Turbopack**, React 19.2, TypeScript 5 (strict, `noUnusedLocals`, `noUnusedParameters`), Tailwind CSS 3.
- **Supabase** (`@supabase/supabase-js` 2.120) for browser Auth, PostgreSQL, Row Level Security, and private Storage buckets.
- Animation/3D: Framer Motion 11, Three.js 0.170, `@react-three/fiber` 9.
- Icons: `lucide-react`. Tests: Node built-in runner (`node --test tests`), 16 tests.
- Deployment: Vercel (`vercel.json` → `"framework": "nextjs"`).

### Routing and rendering
- `src/app/page.tsx` renders `AppShell` → `src/app/App.tsx`, a large client-side orchestrator (~960 lines) that owns auth bootstrap, theme, vault state, filters, modals, and the single scrollable landing page.
- `src/app/layout.tsx` is a Server Component that reads `headers()` for CSP nonce support and imports `@/styles/index.css`.
- `src/proxy.ts` is the Next.js proxy (middleware) applying CSP and security headers; its matcher explicitly lists root public assets.
- Existing standalone App Router detail pages:
  - `src/app/resources/[id]/page.tsx` — server-rendered from `getCachedResource()` (`unstable_cache`, `revalidate: 3600`).
  - `src/app/roadmaps/[id]/page.tsx` — local `ROADMAPS` dataset with `getCachedRoadmap()` fallback.
- API Route Handlers under `src/app/api/**` use `requireRequestUser()` / `requireAdmin()` from `src/lib/server-api.ts` with the caller's bearer token and the publishable key (no service-role key anywhere).

### State and data flow
- Browser Supabase client: `src/lib/supabase.ts` (PKCE, `persistSession: true`, `detectSessionInUrl: false` because `App.tsx` handles the `code` exchange once).
- Guest state is stored locally via `src/utils/storage.ts` and `src/utils/vault.ts`; on sign-in, `syncRemoteVault()` merges guest bookmarks/stage progress into Supabase.
- Server-side public reads live in `src/lib/public-content.ts` (`unstable_cache`), and client-side Supabase queries live in `src/lib/backend.ts`.
- Theme system: `ThemeMode = 'light' | 'dark' | 'system'`, `html.dark` class, CSS custom properties in `src/styles/index.css`, monochrome palette (`#0F1115 #2A2F36 #4B5563 #9CA3AF #D1D5DB #F3F4F6`), `font-display: Space Grotesk`, `font-sans: Plus Jakarta Sans`.

## 2. Completed Phase 1 functionality (code-verified)

| Area | Implementation | Verification |
| --- | --- | --- |
| Resource catalog | `src/data/resources.ts` + remote `search_published_resources` RPC; filters by category, language, skill level, saved-only, query, sort; details modal; external links | `npm run build`, `npm test` |
| Skill-level system | Beginner/Intermediate/Advanced/All Levels badges, `profiles.skill_level`, preference-aware ordering, guest fallback | `202612230002_skill_level_preferences.sql`, `AuthBanner` |
| Books & PDFs | `src/data/freePdfBooks.ts`, `src/data/openPdfBooks.ts` (500 external open-PDF records), remote `search_published_books`, reading status (`user_book_progress`), bookmarks, book admin panel | `202612240001_phase1_learning_progress.sql`, `fetchPublishedBooks()` |
| Roadmaps | `src/data/roadmaps.ts`, `supabase/roadmaps_seed.sql`, `roadmaps`/`roadmap_stages`/`roadmap_stage_resources`, stage progress with sequential guard, per-topic progress | `set_roadmap_stage_progress()`, `set_roadmap_topic_progress()` |
| Personal vault | Guest + authenticated bookmarks (`saved_resources`), `bookmarks` security-invoker view, `saved_tags`, recent views (in-memory only), JSON/Markdown export | `src/utils/vault.ts`, `/api/export` |
| Auth | Email/password signup/signin/signout, password recovery, Google OAuth with verified same-email auto-link, GitHub OAuth handler, guest-to-account sync | `202612220002_google_auto_link.sql`, `tests/googleAuth.test.mjs`, `tests/googleAutoLinkMigration.test.mjs` |
| Admin | Allowlist + `profiles.role = 'ADMIN'` → `private.is_admin()` / `public.is_current_user_admin()`; `AdminPanel` + `BooksAdminPanel` + `/api/admin/resources`, `/api/admin/flags`, `/api/flags`, `/api/teams/resources` | `src/lib/server-api.ts`, `tests/qualityContract.test.mjs` |
| Security | CSP nonce proxy, security headers, strict RLS on user tables, upload signature validation, `safeExternalUrl`, rate limiting, no secrets in tracked files | `REPOSITORY_CLEANUP_REPORT.md`, `git grep` secret scan |

## 3. Existing database tables (all migrations inspected)

Applied in filename order from `supabase/migrations/`:

| Migration | Tables / objects |
| --- | --- |
| `202612180001_devvault_backend.sql` | `private.admin_email_allowlist`, `private.is_admin()`, `public.is_current_user_admin()`, `public.profiles`, `public.handle_new_user()`, `public.resources`, `public.saved_resources`, `public.roadmap_progress`, `devvault-resource-files` Storage bucket + policies |
| `202612190001_books_library.sql` | `public.book_categories`, `public.books`, `search_published_books`, `devvault-book-files` Storage bucket + policies |
| `202612200001_security_hardening.sql` | `public.protect_devvault_resource_fields()` trigger, narrowed public search RPCs |
| `202612220001_google_oauth_profiles.sql` | `profiles.google_id` unique index, `private.google_link_intents`, `begin_google_link`, `cancel_google_link`, `handle_google_identity` |
| `202612220002_google_auto_link.sql` | Replaces `handle_google_identity`, drops `private.google_link_intents`, revokes unconfirmed password credentials on verified Google sign-in |
| `202612230001_phase1_data_model.sql` | Enums (`user_role`, `resource_type`, `difficulty_level`, `resource_format`, `flag_reason`, `flag_status`, `team_role`), `profiles.role`, `public.users` safe view, `book_details`, `resource_aliases`, `canonicalize_bookmark_resource()`, 8-arg `search_published_resources`, `bookmarks` view, `touch_updated_at()`, `roadmaps`, `roadmap_stages`, `roadmap_stage_resources`, `set_roadmap_stage_progress()`, `flags`, `saved_tags`, `roadmap_views`, `teams`, `team_members`, `team_resources`, `private.is_team_member()`, `private.is_team_owner()`, `handle_new_team()` |
| `202612230002_skill_level_preferences.sql` | `profiles.skill_level` + column-level UPDATE grant |
| `202612240001_phase1_learning_progress.sql` | `user_book_progress`, `user_roadmap_topic_progress`, `set_roadmap_topic_progress()` |

Live PostgREST check with the public publishable key (no privileged access): `public.resources` returns 200, `public.saved_resources` returns 401 (RLS/grant enforced for `anon`), `public.collections` and `public.projects` do not exist yet. `supabase/setup.sql` is generated from migrations + seeds via `scripts/create-supabase-setup.mjs`.

## 4. Existing authentication and authorization

- **Identity**: Supabase Auth (`auth.users`), email/password + Google OAuth (auto-link verified same-email identities) + GitHub OAuth handler.
- **Profile**: trigger-maintained `public.profiles` row; user can update only `display_name`, `focus_role`, `avatar_color` (and `skill_level` after 202612230002). `role` is server-controlled.
- **Admin check**: `private.is_admin()` is `security definer`, `set search_path = ''`, checks `profiles.role = 'ADMIN'` or a confirmed email in `private.admin_email_allowlist`. Exposed via `public.is_current_user_admin()` to `authenticated`.
- **API**: `requireRequestUser()` verifies the bearer token via `client.auth.getUser()`; `requireAdmin()` additionally calls `is_current_user_admin`. Mutations use the caller's JWT so RLS is always enforced.
- **RLS pattern**: `(select auth.uid()) = user_id` for user-owned tables; `using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)`; admin policies call `(select private.is_admin())`; `security definer` RPCs always set `search_path = ''` and check `auth.uid()`.

## 5. Reusable components, hooks, services, and utilities

| Asset | Reuse for Phase 2 |
| --- | --- |
| `src/styles/index.css` tokens, `tailwind.config.js` palette, `.theme-control`, `.admin-panel` | All new pages/panels inherit monochrome light/dark identity without redesign |
| `src/components/layout/Navbar.tsx`, `MobileNav.tsx`, `Footer.tsx` | Add Dashboard / Collections / Projects navigation while preserving theme, search, saved drawer, admin, and auth controls |
| `src/components/common/ToastStack.tsx`, `CommandSearchModal.tsx`, `SavedDrawer.tsx`, `OdometerNumber.tsx` | Toast notifications, global search, saved-vault drawer, numeric stat presentation |
| `src/components/motion/Reveal.tsx`, `Magnetic.tsx`, `TiltCard.tsx` | Restrained reveal/hover motion only where consistent with existing sections |
| `src/features/resources/ResourceExplorer.tsx`, `ResourceModal.tsx`, `BooksLibrary.tsx`, `RoadmapSection.tsx` | Reference patterns for search/filter/sort/pagination, cards, loading and empty states |
| `src/features/admin/AdminPanel.tsx`, `BooksAdminPanel.tsx` | Tabbed admin panel pattern to extend with a Projects management tab |
| `src/lib/supabase.ts`, `src/lib/backend.ts`, `src/lib/server-api.ts`, `src/lib/public-content.ts` | Browser client, typed query helpers, auth/rate limit middleware, cached public content |
| `src/utils/security.ts` (`normalizeText`, `safeExternalUrl`, `enforceRateLimit`) | Server/client input validation and safe external link checks |
| `src/utils/vault.ts`, `src/utils/storage.ts` | Guest fallback and local recent-view handling |
| `src/types/devvault.ts` | Shared domain types; add Phase 2 types there or colocate in feature modules |

## 6. Problems and gaps that must be addressed

1. **No personal dashboard** — authenticated users have no consolidated view of their real progress, bookmarks, collections, reading status, or saved projects.
2. **No collections system** — there are no `collections` / `collection_items` tables, RLS policies, API/query helpers, or dedicated UI.
3. **No Project Hub** — no `projects`, `project_categories`, `project_technologies`, `project_bookmarks` tables, admin management, search/filter UI, or project detail pages.
4. **"Collections" navigation anchor collision** — `Navbar`'s Collections link and `HeroSection`'s "Discover Collections" button both scroll to `#collections`, which currently belongs to the marketing `ToolkitShowcase` (`src/features/resources/ToolkitShowcase.tsx`). Phase 2 needs a dedicated `/collections` route; existing marketing anchor must keep working via its own id or updated link so nothing regresses.
5. **Recently viewed data is not durable** — `recentlyViewedIds` in `App.tsx` is in-memory only and covers resources only. Dashboard "Recently viewed resources, books, projects" must use actual authenticated user data, requiring a user-scoped recent-views table with RLS (and no fabricated fallback items).
6. **No server-side project admin surface** — admin CRUD/publish/unpublish and category/technology metadata management need an `requireAdmin()` Route Handler and strict RLS, never frontend-only gating.
7. **Real statistics only** — dashboard counters must be computed from authenticated rows: `saved_resources`, `user_book_progress`, `roadmap_progress`, `user_roadmap_topic_progress`, `collections`, `project_bookmarks`. Empty states must show zero, never placeholder numbers.
8. **Documentation gaps** — no `docs/DATABASE_SCHEMA.md` or `docs/SECURITY.md`; README lacks Phase 2 feature documentation.
9. **No browser session helper for server components** — auth state currently lives in the browser client. New user-specific pages should be client components reading `supabase.auth.getSession()` with RLS protection, while public project detail pages can use cached public reads like `/resources/[id]`.

## 7. Phase 2 implementation plan

### Stage 2 — Database design, migrations, and RLS
Create additive, version-controlled migration(s) in `supabase/migrations/` (never modifying existing migrations):
- `202612250001_phase2_collections.sql`:
  - `public.collections` (`id uuid`, `user_id uuid` FK `auth.users` cascade, `name`, `description`, `created_at`, `updated_at`; unique `(user_id, lower(btrim(name)))`, name length checks).
  - `public.collection_items` (`collection_id uuid` FK `collections` cascade, `item_type text check in ('RESOURCE','BOOK')`, `item_id text`, `created_at`; primary key `(collection_id, item_type, item_id)` to prevent duplicates; FK checks to `public.resources` for both types since Phase 1 unified books into `resources`).
  - Strict `for all to authenticated` RLS on both tables: `collection_id in (select id from public.collections where user_id = (select auth.uid()))` for items, plus `with check` on inserts; column-level grants; `touch_updated_at()` trigger.
  - `public.add_collection_item(...)` / RPC or direct access with RLS verifying target resource is published and owned collection.
- `202612250002_phase2_projects.sql`:
  - `public.project_categories` (`slug text pk`, `name`, `description`, `sort_order`, `is_active`).
  - `public.project_technologies` (`slug text pk`, `name`, `sort_order`, `is_active`) — metadata managed by admins.
  - `public.projects` (`id text pk`, `slug`, `title`, `short_description`, `problem_statement`, `objectives text[]`, `difficulty public.difficulty_level`, `required_skills text[]`, `technology_slugs text[]`, `prerequisites text[]`, `core_features text[]`, `advanced_features text[]`, `implementation_steps jsonb`, `milestones jsonb`, `learning_outcomes text[]`, `related_resource_ids text[]`, `related_book_ids text[]`, `github_url text` nullable with strict `https://github.com/<owner>/<repo>` check, `is_published boolean`, `created_by`, `created_at`, `updated_at`; appropriate indexes incl. trigram/tsvector search).
  - `public.project_bookmarks` (`user_id uuid`, `project_id text` FK `projects` cascade, `created_at`, primary key `(user_id, project_id)`, user-owned RLS and published-project insert check).
  - `public.user_recent_views` (`user_id uuid`, `item_type text check in ('RESOURCE','BOOK','PROJECT')`, `item_id text`, `viewed_at timestamptz`, primary key `(user_id, item_type, item_id)`; user-owned RLS; upsert helper RPC `public.record_recent_view(...)` validating item exists and is visible to the user).
  - Admin-only RLS for `projects`, `project_categories`, `project_technologies` (`select published or admin`, `insert/update/delete admin only`).
- `supabase/projects_seed.sql`: curated project ideas across all 12 categories and 3 difficulties with complete detail fields; **no fake GitHub repository URLs** (`github_url = null` unless a verified real repository is confirmed; none invented here).
- Update `scripts/create-supabase-setup.mjs` to append `projects_seed.sql`, then run it to regenerate `supabase/setup.sql` (additive, deterministic).

### Stage 3 — Personal Developer Dashboard
- New route `src/app/dashboard/page.tsx` + `src/features/dashboard/Dashboard.tsx` (and small presentational subcomponents in the same feature folder), client-side auth session with RLS queries.
- Data fetched via focused queries in `src/lib/backend.ts` (or `src/lib/dashboard.ts`): profile, saved resources/books, reading status, stage + topic progress, recent views, collections, project bookmarks.
- Sections: Welcome (greeting, profile, current date, quick shortcuts), Learning progress (active roadmaps with completion %, completed/remaining topics, Continue Learning action, progress bars), Saved resources (recent bookmarks and books with direct links), Recently viewed (resources, books, projects, most recent first), Activity overview (real totals only).
- Loading skeletons, empty states for new users, error state with retry, responsive grid, theme parity.

### Stage 4 — Collections System
- New route `src/app/collections/page.tsx` + `src/features/collections/CollectionsPage.tsx` + dialog components.
- CRUD for collections (name/description, edit, delete with confirmation), add/remove resources and books, view items in a collection, search and sort collections, duplicate prevention via unique PK + friendly error handling.
- Data helpers in `src/lib/backend.ts` (or `src/lib/collections.ts`); all operations use RLS-protected user session; no cross-user access.
- Wire navbar "Collections" link to `/collections`; update `ToolkitShowcase` section id to avoid anchor collision and keep "Discover Collections" working (scroll to a distinct `#showcase` or point to the new page as appropriate without removing existing marketing content).

### Stage 5 — Project Hub
- New routes `src/app/projects/page.tsx` (discovery), `src/app/projects/[id]/page.tsx` (details, cached public read like `/resources/[id]`), and admin management tab in `AdminPanel` + protected `/api/admin/projects` Route Handler (GET/POST/PATCH/DELETE, `requireAdmin`, input validation, rate limiting where appropriate).
- Discovery: search by title, category/difficulty/technology filters, sorting, responsive cards, bookmark toggle for signed-in users.
- Details page renders all 16 required fields where data exists, related DEVVAULT resources/books linking to `/resources/[id]` or `/#explorer`, and GitHub link only when `github_url` is non-null.
- Admin: create/edit/delete/publish/unpublish projects, manage categories and technologies metadata; RLS + `requireAdmin` enforcement.

### Stage 6 — Testing, security verification, responsive polish, documentation
- `npm test` (existing 16 + new contract tests for Phase 2 migrations, RLS presence, API auth guards, and no fake GitHub URLs), `npm run build`, `git diff --check`, import verification, secret scan.
- Production server smoke test for `/dashboard`, `/collections`, `/projects`, `/projects/[id]`, `/api/admin/projects` (401/403 as expected), `/api/resources`, existing Phase 1 routes.
- Static SQL/RLS review and live anon PostgREST checks (where tables exist); document that live authenticated multi-user RLS verification requires applying migrations in Supabase Dashboard with real test users.
- Create `docs/PHASE_2_IMPLEMENTATION.md`, `docs/DATABASE_SCHEMA.md`, `docs/SECURITY.md`, update `README.md`, maintain `docs/PHASE_2_PROGRESS.md` checkpoint.
- **No commit or push without explicit user approval** (strict execution rule 11). **No automatic deployment.**

## 8. Deliverables checklist (Stage 1 complete)

- [x] `docs/PHASE_2_AUDIT.md` created before any implementation changes.
- [x] Architecture, Phase 1 features, tables, auth/authorization, reusable assets, problems, and plan documented.
- [ ] Stage 2: migrations + RLS + project seed.
- [ ] Stage 3: Personal Developer Dashboard.
- [ ] Stage 4: Collections System.
- [ ] Stage 5: Project Hub.
- [ ] Stage 6: Testing, security verification, documentation.
