# DEVVAULT Test Coverage

Date: 2026-12-26

## Automated tests executed
| Suite | Command | Result | Notes |
|---|---|---:|---|
| Node unit/contract tests | `npm test` | PASS (19/19) | Covers migration contract checks, quality contracts, resource search RPC contract expectations. |
| TypeScript | `npx tsc --noEmit` | PASS |  |
| Production build | `npm run build` | PASS | Next.js 16.1.6 Turbopack build completed. |
| Lint | `npm run lint` | NOT CONFIGURED | No lint script in package.json. |

## Manual / browser smoke coverage (real browser via CDP)
| Area | Coverage | Result |
|---|---|---|
| Route load smoke (desktop 1366) | `/`, `/dashboard`, `/collections`, `/projects`, `/showcase`, `/career/dsa`, `/career/interview`, `/career/resume`, `/career/opportunities`, `/discussions`, `/profile`, `/admin/moderation`, `/admin/opportunities`, `/resources`(404 expected), `/roadmaps`(404 expected) | PASS/EXPECTED |
| Horizontal overflow/header overlap (desktop) | Key routes measured in navbar repair passes (1024-1920) including home/DSA/interview/dashboard/projects/discussions/opportunities | PASS (no overflow/header overlap detected) |
| Console/network broken-response smoke | Route loads above | PASS except expected 404s for `/resources` and `/roadmaps` list paths |
| Admin API auth guard (unauthenticated) | `/api/admin/resources`, `/api/admin/flags` | PASS (401) |

## Features covered
- Navigation/layout: home navbar, Phase2Shell navbar, dropdown structure/behavior fix, responsive desktop widths (DOM measurement).
- Page rendering: all primary static app routes loaded.
- Auth gate signals: profile sign-in prompt; admin APIs reject unauthenticated requests.
- Books UI bug: nested-button hydration issue identified and fixed.

## Not covered / blocked
- Playwright E2E flows (tool not installed).
- Real auth flows (signup/login/logout/OAuth/reset/session persistence) — no test credentials / avoid real email side effects.
- Authenticated CRUD: collections, projects, showcase create/edit/delete, comments/likes/reports, profile edits, bookmarks persistence.
- Admin workflows with authorized admin account.
- Supabase RLS validation with real user sessions.
- Full external-link crawl/click verification.
- Real mobile/touch device QA.
- Accessibility audit with screen reader / axe automation.
