# DEVVAULT Project Structure

DEVVAULT is a **Next.js 16 App Router + TypeScript** application with Supabase for authentication, PostgreSQL persistence, Row Level Security, and private file storage. The layout below reflects the actual production framework; it is intentionally not a Vite SPA layout.

## Top-level directories

| Path | Responsibility | Do / Don't |
| --- | --- | --- |
| `src/app/` | Next.js App Router: `layout.tsx`, `page.tsx`, dynamic detail routes (`resources/[id]`, `roadmaps/[id]`), Route Handlers under `api/`, plus `AppShell.tsx` and the client orchestrator `App.tsx`. | Add new pages/API routes here following App Router conventions. Do not move `layout.tsx`, `page.tsx`, or `route.ts` files out of this directory. |
| `src/proxy.ts` | Next.js proxy (middleware) that generates the CSP nonce and sets security headers. | Keep at `src/proxy.ts`; Next.js resolves this file by convention. |
| `src/styles/` | Global stylesheet (`index.css`) with Tailwind directives, design tokens, theme variables, and global responsive rules. | Add global theme tokens here; keep component-specific styling colocated with components. |
| `src/components/` | Shared, non-feature-specific React components, grouped by responsibility: `layout/` (navbar, mobile nav, hero, footer), `common/` (search modal, saved drawer, toasts, odometer), `motion/` (Framer Motion primitives), `three/` (3D hero scene and fallback). | Put reusable UI here. Do not put auth/books/roadmap-specific logic here. |
| `src/features/` | Feature-owned components: `auth/` (sign-in/up, recovery, Google icon, skill level picker), `resources/` (explorer, modal, category grid, toolkit showcase), `books/` (library, books admin), `roadmaps/` (roadmap sections), `admin/` (admin panel). | Add new feature-specific components inside the matching feature folder; create a new feature folder only when that functionality exists. |
| `src/data/` | Static catalog datasets: `resources.ts`, `freePdfBooks.ts`, `openPdfBooks.ts`, `roadmaps.ts`. | Keep data separate from UI. Regenerate `openPdfBooks.ts` with `scripts/generate-open-pdf-catalog.mjs` instead of editing it manually. |
| `src/hooks/` | Reusable React hooks (currently `useCanRender3D.ts`). | Put cross-feature hooks here; colocate single-feature hooks inside that feature folder. |
| `src/lib/` | Supabase browser client (`supabase.ts`), client-side backend operations (`backend.ts`), cached public content queries (`public-content.ts`), and server API auth/rate-limit helpers (`server-api.ts`). | Centralize database access here to avoid duplicated query logic. Never expose service-role keys here. |
| `src/types/` | Shared TypeScript domain types and constants (`devvault.ts`). | Add shared domain types here; keep component-local prop types in their components. |
| `src/utils/` | Pure helpers: `fuzzySearch.ts`, `googleAuth.ts`, `pacing.ts`, `password.ts`, `security.ts`, `storage.ts`, `vault.ts`. | Add reusable formatting, validation, and helper functions here. Keep them framework-agnostic where possible. |
| `public/` | Static files served at the URL root: favicons, Apple touch icon, Open Graph images, brand visuals, and `books/` permitted PDFs. | URLs are `/books/...`, `/favicon.ico`, etc. Do not move or rename `public/books/*.pdf`: those paths are referenced by bundled catalog data and already-seeded Supabase rows. |
| `supabase/` | SQL migrations (`migrations/`), optional live-DB fixes (`fixes/`), seeds, generated `setup.sql`, and `README.md`. | Never delete or rewrite applied migrations. Add new timestamped migration files for schema changes. |
| `scripts/` | Node/PowerShell generators for catalog snapshots, SQL seeds, and brand assets. | Update generators when dataset paths change; verify generated output before committing. |
| `tests/` | Node built-in test suite (`node --test tests`), including auth/password/migration and quality contracts. | Add contract tests when moving security-critical files or paths. |
| `docs/` | Architecture docs (`architecture/`), migration guide (`database/`), Google OAuth setup, and historical implementation/audit reports (`reports/`). | Put new durable documentation in `docs/`; keep the repository root limited to entry-point files and cleanup reports. |

## Root configuration files

- `package.json`, `package-lock.json`: scripts (`dev`, `build`, `start`, `test`) and pinned dependencies. Keep `package-lock.json` committed.
- `next.config.mjs`: image remote patterns, package import optimization, security headers, and environment mapping.
- `tsconfig.json`: strict TypeScript settings, `@/*` → `./src/*` path alias, Next.js plugin.
- `tailwind.config.js`, `postcss.config.js`: Tailwind theme tokens and PostCSS plugins.
- `vercel.json`: Vercel framework configuration (`nextjs`).
- `.gitignore`: ignores `node_modules/`, `.next/`, `out/`, `dist/`, `*.tsbuildinfo`, `next-env.d.ts`, and `.env*` except `.env.example`.
- `.env.example`: placeholder environment variable names only. Actual `.env.local` must never be committed.

## Import conventions

- Use the `@/` alias (configured in `tsconfig.json`) for cross-directory imports, e.g. `import { supabase } from '@/lib/supabase'`, `import { BooksLibrary } from '@/features/books/BooksLibrary'`.
- Prefer relative imports only for tightly coupled files inside the same folder.
- `next.config.mjs` retains a legacy `VITE_SUPABASE_*` fallback for backward compatibility; new code should use `NEXT_PUBLIC_SUPABASE_*` exclusively.

## Where to add future code

| Task | Location |
| --- | --- |
| New reusable button/modal primitive | `src/components/common/` |
| New section in the navbar or footer | `src/components/layout/` |
| New authentication or profile flow | `src/features/auth/` + `src/lib/backend.ts` |
| New resource filter or explorer widget | `src/features/resources/` |
| New book feature | `src/features/books/` |
| New roadmap interaction | `src/features/roadmaps/` |
| New admin capability | `src/features/admin/` + a server Route Handler in `src/app/api/admin/` |
| New API endpoint | `src/app/api/<name>/route.ts`, using `@/lib/server-api` for auth and rate limits |
| New Supabase table/policy | New timestamped file in `supabase/migrations/` |
| New shared helper or formatter | `src/utils/` |
| New shared domain type | `src/types/devvault.ts` |
| New durable documentation | `docs/` |
