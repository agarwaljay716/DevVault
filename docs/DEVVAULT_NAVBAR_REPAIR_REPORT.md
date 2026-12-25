# DEVVAULT Navbar Repair Report

Date: 2026-12-26
Scope: Shared top navigation only (Phase2Shell + Navbar). No unrelated homepage/layout redesign.

## 1) Root cause
- **Phase2Shell (used by dashboard/collections/projects/showcase/career/DSA/interview/resume/opportunities/discussions/profile):** desktop nav was rendered as a flat row of many items and then as grouped dropdowns, but it was still shown from `md` (`768px`) upward (`md:flex`) while the secondary mobile scroll nav was hidden at `md` (`md:hidden`). This left a 768–1023px gap where the desktop nav could crowd/overflow.
- **Navbar (home):** desktop nav also switched on at `md` while hamburger/mobile menu switched off at `md`, creating the same 768–1023px no-hamburger/no-room risk.
- **Contributing factor:** fixed search width on home navbar could crowd smaller desktop widths.

## 2) Components/files modified
- `src/components/layout/Phase2Shell.tsx`
- `src/components/layout/Navbar.tsx`
- `docs/DEVVAULT_NAVBAR_REPAIR_REPORT.md`

## 3) Old layout failure
- 768–1023px: desktop nav shown, mobile fallback hidden -> header crowding/overflow risk.
- Phase2Shell had many destinations; flat nav caused overflow (previously fixed by grouping), but breakpoint was still unsafe.

## 4) New layout architecture
- **Phase2Shell header (3 regions):**
  - Left: logo/brand (shrink-safe).
  - Center: grouped desktop nav (`lg:flex` only) with compact groups (Workspace/Build/Career/Community) + Explore.
  - Right: theme/admin/auth controls (shrink-safe).
- **Below `lg`:** desktop grouped nav hidden; mobile workspace nav bar shown (`lg:hidden`, horizontal scroll, all destinations preserved).
- **Navbar:** desktop grouped nav shown only `lg:flex`; hamburger/mobile menu shown `lg:hidden`; auth/user desktop block shown `lg:flex`.
- Dropdowns remain absolute-positioned (do not expand header), with outside-click and Escape close.

## 5) Responsive behavior
- `>=1024px (lg)`: desktop grouped nav visible.
- `<1024px`: desktop nav hidden; mobile navigation pattern visible (hamburger menu on home navbar; scroll workspace nav on Phase2Shell pages).
- Search control width reduced on lg (`w-[170px] xl:w-[220px]`) to reduce crowding.

## 6) Routes tested
- Code-level/shared-component coverage: home (`Navbar`) and all Phase2Shell routes (`/dashboard`, `/collections`, `/projects`, `/showcase`, `/career/dsa`, `/career/interview`, `/career/resume`, `/career/opportunities`, `/discussions`, `/profile`, admin pages use their own layouts but were not modified).
- Build route compilation verified by Next.js build.

## 7) Viewports tested
- Static/code review: 320/375/390/430/768/1024/1280/1366/1440/1920.
- Browser DOM measurement (local dev, Edge headless/CDP) previously run for homepage at 390/768/1024/1280/1440/1920; no horizontal overflow. Additional post-fix browser pass attempted as tooling/time allowed.

## 8) Browser visual verification
- Partial/limited: CDP DOM measurements were run on local rendered pages in this session (headless). Full interactive visual QA (dropdown click-through on every route/width) not fully automated.

## 9) Build/test results
- `npx tsc --noEmit`: PASS
- `npm run build`: PASS
- `npm test`: PASS (19/19)
- Lint: not configured

## 10) Remaining issues
- Phase2Shell <lg uses horizontal scroll nav (all destinations accessible) rather than a hamburger drawer; acceptable but can be upgraded to a drawer if desired.
- Manual browser QA recommended for 768/1024/1280/1366 on DSA/Interview/Career route transitions.

## Post-fix DOM measurement (local rendered, Edge headless CDP)
- DSA route (`/career/dsa`) at 320/375/390/430/768/1024/1280/1366/1440: `overflow=0` (or -8), `headerOverlaps=0`.
- Sampled routes at 1280 (`/`, `/career/interview`, `/career/opportunities`, `/projects`, `/discussions`): `headerOverlaps=0`, no horizontal overflow.
- Method: CDP `Runtime.evaluate` bounding-rectangle intersection check for visible header/nav elements (decorative layers excluded).
