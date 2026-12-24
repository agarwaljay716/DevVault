# DEVVAULT Repository Audit

Audit date: 2026-12-24
Branch: `main`
Remote: `origin` → `https://github.com/agarwaljay716/DevVault.git`
Working tree at audit time: clean (no uncommitted user changes)
Git history checked for tracked `.env`, `.env.local`, `.env.production`, `.env.development`: no secrets found in history.

## 1. Actual stack (verified, differs from the initial brief)

The brief describes React + Vite, but the active production project is:

- **Next.js 16.5.3 (App Router, Turbopack)** + **React 19.2** + **TypeScript 5.6** (strict, `noUnusedLocals`, `noUnusedParameters`)
- **Tailwind CSS 3.4** + custom CSS in `src/index.css`
- **Framer Motion**, **Three.js / @react-three/fiber**
- **Supabase JS 2** (Auth, PostgreSQL + RLS, Storage)
- **Vercel** (`vercel.json` → `"framework": "nextjs"`)

There is **no `vite.config.js`, no `index.html`, and no `src/main.jsx`**. Per the strict rules ("inspect the actual project", "preserve existing file extensions and framework conventions", "keep Vercel configuration at root"), this reorganization preserves Next.js App Router conventions instead of converting the framework.

Baseline checks before any changes:
- `npm test` → 16/16 passing
- `npm run build` → passing (11 routes + Proxy middleware)

## 2. Existing folder structure (tracked files)

```text
DEVVAULT/
├── .env.example
├── .gitignore
├── .vscode/                         # C/C++ editor settings (tracked)
├── DATABASE_MIGRATIONS.md
├── DESIGN_DECISION_REPORT.md
├── FINAL_COMPLETION_AUDIT.md
├── GRAPHITE_THEME_IMPLEMENTATION_REPORT.md
├── PERFORMANCE_OPTIMIZATION_REPORT.md
├── PHASE_1_IMPLEMENTATION_REPORT.md
├── PROGRESS.md
├── README.md
├── SEARCH_AND_MOBILE_FIX_REPORT.md
├── SECURITY_AUDIT.md
├── SECURITY_AUDIT_REPORT.md
├── SKILL_LEVEL_SYSTEM_IMPLEMENTATION.md
├── UI_SPACING_CONTRAST_AUDIT.md
├── UI_UX_IMPLEMENTATION_REPORT.md
├── docs/
│   └── GOOGLE_AUTH_SETUP.md
├── next.config.mjs
├── package.json
├── package-lock.json
├── postcss.config.js
├── tailwind.config.js
├── tsconfig.json
├── vercel.json
├── public/
│   ├── apple-touch-icon.png / .svg
│   ├── favicon.ico / .svg
│   ├── og-preview.png / .svg
│   ├── spatial-roadmaps-3d.jpg
│   ├── spatial-vault-3d.jpg
│   └── books/                       # 4 bundled permitted PDFs + ATTRIBUTION.md
├── scripts/                         # 7 catalog/seed/asset generators
├── src/
│   ├── proxy.ts                     # Next 16 CSP proxy (middleware)
│   ├── index.css
│   ├── App.tsx                      # 999-line client orchestrator
│   ├── app/                         # App Router routes + API routes
│   │   ├── AppShell.tsx
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── api/{admin/flags,admin/resources,export,feed,flags,resources,teams/resources}/route.ts
│   │   ├── resources/[id]/page.tsx
│   │   └── roadmaps/[id]/page.tsx
│   ├── components/                  # 23 UI components, all in one flat folder
│   │   ├── motion/{Magnetic,Reveal,TiltCard}.tsx
│   │   └── three/{HeroFallback,VaultScene}.tsx
│   ├── data/{freePdfBooks,openPdfBooks,resources,roadmaps}.ts
│   ├── hooks/useCanRender3D.ts
│   ├── lib/{backend,public-content,server-api,supabase}.ts
│   ├── types/devvault.ts
│   └── utils/{fuzzySearch,googleAuth,pacing,password,security,storage,vault}.ts
├── supabase/
│   ├── README.md
│   ├── setup.sql, seed.sql, books_seed.sql, roadmaps_seed.sql
│   ├── fixes/202612220001_fix_freertos_link.sql
│   └── migrations/                  # 8 versioned migrations (never delete)
└── tests/                           # 5 Node test files
```

Ignored/generated local artifacts (not tracked): `node_modules/`, `.next/`, `dist/`, `tsconfig.tsbuildinfo`, `next-env.d.ts`, `.env.local`.

## 3. Identified problems

1. **Flat `src/components/` directory** — 23 components spanning layout, navigation, auth, resources, books, roadmaps, admin, and shared UI live together, making feature ownership unclear.
2. **Client orchestrator at `src/App.tsx`** — sits outside `src/app/` even though `src/app/AppShell.tsx` is its only consumer.
3. **Root documentation clutter** — 12 dated implementation/audit reports sit at the repository root alongside `README.md`, many describing the obsolete Vite era (e.g. `DESIGN_DECISION_REPORT.md` says "React 18 + Vite 6", `SECURITY_AUDIT_REPORT.md` says "Vite/React single-page application", `SECURITY_AUDIT.md` claims `VITE_SUPABASE_URL`).
4. **Stale documentation references** — `supabase/README.md` still refers to `VITE_*` variables and `http://localhost:5173/**` redirect URLs instead of `NEXT_PUBLIC_*` and port 3000. `README.md` contains mojibake in the directory tree and in body text.
5. **Mixed import styles** — Next.js API routes use the `@/` alias (configured in `tsconfig.json` as `"@/*": ["./src/*"]`), while client components and `App.tsx` use deep relative paths (`../../types/devvault`, `../lib/supabase`, etc.).
6. **Legacy Vite environment fallback in `next.config.mjs`** — `NEXT_PUBLIC_SUPABASE_*` falls back to `VITE_SUPABASE_*`. Left intact deliberately to avoid changing runtime behavior, documented here as legacy compatibility.
7. **No lint/typecheck scripts** — `package.json` provides `dev`, `build` (includes TypeScript checking), `start`, and `test` only. No lint or typecheck script exists; no scripts will be invented.
8. **Unused export** — `formatCompletionDate` in `src/utils/pacing.ts` has no consumers, but `src/utils/pacing.ts` itself is contract-tested in `tests/qualityContract.test.mjs`, so the file must be kept.

## 4. Duplicate files and unused code

- **Duplicate components / duplicated database query logic:** none found. Each component has a single owner; Supabase queries are centralized in `src/lib/backend.ts` (client) and `src/lib/public-content.ts` / `src/lib/server-api.ts` (server), with no duplicate implementations.
- **Unused source files:** none safe to delete. `src/utils/pacing.ts` is not imported by runtime code but is required by `tests/qualityContract.test.mjs`; `src/components/motion/*` and `src/components/three/*` are all referenced.
- **Unused public assets (purpose uncertain → keep):** `public/apple-touch-icon.svg`, `public/og-preview.svg`, `public/spatial-*.jpg` are not referenced by active UI routes, but they are brand/documentation assets (the README embeds the `spatial-*.jpg` files) and `next.config.mjs` / `src/proxy.ts` explicitly handle `favicon.svg` and `apple-touch-icon.png`. Keep all brand assets.
- **Bundled PDFs (`public/books/*.pdf`):** actively referenced by `/books/...` URLs in `src/data/resources.ts` **and** by already-seeded `supabase/seed.sql` rows. Must not be moved or renamed, or production links break.
- **Console logs / sensitive logs in `src/`:** none found.
- **`.vscode/` C/C++ configs:** unrelated to the JS app but tracked user/editor configuration; keep (per "if a file's purpose is uncertain, keep it").

## 5. Naming inconsistencies

- `src/App.tsx` is capitalized like a component but orchestrates the app shell; Next.js special files (`layout.tsx`, `page.tsx`, `proxy.ts`) are lowercase. Move `App.tsx` into `src/app/` alongside `AppShell.tsx` to clarify it is app-level composition, without renaming the exported `App` symbol.
- All other React components consistently use PascalCase, hooks `useCamelCase`, utilities `camelCase`, SQL migrations `YYYYMMDDHHMMSS_description.sql`. No mass renaming is needed.

## 6. Import dependency issues

Automated dependency scan of 68 source/script/test files (198 import specifiers):
- **0 genuinely broken imports at runtime.** One scanner hit is a string literal inside `scripts/generate-open-pdf-catalog.mjs` that generates `import { DevResource } from '../types/devvault';` in `src/data/openPdfBooks.ts`; that path is correct relative to the generated file.
- **Route paths, lazy imports, CSS imports, asset paths, and test paths:** all resolve correctly at baseline.
- `tsconfig.json` already defines `@/*` → `./src/*`, so `@/` can be adopted consistently across relocated components without new tooling or Vite configuration.

## 7. Security and configuration check (baseline)

- `.gitignore` ignores `node_modules/`, `.next/`, `out/`, `dist/`, `*.tsbuildinfo`, `next-env.d.ts`, `.env`, `.env.*` except `.env.example`.
- `.env.local` exists locally with only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`; it is untracked/ignored.
- `.env.example` contains only placeholders (plus empty server-side variable names); no service-role key or OAuth secret.
- No API keys or credentials in tracked source files; `git log --all -p` on env files is empty.
- `src/proxy.ts` CSP, `next.config.mjs` security headers, and Supabase RLS/auth implementations are untouched and will remain unchanged.
- `package-lock.json` and all `supabase/migrations/*.sql` files are preserved.

## 8. Proposed new folder structure

Adapted to Next.js App Router (not a blind copy of the Vite reference layout):

```text
DEVVAULT/
├── public/                          # Next.js static root (URL paths unchanged)
│   ├── books/                       # Bundled permitted PDFs + ATTRIBUTION.md
│   └── favicon, icons, OG, brand images
├── src/
│   ├── app/                         # Next.js App Router (fixed convention)
│   │   ├── App.tsx                  # Moved from src/App.tsx
│   │   ├── AppShell.tsx
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── resources/[id]/page.tsx
│   │   ├── roadmaps/[id]/page.tsx
│   │   └── api/...                  # Unchanged
│   ├── proxy.ts                     # Next.js proxy/CSP (fixed location)
│   ├── styles/index.css             # Moved from src/index.css
│   ├── components/
│   │   ├── common/                  # CommandSearchModal, SavedDrawer, ToastStack, OdometerNumber
│   │   ├── layout/                  # Navbar, MobileNav, Footer, HeroSection
│   │   ├── motion/                  # Magnetic, Reveal, TiltCard
│   │   └── three/                   # HeroFallback, VaultScene
│   ├── features/
│   │   ├── auth/                    # AuthBanner, AuthModal, PasswordRecoveryModal, GoogleIcon, SkillLevelPicker
│   │   ├── resources/               # ResourceExplorer, ResourceModal, CategoryGrid, ToolkitShowcase
│   │   ├── books/                   # BooksLibrary, BooksAdminPanel
│   │   ├── roadmaps/                # RoadmapSection
│   │   └── admin/                   # AdminPanel
│   ├── data/                        # Catalog datasets (unchanged)
│   ├── hooks/                       # useCanRender3D (unchanged)
│   ├── lib/                         # supabase.ts, backend.ts, public-content.ts, server-api.ts (unchanged)
│   ├── types/                       # devvault.ts (unchanged)
│   └── utils/                       # Unchanged
├── docs/
│   ├── architecture/PROJECT_STRUCTURE.md
│   ├── reports/                     # 12 historical reports moved from root
│   └── GOOGLE_AUTH_SETUP.md
├── scripts/                         # Unchanged (except no broken paths)
├── supabase/                        # Migrations, seeds, fixes, README (unchanged structure)
├── tests/                           # Unchanged paths (contract tests stay valid)
├── .env.example, .gitignore, next.config.mjs, package.json, package-lock.json,
│   postcss.config.js, tailwind.config.js, tsconfig.json, vercel.json, README.md
├── REPOSITORY_AUDIT.md
└── REPOSITORY_CLEANUP_REPORT.md
```

Rationale:
- Keep `src/app/`, `src/proxy.ts`, root configs, `public/` URL layout, `supabase/migrations/`, and `tests/` where Next.js, Vercel, Supabase, and contract tests expect them.
- Group flat components by responsibility (layout/common/features) while keeping shared primitives (`motion`, `three`) together.
- Use the already-configured `@/` alias for relocated component imports to avoid brittle `../../../` chains.
- Relocate (not delete) historical root reports into `docs/reports/` so no project history is lost while the root becomes clean.
- No files need to be deleted for correctness; the only removals are redundant obsolete documentation text replaced in updated docs, and no working config, migrations, secrets, or user data are touched.

---

## 9. Final cleanup report

Completed 2026-12-24 on `main`.

### Files moved (36 tracked renames, all via `git mv`)

| From | To |
| --- | --- |
| `src/App.tsx` | `src/app/App.tsx` |
| `src/index.css` | `src/styles/index.css` |
| `src/components/Navbar.tsx`, `MobileNav.tsx`, `Footer.tsx`, `HeroSection.tsx` | `src/components/layout/` |
| `src/components/CommandSearchModal.tsx`, `SavedDrawer.tsx`, `ToastStack.tsx`, `OdometerNumber.tsx` | `src/components/common/` |
| `src/components/AuthBanner.tsx`, `AuthModal.tsx`, `PasswordRecoveryModal.tsx`, `GoogleIcon.tsx`, `SkillLevelPicker.tsx` | `src/features/auth/` |
| `src/components/ResourceExplorer.tsx`, `ResourceModal.tsx`, `CategoryGrid.tsx`, `ToolkitShowcase.tsx` | `src/features/resources/` |
| `src/components/BooksLibrary.tsx`, `BooksAdminPanel.tsx` | `src/features/books/` |
| `src/components/RoadmapSection.tsx` | `src/features/roadmaps/` |
| `src/components/AdminPanel.tsx` | `src/features/admin/` |
| 12 historical root `*.md` reports | `docs/reports/` |
| `DATABASE_MIGRATIONS.md` | `docs/database/DATABASE_MIGRATIONS.md` |

`src/components/motion/`, `src/components/three/`, `src/app/api/**`, `src/data/`, `src/hooks/`, `src/lib/`, `src/types/`, `src/utils/`, `src/proxy.ts`, `public/`, `supabase/`, `scripts/`, `tests/`, and all root configuration files stayed in place intentionally.

### Files deleted

**None.** Per the strict rules, no source file, migration, environment file, bundled PDF, license/attribution, working config, or uncertain asset was deleted. Root clutter was relocated into `docs/` instead of removed, preserving all project history and user data. Obsolete Vite-era instructions were corrected in `README.md` and `supabase/README.md`.

### Imports updated

87 relative import specifiers across 33 files were updated to the existing `@/` alias (configured in `tsconfig.json`, `"@/*": ["./src/*"]`), including lazy-loaded components, the dynamic `App` import in `AppShell.tsx`, the global CSS import in `layout.tsx`, and feature-to-shared imports. Verification scan: 68 source/script/test files, 174 specifiers, **0 broken imports** (the single scanner hit in `scripts/generate-open-pdf-catalog.mjs` is a template string targeting the generated `src/data/openPdfBooks.ts` location and is correct).

### Configuration changes

- No framework or build configuration files were modified. `next.config.mjs`, `tsconfig.json`, `tailwind.config.js`, `postcss.config.js`, `vercel.json`, `package.json`, `package-lock.json`, `.gitignore`, and `.env.example` are unchanged.
- No Vite alias was added because Vite is not used; the existing TypeScript `@/` alias was adopted consistently.

### Documentation changes

- `README.md`: rewritten with accurate Next.js stack, clean folder tree, setup/environment/build/Supabase/deployment/contribution sections.
- `docs/architecture/PROJECT_STRUCTURE.md`: created (directory responsibilities and placement rules).
- `supabase/README.md`: corrected stale `VITE_*` references to `NEXT_PUBLIC_*` and port `5173` to `3000`.
- `REPOSITORY_CLEANUP_REPORT.md`: created with full verification and git/push details.

### Verification results

- `npm test`: 16/16 passing (baseline and post-change).
- `npm run build`: passing, TypeScript checks clean, 11 routes + Proxy middleware (baseline and post-change).
- `git diff --check HEAD`: no whitespace errors.
- `git grep` secret scan: only empty placeholder variable names in `.env.example`; no credentials in tracked files or git history.
- Production server smoke test: `/`, `/resources/res-roadmap-sh`, `/roadmaps/ts-react`, `/api/resources`, favicon and OG assets returned 200; `/api/feed` and `/api/export` returned 401 without auth; `/api/flags` returned 405 for GET; CSP header present; no server errors logged.
