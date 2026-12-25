# THEME_CONTRAST_AUDIT

## Objective
Normalize DevVault to a high-contrast monochrome theme in both light and dark modes, fix theme-architecture inconsistencies, and preserve existing layout/features.

## Theme Tokens Established (Global)
Defined in `src/styles/index.css` (`:root` / `.dark`) and aligned with the requested palette.

### Dark mode
- Main background: `#000000` (`--bg`)
- Secondary/elevated background: `#111111` (`--bg-secondary`, `--surface`)
- Elevated surface: `#181818` (`--surface-2`, `--surface-elevated`)
- Primary text: `#FFFFFF` (`--text`, `--input-text`)
- Secondary text: `#D0D0D0` (`--text-secondary`)
- Muted/placeholder text: `#A0A0A0` (`--text-muted`, `--placeholder`)
- Borders: `#333333` (`--border`), strong `#555555` (`--border-strong`)
- Inputs: background `#111111`, text `#FFFFFF`, placeholder `#A0A0A0`
- Primary action: `#FFFFFF` bg / `#000000` fg (`--primary` / `--primary-fg`)
- Focus ring: `#FFFFFF` (`--focus`)

### Light mode
- Main background: `#FFFFFF` (`--bg`)
- Secondary/card background: `#F7F7F7` (`--bg-secondary`, `--surface`)
- Elevated surface: `#FFFFFF` (`--surface-2`, `--surface-elevated`)
- Primary text: `#000000` (`--text`, `--input-text`)
- Secondary text: `#333333` (`--text-secondary`)
- Muted/placeholder text: `#555555` / `#777777` (`--text-muted`, `--placeholder`)
- Borders: `#DDDDDD` (`--border`), strong `#999999` (`--border-strong`)
- Inputs: background `#FFFFFF`, text `#000000`, placeholder `#777777`
- Primary action: `#000000` bg / `#FFFFFF` fg (`--primary` / `--primary-fg`)
- Focus ring: `#000000` (`--focus`)

## Theme Architecture Fixes
- **Initialization / no-flash guard (already present, verified):** `src/app/layout.tsx` includes an inline pre-hydration script that reads `localStorage` key `devvault_theme_v1`, resolves `system` via `prefers-color-scheme`, applies `dark` class, `data-theme`, `color-scheme`, and root background color (`#000000`/`#FFFFFF`) before paint.
- **Theme persistence:** existing `saveTheme/loadTheme` (`src/utils/storage.ts`, used by `src/app/App.tsx`) persists the selected mode (`light`/`dark`/`system`) under `devvault_theme_v1`; inline script reads the same key.
- **System theme support:** `App.tsx` resolves `system` mode and listens to `matchMedia('(prefers-color-scheme: dark)')` changes; root script handles initial system resolution.
- **Global application:** `App.tsx` toggles `dark` class, `data-theme`, and `color-scheme` on `document.documentElement` on theme change.
- **Root surfaces aligned:** `layout.tsx` body and `App.tsx` root container now use theme-correct base colors (`#FFFFFF/#000000`) instead of off-palette grays; `AppShell.tsx` loading fallback aligned to prevent flash.
- **Global normalization layer:** strengthened `src/styles/index.css` to map legacy hardcoded Tailwind arbitrary color classes (bg/text/border/hover variants and opacity variants) to the monochrome palette, with light-mode mappings scoped to `html:not(.dark)` to avoid dark-mode contrast inversion. Added safe mappings for common named palette classes (`text-ink-*`, `text-slate-*`, gray/slate dark surfaces) and enforced dark-mode form-control contrast.

## Files Inspected (primary)
- `src/app/layout.tsx`
- `src/app/App.tsx`
- `src/app/AppShell.tsx`
- `src/styles/index.css`
- `tailwind.config.js`
- `src/components/layout/Navbar.tsx`
- `src/components/layout/Footer.tsx`
- `src/components/layout/HeroSection.tsx`
- `src/components/layout/MobileNav.tsx`
- `src/components/common/SavedDrawer.tsx`
- `src/components/common/CommandSearchModal.tsx`
- `src/components/common/ToastStack.tsx`
- `src/components/common/*` (search pass)
- `src/features/auth/AuthModal.tsx`
- `src/features/auth/AuthBanner.tsx`
- `src/features/auth/PasswordRecoveryModal.tsx`
- `src/features/resources/ResourceExplorer.tsx`
- `src/features/resources/ResourceModal.tsx`
- `src/features/resources/CategoryGrid.tsx`
- `src/features/resources/ToolkitShowcase.tsx`
- `src/features/books/BooksLibrary.tsx`
- `src/features/roadmaps/RoadmapSection.tsx`
- `src/features/admin/AdminPanel.tsx`
- `src/app/**` route files (presence/coverage scan)

## Issues Discovered
- **Root/shell off-palette colors:** body/app/loading fallback used `#F3F4F6`/`#F2F4F7` and dark `#0F1115` instead of requested `#FFFFFF`/`#000000` base colors.
- **Saved drawer severe contrast bug:** drawer used a hardcoded dark background (`#12151A`) without a light-mode surface, plus conflicting duplicate dark/light class tokens (including conflicting `dark:border`/`dark:bg`/`dark:text` classes), creating unreadable/inconsistent light-mode rendering.
- **Command search modal icon/bookmark contrast risk:** saved-bookmark state used `fill-white`/white text patterns that conflict with theme-inverted filled controls; duplicate/conflicting color classes.
- **Toast contrast inconsistency:** icons/text used low-contrast hardcoded grays without robust dark variants; hover states used unmapped slate colors.
- **Global normalization risk:** light-mode text remaps were previously unscoped and could force dark text colors in dark mode on elements lacking explicit `dark:text-*` overrides.
- **Legacy slate/ink utility usage:** many components use `text-ink-*` / `slate-*` utilities without full dark/light pair coverage; required global theme-safe mapping.
- **Section/surface utility drift:** `.section-muted/.section-dark/.glass-panel/.card-surface` used off-palette legacy values.
- **Admin panel class conflicts:** duplicated/conflicting Tailwind color classes (including a "Show more resources" button with dark text on dark hover/background combinations) created readability risk.

## Files Modified
- `src/styles/index.css` — theme token alignment, scoped light/dark normalization, slate/ink mappings, form-control contrast, section/surface palette fixes.
- `src/app/layout.tsx` — root body theme colors/selection colors aligned to palette.
- `src/app/App.tsx` — root app container theme colors aligned to palette.
- `src/app/AppShell.tsx` — loading fallback theme colors aligned.
- `src/components/common/SavedDrawer.tsx` — rebuilt color classes to be theme-aware and high-contrast (structure/layout unchanged).
- `src/components/common/CommandSearchModal.tsx` — fixed icon/text/hover/bookmark contrast and removed conflicting color classes.
- `src/components/common/ToastStack.tsx` — fixed toast/icon/text/border/hover contrast for both themes.
- `src/features/admin/AdminPanel.tsx` — fixed "Show more resources" button contrast/classes.
- `THEME_CONTRAST_AUDIT.md` — this audit.

## Routes / Areas Covered by Code Audit
- Homepage (`/`, composed via `src/app/App.tsx`)
- Header/navigation/mobile nav (`Navbar`, `MobileNav`)
- Hero, categories, resource explorer, books library, roadmaps, toolkit/showcase, footer
- Saved drawer, command search modal, resource modal, auth modal, password recovery modal, toast notifications
- Admin panel modal and admin routes (`/admin/moderation`, `/admin/opportunities`) via source scan
- Dashboard/profile/projects/discussions/resources/roadmaps/showcase/career(DSA/interview/resume/opportunities)/collections/u routes via source scan and global style normalization
- Forms/inputs/selects/textareas via global CSS rules

## Validation / Testing
- **Production build:** `npm run build` passed (Next.js build completed successfully; routes generated).
- **Static/code checks:** targeted ripgrep scans used to find hardcoded color/contrast risk patterns (`text-ink-*`, `text-slate-*`, conflicting dark classes, `fill-white`, off-palette hex usage).
- **Theme mechanism verification:** confirmed pre-hydration script, localStorage persistence key, and runtime class toggling are wired consistently.

## Remaining Issues / Notes
- **No interactive browser visual pass was executed in this environment** (no GUI screenshot run). I validated by code audit + production build; a quick manual visual QA in a browser is still recommended for pixel-level confirmation.
- Some third-party/embedded content or remote HTML (if any) may not fully inherit local theme tokens.
- The codebase contains many legacy hardcoded utility colors; the global normalization layer now enforces the requested palette, but future components should prefer theme tokens/utilities (`var(--...)` / semantic classes) to reduce drift.
- Admin pages contain some duplicated legacy class strings; colors are normalized by CSS, but class cleanup could be done separately (no layout/feature changes made).
