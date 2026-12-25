# DEVVAULT Bug Tracker

Date: 2026-12-26

## BUG-001
- **Feature:** Books Library / homepage books cards
- **Severity:** P2
- **Status:** FIXED (local working tree)
- **Description:** A bookmark `<button>` was nested inside an outer clickable card `<button>` (also contained interactive select), causing invalid HTML and React hydration warning.
- **Steps to reproduce:** Open home page, scroll to books section; observe dev console / hydration warning. Code evidence: `src/features/books/BooksLibrary.tsx` bookmark button inside card button.
- **Expected:** No nested interactive controls; no hydration warning.
- **Actual:** React console reported nested `<button>` hydration error.
- **Root cause:** Card used a button wrapper while bookmark and reading-status controls inside were also interactive.
- **Fix:** Restructured card into outer div + inner clickable button + separate controls row; preserved bookmark/select behavior.
- **Files:** `src/features/books/BooksLibrary.tsx`

## BUG-002
- **Feature:** Navigation dropdown interaction (Navbar + Phase2Shell)
- **Severity:** P2
- **Status:** FIXED (pushed in prior commit `f1d7864`)
- **Description:** Dropdown menus closed too quickly when moving pointer from trigger to menu.
- **Steps to reproduce:** Hover nav group, move pointer toward menu items.
- **Expected:** Menu stays open through trigger-to-menu movement.
- **Actual:** Menu could close before reaching items due to hover gap/immediate close.
- **Root cause:** `mt-3` hover gap and immediate close on mouseleave.
- **Fix:** Added wrapper hover region, 280ms delayed close with cancel-on-reenter, internal `pt-2` bridge, kept click/outside/Escape close.
- **Files:** `src/components/layout/Navbar.tsx`, `src/components/layout/Phase2Shell.tsx`

## BUG-003
- **Feature:** Shared top navbar layout
- **Severity:** P1
- **Status:** FIXED (pushed in prior commits `adff2ca`, `cf0b819`)
- **Description:** Navbar crowded/overlapped at intermediate desktop widths; controls and nav competed in one row.
- **Steps to reproduce:** Open DSA/Interview/Dashboard at ~768-1280px widths.
- **Expected:** No overlap/overflow; nav usable.
- **Actual:** Nav items/controls collided or escaped layout.
- **Root cause:** Breakpoint mismatch and non-compact layout constraints.
- **Fix:** Rebuilt to 3-region grid (`auto minmax(0,1fr) auto`), compact single-row desktop nav at >=1024px, paired mobile/desktop visibility, compact controls.
- **Files:** `src/components/layout/Navbar.tsx`, `src/components/layout/Phase2Shell.tsx`

## RISK-001
- **Feature:** Admin page access UX
- **Severity:** P2
- **Status:** OPEN (not fixed)
- **Description:** `/admin/moderation` and `/admin/opportunities` return 200 page shells when unauthenticated; APIs correctly return 401.
- **Steps to reproduce:** Open admin URLs while signed out.
- **Expected:** Server-side redirect/deny before rendering admin workspace shell.
- **Actual:** Page shell renders (sign-in UI visible), no admin data confirmed.
- **Root cause:** Client-side auth/admin gating pattern.
- **Fix status:** Not changed (would touch auth/page behavior; needs product decision).

## RISK-002
- **Feature:** SEO/metadata
- **Severity:** P3
- **Status:** OPEN
- **Description:** Several routes use generic title metadata.
- **Steps to reproduce:** Open DSA/Interview/Resume/Opportunities/Discussions/Profile/Showcase in browser.
- **Expected:** Page-specific titles.
- **Actual:** Generic DEVVAULT title on some routes.
- **Root cause:** Missing route-level metadata in some pages.
- **Fix status:** Not fixed in this audit.

## RISK-003
- **Feature:** E2E regression coverage
- **Severity:** P2
- **Status:** OPEN
- **Description:** No Playwright/E2E test suite configured.
- **Steps to reproduce:** Inspect package.json/scripts.
- **Expected:** Automated browser regression for critical flows.
- **Actual:** Only node unit tests exist.
- **Root cause:** No E2E tooling setup.
- **Fix status:** Not added (would add dependency/tooling; not requested/approved).
