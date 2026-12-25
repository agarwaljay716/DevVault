# DEVVAULT Phase 3 — Stage 1 Audit & Architecture Plan

**Date:** 2026-12-25  
**Status:** Stage 1 only (audit + implementation plan). No database changes or feature development performed.  
**Constraint:** Preserve Phase 1/2/2.5 behavior; do not rebuild; no secrets/RLS weakening/fake data.

## 1. Audit summary (what exists today)

### Stack / architecture (actual)
- **Framework:** Next.js 16 App Router (Turbopack), React 19, TypeScript (strict), Tailwind + custom CSS tokens.  
  > Note: prompt mentioned React/Vite; the repository is actually Next.js App Router (kept as-is).
- **Backend:** Supabase (Auth, Postgres, RLS, Storage) via publishable/anon key + user JWT. No service-role key in frontend.
- **Server routes:** Next.js Route Handlers under `src/app/api/*` for admin/resources/flags/export/feed/teams and admin projects.
- **Main UI shape:** `src/app/page.tsx` renders `AppShell` + large client orchestrator `src/app/App.tsx` (home, explorer, books, roadmaps, auth, saved drawer, admin modal). Phase 2 uses separate routes with `Phase2Shell` (`/dashboard`, `/collections`, `/projects`, `/projects/[id]`).
- **Auth:** Email/password, Google/GitHub OAuth, password reset, session bootstrap + `onAuthStateChange`. Admin via `profiles.role='ADMIN'` / allowlist + `private.is_admin()` / `is_current_user_admin()` RPC and `requireAdmin()` server guard.
- **Design system:** Monochrome/light-dark tokens, Space Grotesk/Plus Jakarta Sans, reusable cards/modals/toasts/skeleton patterns, Framer Motion/Three.js hero (existing).

### Implemented features (preserve)
- **Phase 1:** Resource explorer (search/filter/sort/save/detail/external links), books library (search/filter/bookmark/reading status), interactive roadmaps (stages/topics/progress), admin dashboard/resource management.
- **Phase 2:** Personal dashboard (real user stats/progress/recent views), collections CRUD + item management, project hub (search/filter/detail/bookmarks) + admin project API/panel.
- **Phase 2.5:** error normalization, book progress schema-cache/FK-safe handling, topic progress resilience, security/docs/test hardening.

### Data model (existing, relevant)
- Identity/profile: `profiles`, `users` view, admin allowlist/functions.
- Catalog: `resources`, `book_categories`, `book_details`, `roadmap_*`, `resource_aliases`.
- User state: `saved_resources` (bookmarks), `roadmap_progress`, `user_book_progress`, `user_roadmap_topic_progress`, `saved_tags`, `user_recent_views`.
- Phase 2: `collections`, `collection_items`, `project_categories/technologies/projects/project_bookmarks`.
- Other: `flags`, `teams/team_members/team_resources` (present; limited UI exposure).
- RLS: enabled broadly on user-owned/admin-managed tables; owner/admin policies in migrations.

### Gaps vs Phase 3 request
- No AI assistant/project generator/skill-gap analyzer/recommendation backend or UI.
- No developer public profiles (beyond minimal profile fields).
- No project showcase/community posts/likes/comments/discussions/moderation/reporting.
- No DSA tracker, interview prep, resume builder, opportunity board.
- No AI usage logging/saved generations tables.
- Navigation is flat and cannot fit Phase 3 without grouping.
- Existing dashboard lacks Phase 3 modules.

## 2. Key constraints / risks

- **Scope risk:** Phase 3 is product-sized; must be staged and resumable.
- **Security risk:** AI keys, public profiles, comments, uploads, and moderation require strict server-side controls/RLS.
- **Data integrity:** book progress FK/ID mapping is sensitive; do not regress.
- **Cost risk:** AI calls must be server-side, rate-limited, cached where appropriate, and optional when unconfigured.
- **Truthfulness:** no fake opportunities/links/repos/career claims; AI outputs labeled as guidance.
- **Architecture risk:** `App.tsx` is already large; new features should be isolated routes/features/libs.

## 3. Phase 3 architecture decisions

### Frontend
- Use **new App Router routes** for Phase 3 modules (not more monolith in `App.tsx`).
- Reuse `Phase2Shell` pattern as a shared authenticated/app shell (extend/generalize carefully without breaking existing pages).
- Keep styling tokens/components; add small reusable primitives only when needed.
- Use server routes for AI/moderation/admin actions; client reads/writes only where RLS-safe.

### Backend / AI
- Add `src/app/api/ai/*` Route Handlers (server-side) with modular provider adapter:
  - `AIProvider` interface (`generateStructured`, etc.)
  - default provider via env (`AI_PROVIDER`, provider key/model vars)
  - no frontend key exposure; clear “AI not configured” response.
- AI responses must be structured JSON (validated) and include `disclaimer`/confidence notes.
- Persist only useful artifacts: saved generations, recommendations dismissals, usage logs (minimal metadata), not full private prompts unless needed.
- Rate limit per user/IP and cap tokens/output size.

### Data
- Additive migrations only.
- Reuse existing `profiles`, `resources`, `projects`, `roadmaps`, `collections`, `user_*_progress` tables.
- New tables only for missing capabilities; strict RLS + indexes + FKs + unique constraints.

### Navigation
- Evolve Navbar to grouped sections (desktop dropdowns / mobile accordion) while keeping existing links reachable:
  - **Learn:** Resources, Books, Roadmaps, AI Learning Assistant
  - **Build:** Project Hub, AI Project Generator, Project Showcase, Collections
  - **Career:** Skill Gap Analyzer, DSA Tracker, Interview Prep, Resume Builder, Opportunities
  - **Community:** Explore Developers, Community Projects, Discussions
  - **Admin:** existing admin + moderation/opportunity management

## 4. Proposed data model (additive)

> Final names/columns to be confirmed during Stage 2 after schema inspection.

- `developer_profiles` (user_id PK/FK profiles/auth.users, bio, skills[], interests[], goals, github_url, portfolio_url, visibility JSON/flags, avatar fields reuse profile where possible)
- `showcase_projects` (owner user_id, title, description, problem, tech[], difficulty, category, repo/demo urls, screenshots, features/outcomes, published/moderation status)
- `project_likes` (unique user_id+project_id)
- `project_comments` (project_id, user_id, body, edited_at, moderation fields)
- `project_reports` (reporter, target_type/id, reason, details, status)
- `discussion_threads` / `discussion_comments` (simple forum; moderation/report hooks)
- `dsa_topics` (admin/content seed) + `dsa_problem_progress` (user progress/notes/revision/status; external problem URL)
- `interview_questions` (original/admin-seeded) + `interview_attempts` (user answers/scores)
- `resume_profiles` / `resume_entries` or JSONB sections (private, owner-only) + template metadata
- `opportunity_listings` (admin-managed, verified/expiry fields)
- `ai_saved_generations` (user_id, kind, input summary, structured output JSON, related IDs)
- `ai_usage_logs` (user_id, feature, provider/model, token/cost metadata if available, created_at; minimal)

## 5. Stage plan (execution order)

### Stage 2 — Database design, migrations, RLS
- Inspect live schema assumptions in migrations.
- Add additive migrations for profiles/showcase/community/career/AI tables.
- RLS: owner-only private data; public read only explicitly public/published rows; admin moderation controls.
- No destructive changes. Update setup/migration docs.

### Stage 3 — AI Learning Assistant + AI Project Generator
- Server AI provider adapter + env/config + rate limits.
- `/api/ai/learning-assistant`, `/api/ai/project-generator`.
- UI pages with structured forms, loading/error states, save/bookmark/collection actions.
- Use existing resources/roadmaps for recommendations.

### Stage 4 — Skill Gap Analyzer + Smart Recommendations
- Skill-gap form using existing skills/goals; deterministic + AI-assisted guidance.
- Recommendation engine based on real DB records + user activity; dismissals persisted.
- Clear “guidance only” disclaimer.

### Stage 5 — Developer Profiles + Project Showcase
- Profile editor + public profile page with privacy controls.
- Showcase CRUD/publish/browse/filter/bookmark; owner-only mutations.

### Stage 6 — Community Interaction + Moderation
- Likes/comments/reports/discussions with pagination/rate limits.
- Admin moderation queue/actions.

### Stage 7 — DSA Tracker + Interview Prep
- DSA topics/problems/progress (external links only).
- Interview question bank/quizzes/attempt tracking (original content).

### Stage 8 — Resume Builder + Opportunity Board
- Private resume builder with templates/live preview/PDF export.
- Admin-managed opportunity board with verification/expiry labels.

### Stage 9 — Dashboard + Navigation integration
- Grouped nav (desktop/mobile) and dashboard cards for new modules (real data only).

### Stage 10 — Security, performance, tests, docs
- RLS/auth/input/rate-limit/upload/link audit.
- Build/lint/type/tests/smoke; Phase 1/2 regression checks.
- Phase 3 docs + progress checkpoint.

## 6. Security checklist for Phase 3
- AI keys server-side only; no `NEXT_PUBLIC` secrets.
- RLS on every new user-owned table; admin checks via `private.is_admin()`/server guard.
- Public profile view excludes email/private fields.
- Validate/sanitize URLs/text; restrict uploads (type/size/storage policies).
- Rate-limit AI, comments, reports, likes where abuse-prone.
- Moderation/reporting for public content.
- No fake external listings/repos.

## 7. Testing strategy per stage
- `npx tsc --noEmit`, `npm run build`, `npm test` after each stage.
- Route smoke via local production server.
- SQL migration static review for RLS/FK/index/constraints.
- Live Supabase manual QA checklist for auth/RLS/CRUD (when credentials available).

## 8. Stage 1 deliverable / stop point

Completed in Stage 1:
- Repository audit and architecture plan (this document).
- No schema changes, no feature code, no dependency additions.

**Next (awaiting confirmation):** Stage 2 database design/migrations/RLS only.
