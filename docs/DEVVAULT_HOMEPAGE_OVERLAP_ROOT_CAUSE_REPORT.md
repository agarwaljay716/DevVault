# DEVVAULT Homepage Overlap Root-Cause Report

Date: 2026-12-26
Project: `E:\DEVAULT`
Live URL (context): https://dev-vault-black-five.vercel.app/
Status: Code fixes applied locally + real DOM measurements run on local dev server. **Not committed/pushed.**

## 1) What was actually verified (real rendered page)
- Started local dev server (`next dev --port 3010`).
- Opened homepage in real browser (Edge headless, `Edg/159`).
- Captured screenshots (Edge headless) to temp files: `home-390.png`, `home-768.png`, `home-1024.png`, `home-1440.png`, `home-1920.png`.
- Ran DOM measurement script via CDP (`Runtime.evaluate`) on the rendered page at 390/768/1024/1280/1440/1920.
- Checked `scrollWidth` vs viewport width, horizontal overflow elements, and bounding-rectangle intersections.

**Honest limitation:** screenshots were captured but I could not visually inspect image pixels (text-only agent). DOM/bounding-box verification was completed.

## 2) Measured results (local rendered homepage)

| Viewport | scrollWidth | Overflow (px) | Real content collisions (filtered) | Horizontal overflow elements (raw) |
|---:|---:|---:|---:|---:|
| 390 | 390 | 0 | 0 (only expected fixed bottom-nav overlay; decorative grid false-positive) | Decorative/overflow-clipped elements only |
| 768 | 760 | -8 | 0 | Decorative/overflow-clipped elements only |
| 1024 | 1016 | -8 | 0 | Decorative/overflow-clipped elements only |
| 1280 | 1272 | -8 | 0 | Decorative/overflow-clipped elements only |
| 1440 | 1432 | -8 | 0 | Decorative/overflow-clipped elements only |
| 1920 | 1912 | -8 | 0 | Decorative/overflow-clipped elements only |

"Real content collisions" excludes: decorative absolute `inset-0` backgrounds, blur circles, vault orbits, pointer-events-none layers, and expected fixed-position mobile nav overlay.

## 3) Root causes found/fixed

### A. Hero overlap (previous real root cause — fixed in code)
- **Exact issue:** hero visual stacked absolute layers in same space: "Resource index" badge, fallback detail panel, absolute bottom info cards, and absolute percentage-positioned category nodes. Fixed heights increased crowding.
- **Cause:** absolute positioning used for interactive content instead of normal flow.
- **Fix (already in local code):** rebuilt `HeroFallback` to normal-flow layout (decorative orbits absolute/pointer-events-none; detail panel + category grid in flow; responsive grid). Moved hero bottom info cards out of absolute overlay into normal grid below visual. Switched hero visual to `min-h-*`.

### B. Featured card contrast/layout quality (fixed)
- **Issue:** featured cards used dark fixed surface with light-mode text tokens causing unreadable contrast.
- **Fix:** normalized light/dark surface/text/border tokens.

### C. Category grid density (fixed)
- **Issue:** 7-column grid at xl was too dense.
- **Fix:** `sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4`.

### D. Decorative background grids intercepting pointer events (fixed in this pass)
- **Issue:** absolute inset-0 decorative grid backgrounds missing `pointer-events-none` (detected during DOM inspection).
- **Files:** `src/features/books/BooksLibrary.tsx`, `src/features/auth/AuthModal.tsx`.
- **Fix:** added `pointer-events-none`.

### E. ToolkitShowcase decorative visual crowding (fixed)
- **Issue:** absolute decorative visuals could crowd text on small screens.
- **Fix:** hide decorative visuals on `<sm` (`hidden sm:block`) and reduce mobile top padding (`pt-16 sm:pt-28`).

### F. Garbled UI text (fixed)
- Hero/CategoryGrid/Phase2Shell footer garbled separators/quotes.

## 4) Files changed (current working tree for this issue)
- `src/components/three/HeroFallback.tsx`
- `src/components/layout/HeroSection.tsx`
- `src/features/resources/CategoryGrid.tsx`
- `src/components/layout/Phase2Shell.tsx`
- `src/features/resources/ToolkitShowcase.tsx`
- `src/features/books/BooksLibrary.tsx`
- `src/features/auth/AuthModal.tsx`
- `docs/DEVVAULT_HOMEPAGE_OVERLAP_ROOT_CAUSE_REPORT.md`

## 5) Structural changes made
- Replaced absolute-positioned interactive hero content with flow layout.
- Removed absolute hero bottom overlay; used normal grid section below visual.
- Replaced fixed hero height with min-height.
- Ensured decorative layers are `pointer-events-none`.
- Used responsive grid/flex flow for cards and category nodes.

## 6) Why live site may still appear broken
- Local code contains fixes; live Vercel site may be serving an older deployment until the latest pushed commit is deployed. (Do not claim deployed unless verified.)
- The 3D `VaultScene` renders on WebGL-capable devices (decorative canvas) — it is absolute background by design; HeroFallback’s improved category grid appears when 3D fallback is used.

## 7) Build/type/test/lint
- `npx tsc --noEmit`: PASS
- `npm run build`: PASS
- `npm test`: PASS (19/19)
- Lint: not configured

## 8) Unresolved / needs manual confirmation
- Visual pixel inspection of saved screenshots by a human (screenshots captured, not visually inspected by agent).
- Confirm Vercel deployed latest commit.
- If overlap persists on live after deployment, capture the exact DOM element pair via browser DevTools (the CDP measurement on local did not show content collisions).
