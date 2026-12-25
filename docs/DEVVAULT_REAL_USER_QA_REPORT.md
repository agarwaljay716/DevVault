# DEVVAULT Real-User QA Report

Date: 2026-12-26
Project: `E:\DEVAULT`
Live URL (reference): https://dev-vault-black-five.vercel.app/
Local test target: `http://localhost:3010` (Next.js dev server, production build also passed)

## Scope / method (actual)
- Code + route inventory from source (`src/app`, `src/features`, `src/app/api`).
- Real browser smoke/navigation checks via headless Edge CDP (DOM/console/network/overflow checks) on local dev server.
- Existing automated tests executed (`node --test tests`, 19/19 pass).
- Build/type validation executed (`npm run build` PASS, `npx tsc --noEmit` PASS).
- No Playwright installed in project (`package.json` has no Playwright dependency/scripts).

## Environment / evidence
- Browser: Headless Edge `Edg/159.0.4402.78` (CDP).
- Viewport used for smoke: 1366x900 (plus prior navbar measurements at 1024-1920 in navbar repair pass).
- Test data: none created in Supabase/production. No real user/admin credentials used.

## Feature inventory (discovered)
### Public / main pages
- Home (`/`) with hero, categories, resource explorer, books, roadmaps, toolkit showcase, footer.
- Dynamic detail pages: `/resources/[id]`, `/roadmaps/[id]`, `/projects/[id]`, `/showcase/[slug]`, `/u/[id]`.

### Authenticated/personal workspace pages (Phase2Shell)
- `/dashboard` (personal dashboard)
- `/collections`
- `/projects` (Project Hub)
- `/showcase`, `/showcase/new`
- `/career/dsa` (DSA tracker)
- `/career/interview`
- `/career/resume`
- `/career/opportunities`
- `/discussions`
- `/profile`

### Admin pages
- `/admin/moderation`
- `/admin/opportunities`

### API routes
- `/api/resources` (GET/POST/PATCH/DELETE handlers in code)
- `/api/feed`
- `/api/export`
- `/api/flags`
- `/api/admin/*` (resources/flags/moderation/opportunities/projects)
- `/api/community/*` (comments/likes/reports)
- `/api/teams/resources`

### Cross-cutting UI features
- Global top nav (home `Navbar`, workspace `Phase2Shell`)
- Theme toggle (light/dark/system)
- Search modal (Ctrl/Cmd+K)
- Bookmarks/saved resources (local + signed-in behavior in code)
- Auth modal (sign in/sign up/Google OAuth trigger)
- Mobile nav/menu

## Route smoke results (real browser, local dev)
| Route | Result | Evidence/notes |
|---|---|---|
| `/` | PASS (smoke) | Title OK, h1 present, no bad responses, no broken imgs, overflow -8px (no horizontal scroll). |
| `/dashboard` | PASS (smoke) | Loads, h1 "Your personal dashboard", no console/network errors detected. |
| `/collections` | PASS (smoke) | Loads, h1 "Your collections". |
| `/projects` | PASS (smoke) | Loads, h1 "Project Hub". |
| `/showcase` | PASS (smoke) | Loads, h1 "Project Showcase". |
| `/career/dsa` | PASS (smoke) | Loads, h1 "DSA Tracker". |
| `/career/interview` | PASS (smoke) | Loads, h1 "Interview Prep". |
| `/career/resume` | PASS (smoke) | Loads, h1 "Resume Builder". |
| `/career/opportunities` | PASS (smoke) | Loads, h1 "Opportunity Board". |
| `/discussions` | PASS (smoke) | Loads, h1 "Discussions". |
| `/profile` | PASS (smoke) | Loads, sign-in prompt shown ("Sign in to manage your profile"). |
| `/admin/moderation` | PASS (smoke, limited) | Page returns 200 shell; UI shows sign-in shell (no admin data confirmed exposed). API admin routes return 401 unauthenticated. |
| `/admin/opportunities` | PASS (smoke, limited) | Page returns 200 shell; admin API protected (401 unauthenticated). |
| `/resources` (no id) | EXPECTED 404 | No list route exists by design in app tree; only `/resources/[id]`. No internal nav link to `/resources` found. |
| `/roadmaps` (no id) | EXPECTED 404 | No list route exists by design; only `/roadmaps/[id]`. |
| `/resources/[id]`, `/roadmaps/[id]`, `/projects/[id]`, `/showcase/[slug]`, `/u/[id]` | NOT TESTED (no known IDs in this audit run) | Dynamic routes exist; require valid IDs/data. |

## User journey results
| Journey | Result | Notes |
|---|---|---|
| First-time visitor (home load, nav render, scroll/overflow check) | PASS (partial) | Home loaded in real browser; no horizontal overflow; no broken images; nav present. |
| Navigation dropdown usability | PASS (code + prior DOM checks) | Dropdown hover-gap/close-delay fix applied in both nav components; prior navbar DOM checks showed no overlap/overflow on key routes/widths. Manual pointer-feel still recommended. |
| Theme switching | NOT TESTED (interactive click in this run) | Code present in both navs; no runtime error observed on load. |
| Search modal (Ctrl/Cmd+K / click) | NOT TESTED (interactive) | Code present (`CommandSearchModal`, shortcut handler). |
| Bookmarks while logged out | NOT TESTED (interactive) | UI/code present; bookmark menu exists. |
| Registration/login/logout/session persistence | BLOCKED | No dedicated test credentials provided; did not create real accounts or use personal emails. |
| Protected route behavior (profile) | PASS (partial) | `/profile` shows sign-in prompt when unauthenticated. |
| Admin access restriction (API) | PASS | `/api/admin/resources` and `/api/admin/flags` returned 401 unauthenticated. |
| Admin access restriction (page UX) | PARTIAL / RISK | `/admin/moderation` and `/admin/opportunities` return 200 page shell (client-rendered) rather than server-side redirect; no admin data exposure confirmed. |
| Resource/resource-detail/books/download flows | NOT TESTED (interactive/end-to-end) | UI/components exist; no broken image/network errors on home smoke. External links not exhaustively clicked. |
| DSA progress / interview / career workflows | NOT TESTED (authenticated persistence) | Pages load; data persistence requires auth/Supabase test account. |
| Projects/showcase/community create/edit/delete | BLOCKED / NOT TESTED | Requires auth; no disposable test account/credentials. |
| Collections/bookmarks persistence | BLOCKED / NOT TESTED | Requires auth for full persistence. |
| Dashboard data accuracy | BLOCKED | Requires authenticated user data. |

## Confirmed bugs found/fixed during this audit
1. **BUG-001 (P2, fixed): Nested button hydration error in BooksLibrary**
   - Evidence: local dev console showed `In HTML, <button> cannot be a descendant of <button>` for `src/features/books/BooksLibrary.tsx` bookmark button nested inside card button.
   - Fix: restructured card so the bookmark/select controls are outside the clickable card button (no nested interactive button). Also cleaned garbled separator characters in that block.
   - Files: `src/features/books/BooksLibrary.tsx`
   - Validation: `npm run build` PASS, `npx tsc --noEmit` PASS, `npm test` PASS.

## Issues / risks (not fully fixed)
- **RISK-001 (P2): Admin pages return 200 shell for unauthenticated users** (`/admin/moderation`, `/admin/opportunities`). APIs are protected (401), but server-side page guard/redirect would be stronger.
- **RISK-002 (P3): Several pages use generic default title** (`DEVVAULT – Everything Developers Need. One Vault.`) instead of page-specific titles (DSA/Interview/Resume/Opportunities/Discussions/Profile/Showcase etc.). Dashboard/Collections/Projects have specific titles.
- **RISK-003 (P3): Homepage console previously showed nested-button hydration warning** (fixed in BooksLibrary). Re-test in browser console after deploy recommended.
- **RISK-004 (P2, process): No Playwright/E2E automation configured; regression coverage is limited to node unit tests + manual/CDP smoke.**

## Validation run
- `npm test` PASS (19/19)
- `npm run build` PASS
- `npx tsc --noEmit` PASS
- Lint: NOT CONFIGURED (no `lint` script)

## Not tested / blocked (explicit)
- Real signup/login/logout, OAuth, password reset, email confirmation flows (no test credentials / avoid real-email side effects).
- Authenticated CRUD for collections, projects, showcase, discussions/comments/likes/reports, profile edits, DSA progress persistence, dashboard accuracy.
- Admin moderation/resource/opportunity management workflows (no admin credentials).
- External link destination correctness exhaustively (many outbound links; not fully clicked).
- Mobile/touch real-device testing (only headless viewport emulation used in prior checks).
- Supabase RLS policy enforcement via real user sessions (code/API checks only).
