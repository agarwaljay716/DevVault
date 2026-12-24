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

## Visual assets

| Vault visual | Roadmap visual |
| --- | --- |
| ![Vault illustration](public/spatial-vault-3d.jpg) | ![Roadmap illustration](public/spatial-roadmaps-3d.jpg) |

Brand assets live in [`public/`](public/), including favicon, Apple touch icon, and Open Graph preview files.

## Architecture

DEVVAULT is a Next.js App Router application. The client shell owns interaction state, local guest persistence, theme changes, and responsive presentation. Supabase owns authentication, database persistence, authorization, search RPCs, and private storage policies.

```mermaid
flowchart LR
    Browser[Browser] --> Shell[src/app/AppShell.tsx]
    Shell --> App[src/App.tsx]
    App --> Components[src/components]
    App --> Local[(Browser storage)]
    App --> Backend[src/lib/backend.ts]
    Backend --> Supabase[src/lib/supabase.ts]
    Supabase --> Auth[Supabase Auth]
    Supabase --> DB[(PostgreSQL + RLS)]
    Supabase --> Storage[(Private Storage)]
    App --> APIs[Next.js API routes]
```

### Public browsing flow

```mermaid
sequenceDiagram
    actor Visitor
    participant UI as DEVVAULT client shell
    participant API as Supabase/API layer
    participant DB as PostgreSQL

    Visitor->>UI: Open homepage
    UI->>API: Load published resources and books
    API->>DB: Search published catalog through protected query/RPC
    DB-->>API: Public catalog fields
    API-->>UI: Resources, books, roadmaps
    UI-->>Visitor: Render explorer and responsive sections
    Visitor->>UI: Save item or complete milestone
    UI->>API: Persist authenticated change
    API->>DB: Apply auth.uid() RLS
    DB-->>UI: Success or authorization error
```

### Authentication and admin flow

```mermaid
flowchart TD
    Start[Sign in / sign up] --> Auth[Supabase Auth]
    Auth --> Session{Valid session?}
    Session -- No --> Public[Public catalog only]
    Session -- Yes --> Profile[Load profile and personal vault]
    Profile --> AdminCheck{Confirmed allowlisted admin?}
    AdminCheck -- No --> User[User features: saves and roadmap progress]
    AdminCheck -- Yes --> Admin[Admin panel]
    Admin --> Validate[Validate fields, URLs, MIME, size, and paths]
    Validate --> RLS[PostgreSQL and Storage RLS]
    RLS --> Catalog[Create, edit, publish, or remove catalog records]
```

## Project structure

```text
DEVVAULT/
├─ src/
│  ├─ app/
│  │  ├─ page.tsx                    App Router entry
│  │  ├─ layout.tsx                  Metadata, fonts, theme bootstrap
│  │  ├─ AppShell.tsx                Client-only application shell
│  │  ├─ resources/[id]/page.tsx     Resource detail route
│  │  ├─ roadmaps/[id]/page.tsx      Roadmap detail route
│  │  └─ api/                        Feed, export, resources, flags, admin APIs
│  ├─ App.tsx                        State orchestration and feature wiring
│  ├─ components/                    Navbar, hero, explorer, books, modals, admin, footer
│  ├─ data/
│  │  ├─ resources.ts                Curated resource catalog and domains
│  │  ├─ freePdfBooks.ts             Existing curated books
│  │  ├─ openPdfBooks.ts              Generated 500-record external PDF snapshot
│  │  └─ roadmaps.ts                  Roadmap definitions and stages
│  ├─ lib/                           Supabase client and backend helpers
│  ├─ types/                         Shared domain types
│  ├─ utils/                         Auth, storage, search, password, and security helpers
│  └─ index.css                      Theme tokens, spacing primitives, responsive styles
├─ public/                           Brand assets and bundled permitted PDFs
├─ scripts/
│  ├─ generate-open-pdf-catalog.mjs  Refreshes the 500-record open-PDF snapshot
│  ├─ generate-resource-seed.mjs     Builds resource SQL seed data
│  ├─ generate-books-seed.mjs        Builds book SQL seed data
│  └─ create-supabase-setup.mjs      Combines setup SQL
├─ supabase/                         Migrations, policies, seed files, and setup notes
├─ tests/                            Node test contracts for auth, search, and migrations
├─ next.config.mjs                  Next.js headers and environment mapping
├─ tailwind.config.js               Tailwind theme configuration
└─ package.json                     Development and verification commands
```

## Local development

### Requirements

- Node.js 20+ and npm
- A Supabase project for authentication and persistence

```bash
git clone https://github.com/agarwaljay716/DevVault.git
cd DevVault
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment variables

| Variable | Exposure | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Browser-visible | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Browser-visible | Publishable Supabase key protected by RLS |

Never put a service-role key, database password, or private API secret in a `NEXT_PUBLIC_*` variable. `.env.local` is ignored by Git.

### Supabase setup

1. Review [`supabase/README.md`](supabase/README.md).
2. Apply [`supabase/setup.sql`](supabase/setup.sql) to a fresh project, or apply migrations in filename order.
   The additive follow-up migration [`supabase/migrations/202612240001_phase1_learning_progress.sql`](supabase/migrations/202612240001_phase1_learning_progress.sql) is required for book reading statuses and per-topic roadmap progress.
3. Configure Supabase Auth redirect URLs and email confirmation.
4. Configure Google OAuth using [`docs/GOOGLE_AUTH_SETUP.md`](docs/GOOGLE_AUTH_SETUP.md).
5. Add only confirmed administrator email identities to the private allowlist.

The frontend never trusts local admin state as authorization. Database policies and Supabase RLS remain the security boundary.

## Catalog generation

Refresh the external open-PDF snapshot with:

```bash
node scripts/generate-open-pdf-catalog.mjs
```

The generator writes [`src/data/openPdfBooks.ts`](src/data/openPdfBooks.ts), preserves original URLs, and does not download or re-host PDFs.

After changing curated catalog data, regenerate SQL when needed:

```bash
node scripts/generate-resource-seed.mjs
node scripts/generate-books-seed.mjs
node scripts/create-supabase-setup.mjs
```

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Type-check and create the production bundle |
| `npm test` | Run the Node test suite |
| `npm audit --omit=dev --audit-level=high` | Check production dependency advisories |

## Security and deployment

- Public catalog reads are limited to published fields.
- User saves and roadmap progress are restricted to the authenticated owner.
- Admin catalog operations require a confirmed allowlisted identity and database authorization.
- Private files use Supabase Storage policies and validated paths.
- The app configures HSTS, CSP-related headers, frame protection, MIME sniffing protection, referrer policy, and permissions policy in [`next.config.mjs`](next.config.mjs).
- Deploy on Vercel by connecting the repository, setting the two `NEXT_PUBLIC_SUPABASE_*` variables, and verifying Auth redirect URLs.

## Verification

```bash
npm run build
git diff --check
npm test
```

## License

No project license has been specified yet. Until one is added, all rights remain with the project owner. External catalog entries retain the access and licensing terms of their original publishers.
