# DEVVAULT

DEVVAULT is a monochrome developer resource hub for tools, repositories, courses, books, PDFs, YouTube learning material, and structured roadmaps.

**Live site:** [dev-vault-black-five.vercel.app](https://dev-vault-black-five.vercel.app/)

> Everything Developers Need. One Vault.

![DEVVAULT vault visual](public/spatial-vault-3d.jpg)

## Features

- Resource explorer with forgiving search, category/domain filters, language and difficulty filters, sorting, saved-only mode, recent views, details, and external links.
- Skill-level discovery system with Beginner, Intermediate, Advanced, and All Levels badges/filters, an optional persistent learner preference, and preference-aware recommendations.
- Web Development and IoT & Embedded Systems domains alongside roadmaps, courses/docs, books, repositories, dev tools, and DSA.
- Books library with title/author/topic search, category and difficulty filters, bookmarks, a bookmarked-only view, reading status persistence, online reading, permitted downloads, and PDF details.
- 500 generated external open-PDF records sourced from the [Ebook Foundation free programming books index](https://github.com/EbookFoundation/free-programming-books). DevVault links to original sources and does not re-host those PDFs.
- Interactive learning roadmaps with ordered stages, per-topic completion, accurate topic-based progress, recommended links, and authenticated persistence.
- Personal vault with guest persistence, authenticated Supabase sync, export, and recent resources.
- Email/password authentication, password recovery, Google OAuth, guest-to-account sync, and admin-only catalog management.
- Responsive desktop/mobile layouts, light/dark/system themes, keyboard focus states, and reduced-motion support.

## Phase 2 features

- **Personal Developer Dashboard** (`/dashboard`): authenticated, real-user view of profile, learning progress, saved resources/books, recently viewed items, and activity stats.
- **Collections** (`/collections`): private user collections for organizing resources and books (create/edit/delete, add/remove items, search/sort, duplicate prevention).
- **Project Hub** (`/projects`): curated project blueprints with category/difficulty/technology filters, bookmarks, detailed implementation guidance, related DEVVAULT resources/books, and verified GitHub links only when available.
- **Admin project management**: admin-only project/category/technology CRUD and publish controls via protected API + RLS.

See `docs/PHASE_2_AUDIT.md`, `docs/PHASE_2_IMPLEMENTATION.md`, `docs/DATABASE_SCHEMA.md`, and `docs/SECURITY.md`.

## Technology stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack) |
| UI / Language | React 19, TypeScript 5 (strict), Tailwind CSS 3, custom CSS tokens |
| Animation / 3D | Framer Motion, Three.js, @react-three/fiber |
| Backend | Supabase Auth, PostgreSQL + Row Level Security, private Storage buckets |
| API | Next.js Route Handlers (`src/app/api/**`) |
| Hosting | Vercel |

> DEVVAULT was originally prototyped with Vite; the active production application is Next.js App Router. Historical design documents from the prototype era are preserved in [`docs/reports/`](docs/reports/).

## Repository folder structure

See [`docs/architecture/PROJECT_STRUCTURE.md`](docs/architecture/PROJECT_STRUCTURE.md) for detailed directory responsibilities and contribution placement rules.

```text
DEVVAULT/
├── public/                          # Static assets served at the site root
│   ├── books/                       # Bundled permitted PDFs and ATTRIBUTION.md
│   └── favicon, icons, OG, brand visuals
├── src/
│   ├── app/                         # Next.js App Router: layout, pages, API routes, client App orchestrator
│   ├── proxy.ts                     # Next.js proxy for CSP and request nonce
│   ├── styles/                      # Global theme tokens and responsive styles (index.css)
│   ├── components/
│   │   ├── common/                  # Cross-feature modals, drawers, toasts, UI helpers
│   │   ├── layout/                  # Navbar, MobileNav, HeroSection, Footer
│   │   ├── motion/                  # Magnetic, Reveal, TiltCard
│   │   └── three/                   # HeroFallback, VaultScene
│   ├── features/
│   │   ├── admin/                   # AdminPanel
│   │   ├── auth/                    # AuthBanner, AuthModal, PasswordRecoveryModal, GoogleIcon, SkillLevelPicker
│   │   ├── books/                   # BooksLibrary, BooksAdminPanel
│   │   ├── resources/               # ResourceExplorer, ResourceModal, CategoryGrid, ToolkitShowcase
│   │   └── roadmaps/                # RoadmapSection
│   ├── data/                        # Curated catalog and roadmap datasets
│   ├── hooks/                       # Shared React hooks
│   ├── lib/                         # Supabase client and server/backend data access
│   ├── types/                       # Shared TypeScript domain types
│   └── utils/                       # Search, auth, storage, security, password, pacing helpers
├── docs/
│   ├── architecture/                # PROJECT_STRUCTURE.md
│   ├── database/                    # DATABASE_MIGRATIONS.md
│   ├── reports/                     # Historical implementation and audit reports
│   └── GOOGLE_AUTH_SETUP.md
├── scripts/                         # Catalog, seed, and brand asset generators
├── supabase/                        # Migrations, seeds, fixes, setup SQL, README
├── tests/                           # Node test suite (node --test)
├── .env.example
├── .gitignore
├── next.config.mjs
├── package.json
├── package-lock.json
├── postcss.config.js
├── tailwind.config.js
├── tsconfig.json
├── vercel.json
├── REPOSITORY_AUDIT.md
└── REPOSITORY_CLEANUP_REPORT.md
```

## Prerequisites

- Node.js 20+ and npm
- A Supabase project for authentication and persistence
- A Vercel account for production deployment (optional for local development)

## Installation

```bash
git clone https://github.com/agarwaljay716/DevVault.git
cd DevVault
npm install
cp .env.example .env.local
```

Fill in your Supabase project URL and publishable key in `.env.local`, then start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment variable setup

| Variable | Exposure | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Browser-visible | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Browser-visible | Publishable Supabase key protected by RLS |

Never put a service-role key, database password, or private API secret in a `NEXT_PUBLIC_*` variable. `.env.local` is ignored by Git and must never be committed. `.env.example` contains placeholders only.

## Local development

```bash
npm run dev      # Start Next.js in development mode on port 3000
npm test         # Run the Node test suite
npm run build    # Type-check and create the production bundle
npm run start    # Serve the production build locally
```

The `@/*` TypeScript path alias maps to `./src/*` and is configured in `tsconfig.json`. Use it for imports across feature and component boundaries.

## Production build instructions

```bash
npm install
npm test
npm run build
npm run start
```

`npm run build` runs TypeScript type checking and produces the optimized Next.js production bundle. Do not commit `.next/`, `dist/`, `*.tsbuildinfo`, or `next-env.d.ts`; all are ignored by `.gitignore`.

## Supabase setup

1. Review [`supabase/README.md`](supabase/README.md) and [`docs/database/DATABASE_MIGRATIONS.md`](docs/database/DATABASE_MIGRATIONS.md).
2. Apply [`supabase/setup.sql`](supabase/setup.sql) to a fresh project, or apply the files in `supabase/migrations/` in filename order.
   The additive follow-up migration [`supabase/migrations/202612240001_phase1_learning_progress.sql`](supabase/migrations/202612240001_phase1_learning_progress.sql) is required for book reading statuses and per-topic roadmap progress. Never delete or rewrite applied migrations.
3. Configure Supabase Auth redirect URLs (add `http://localhost:3000/**` for local development and your Vercel production/preview origins) and email confirmation.
4. Configure Google OAuth using [`docs/GOOGLE_AUTH_SETUP.md`](docs/GOOGLE_AUTH_SETUP.md).
5. Add only confirmed administrator email identities to the private allowlist.

The frontend never trusts local admin state as authorization. Database policies and Supabase RLS remain the security boundary. No service-role key is used in the frontend.

## Deployment instructions

Deploy on Vercel by connecting the existing GitHub repository (`framework: nextjs` in `vercel.json`):

1. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in Vercel project environment variables.
2. Verify Supabase Auth redirect URLs include the production domain.
3. Push to `main`; Vercel builds with `npm run build`.
4. Verify the deployed routes, authentication, Resource Explorer, Books Library, and Roadmaps.

Security headers are configured in `next.config.mjs`, and the CSP/nonce proxy lives in `src/proxy.ts`.

## Catalog generation

Refresh the external open-PDF snapshot:

```bash
node scripts/generate-open-pdf-catalog.mjs
```

After changing curated catalog data, regenerate SQL when needed:

```bash
node scripts/generate-resource-seed.mjs
node scripts/generate-books-seed.mjs
node scripts/create-supabase-setup.mjs
```

## Contribution guidelines

- Follow the directory responsibilities in [`docs/architecture/PROJECT_STRUCTURE.md`](docs/architecture/PROJECT_STRUCTURE.md): reusable UI in `src/components/`, feature-specific UI in `src/features/<feature>/`, shared data access in `src/lib/`, and helpers in `src/utils/`.
- Use TypeScript with strict typing and the `@/` path alias; keep components focused and avoid duplicating Supabase query logic.
- Do not commit `.env.local`, service-role keys, build artifacts, or `node_modules/`.
- Do not modify or delete existing Supabase migrations; add a new timestamped migration instead.
- Run `npm test`, `npm run build`, and `git diff --check` before opening a pull request.

## Phase 2 features

Phase 2 extends DEVVAULT into a personal learning workspace:

- **Personal Developer Dashboard** (`/dashboard`) — real user stats, learning progress, saved resources/books, recent views, collections, and saved projects.
- **Collections** (`/collections`) — private user-owned collections for organizing resources and books (create/edit/delete, add/remove items, search/sort, duplicate prevention).
- **Project Hub** (`/projects`) — curated project blueprints with search/filter/sort, detail pages (objectives, prerequisites, features, roadmap steps, milestones, outcomes, related resources/books), bookmarking, and admin-only management.

Phase 2 docs:
- [`docs/PHASE_2_AUDIT.md`](docs/PHASE_2_AUDIT.md)
- [`docs/PHASE_2_IMPLEMENTATION.md`](docs/PHASE_2_IMPLEMENTATION.md)
- [`docs/DATABASE_SCHEMA.md`](docs/DATABASE_SCHEMA.md)
- [`docs/SECURITY.md`](docs/SECURITY.md)
- [`docs/PHASE_2_PROGRESS.md`](docs/PHASE_2_PROGRESS.md)

Phase 2 migrations (additive):
- `supabase/migrations/202612250001_phase2_collections.sql`
- `supabase/migrations/202612250002_phase2_projects.sql`
- `supabase/projects_seed.sql`

## Verification

```bash
npm test
npm run build
git diff --check
```

## License

No project license has been specified yet. Until one is added, all rights remain with the project owner. External catalog entries retain the access and licensing terms of their original publishers; see [`public/books/ATTRIBUTION.md`](public/books/ATTRIBUTION.md).
