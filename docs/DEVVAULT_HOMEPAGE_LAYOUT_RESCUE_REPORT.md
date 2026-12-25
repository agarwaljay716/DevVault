# DEVVAULT Homepage Layout Rescue Report

Date: 2026-12-26
Scope: Homepage layout rescue (hero/featured/category/navigation visual fixes) with static code inspection and build/test verification. No DB/auth/RLS/API/data changes.

## 1) Original overlapping/collision problems (identified)
- Hero visual used multiple absolute layers that collided: "Resource index" badge (top-left), HeroFallback detail panel (also top-left) and bottom overlay cards (bottom) overlapped with absolute-positioned category nodes.
- HeroFallback used percentage-positioned absolute nodes (`top/left/right/bottom`) which could overlap each other and the hero bottom info cards at common desktop/mobile sizes.
- Hero visual had fixed heights (`h-[340px] sm:h-[440px] lg:h-[580px]`) that increased clipping/crowding risk.
- Featured resource cards used a fixed dark background with light-mode dark text colors in places (contrast/layout quality issue).
- Garbled text characters in homepage UI (`BUILD � LEARN...`, `Find what you�?Tre...`) and Phase2Shell footer.

## 2) Root causes
- Incorrect/fragile absolute positioning for interactive content (nodes + overlays) inside the same constrained hero container.
- Missing normal-flow layout for hero visual content; decorative and interactive elements shared the same space without reserved layout.
- Fixed heights instead of min-heights for content-bearing hero visual.
- Inconsistent color tokens on featured cards (dark-only surface with light-mode text tokens).

## 3) Components/sections refactored
- `src/components/three/HeroFallback.tsx` (hero resource index visual)
- `src/components/layout/HeroSection.tsx` (hero structure, overlays, featured cards)
- `src/features/resources/CategoryGrid.tsx` (grid density + garbled copy)
- `src/components/layout/Phase2Shell.tsx` (garbled footer text)

## 4) CSS/layout corrections
- Rebuilt HeroFallback from absolute percentage-positioned nodes to a normal-flow layout:
  - decorative orbits/core remain absolute and `pointer-events-none`
  - content uses flex column with safe top padding
  - detail panel is a normal block (no overlap with badge)
  - category nodes rendered as responsive grid buttons (`grid-cols-2 sm:grid-cols-3`) with `min-w-0`/`truncate` safeguards
- Removed colliding absolute bottom overlay cards from HeroSection hero visual; moved info cards to normal-flow grid below visual.
- Changed hero visual container from fixed `h-*` to `min-h-*`.
- Fixed featured card color system to use proper light/dark surface + text tokens.
- Fixed garbled homepage/footer text.
- Adjusted category grid breakpoints to reduce density (`lg:grid-cols-3 xl:grid-cols-4`) for readable cards.

## 5) Desktop improvements
- Hero visual no longer stacks badge/detail/nodes/bottom cards in the same absolute space.
- Category nodes are readable, clickable, and spaced in a grid; hover/focus detail panel updates without covering controls.
- Featured cards now have consistent contrast in light/dark modes.

## 6) Mobile improvements
- Hero content stacks naturally with min-heights; no absolute bottom overlay competing with nodes.
- Category node grid wraps to 2 columns on small screens with compact padding.
- Category grid uses 1/2/3/4 responsive columns instead of overly dense 7-column layout.

## 7) Viewport test results (static/code inspection)
- Reviewed layout classes for 320/360/390/430/768/1024/1280/1440/1920.
- No browser DOM overlap/screenshot measurement tool executed in this environment.

## 8) Screenshots / browser verification
- BLOCKED: real browser screenshots not captured (no browser automation/screenshot tool available here).

## 9) Files modified
- `src/components/three/HeroFallback.tsx`
- `src/components/layout/HeroSection.tsx`
- `src/features/resources/CategoryGrid.tsx`
- `src/components/layout/Phase2Shell.tsx`
- `docs/DEVVAULT_HOMEPAGE_LAYOUT_RESCUE_REPORT.md`

## 10) Build results
- `npm run build`: PASS

## 11) TypeScript results
- `npx tsc --noEmit`: PASS

## 12) Test results
- `npm test`: PASS (19/19)

## 13) Remaining issues
- Real browser visual QA (390/768/1024/1440/1920 screenshots + DOM overlap checks) still recommended.
- 3D `VaultScene` remains the active visual when WebGL is available; the rescued non-overlapping node layout is in `HeroFallback` (fallback path). If 3D mode needs the same category overlay, add a shared overlay component in a follow-up.
- No commit/push/deploy performed.
