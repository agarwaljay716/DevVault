# DEVVAULT

DEVVAULT is a developer resource hub for programming tools, GitHub repositories, courses, books, PDFs, tutorials, roadmaps, and practical learning material.

**Live site:** [dev-vault-black-five.vercel.app](https://dev-vault-black-five.vercel.app/)

**Tagline:** Everything Developers Need. One Vault.

## Product overview

DEVVAULT is a Next.js App Router application backed by Supabase. Visitors can browse the public catalog without signing in. Authenticated users can save resources and track roadmap progress. Administrators can manage the catalog through protected API routes and the admin panel, subject to Supabase Row Level Security (RLS) and Storage policies.

The application deliberately keeps the browser credential limited to the Supabase publishable key. No service-role key belongs in the frontend, `.env.local`, Vercel client variables, or Git history.

## Features

| Feature | Description |
| --- | --- |
| Resource explorer | Search, filter, sort, and browse curated developer resources. |
| Books and PDFs | Browse book metadata and open permitted PDF resources. |
| Roadmaps | Follow structured learning paths and record completed stages. |
| Personal vault | Save resources and view recently visited items. |
| Authentication | Supabase email/password sign-in, signup, sign-out, password recovery, and Google OAuth (OIDC) with safe account linking. |
| Admin panel | Create, edit, publish, unpublish, delete, and search resources and books. |
| Secure uploads | Admin-only private Storage buckets with size, MIME, signature, and filename validation. |
| Branding | DEVVAULT favicon assets, SEO metadata, Open Graph/Twitter previews, JSON-LD, and Vercel security headers. |
| Themes | Light and dark presentation modes with responsive layouts. |

## Architecture

DEVVAULT is a Next.js App Router application. React owns the interface and local UI state; Supabase owns authentication, persistence, authorization, database search, and private file storage.

```mermaid
flowchart LR
    Visitor[Visitor browser] --> Vite[Vite static assets]
    Vite --> React[React application]
    React --> UI[Feature components]
    UI --> App[App.tsx orchestration]
    App --> Backend[src/lib/backend.ts]
    Backend --> Client[src/lib/supabase.ts]
    Client --> Auth[Supabase Auth]
    Client --> Postgres[(Supabase PostgreSQL)]
    Client --> Storage[(Private Supabase Storage)]
    React --> Local[Browser storage<br/>theme, guest vault, recent views]
    Vite --> Headers[Vercel response headers]
```

### Runtime request flow

```mermaid
sequenceDiagram
    actor User
    participant Browser
    participant App as React App
    participant Supabase as Supabase client
    participant Auth as Supabase Auth
    participant DB as PostgreSQL + RLS
    participant Files as Storage policies

    User->>Browser: Open DEVVAULT
    Browser->>App: Load Next.js app/document shell
    App->>Supabase: Read current session
    Supabase->>Auth: Validate/refresh session when needed
    Auth-->>Supabase: Session or anonymous state
    App->>Supabase: Search published resources/books
    Supabase->>DB: Execute security-invoker public RPC
    DB-->>Supabase: Curated public fields only
    Supabase-->>App: Catalog data
    App-->>User: Render explorer, books, and roadmaps

    User->>App: Save resource or complete roadmap stage
    App->>Supabase: Write with authenticated session
    Supabase->>DB: Apply RLS using auth.uid()
    DB-->>Supabase: Allow only the user's own row
    Supabase-->>App: Success or authorization error

    User->>App: Open uploaded published resource
    App->>Supabase: Request a short-lived signed URL
    Supabase->>Files: Check published resource policy
    Files-->>Supabase: Permit only published matching path
    Supabase-->>App: Temporary URL
```

## Authentication and authorization flow

Admin access is not granted by signup fields, local state, URL parameters, or a hidden frontend button. The database checks the authenticated, confirmed email against the private administrator allowlist. RLS remains the authorization boundary even if a user modifies the browser or calls Supabase directly.

```mermaid
flowchart TD
    Start[Sign in or sign up] --> Auth[Supabase Auth]
    Auth --> Session{Valid session?}
    Session -- No --> Public[Anonymous public catalog]
    Session -- Yes --> Profile[Load own profile and vault rows]
    Profile --> AdminRPC[Call is_current_user_admin RPC]
    AdminRPC --> Confirmed{Confirmed email in private allowlist?}
    Confirmed -- No --> User[Standard authenticated user]
    Confirmed -- Yes --> Admin[Admin UI is available]

    User --> UserRLS[User RLS policies]
    UserRLS --> OwnRows[Own saved_resources and roadmap_progress only]

    Admin --> AdminRLS[Admin RLS policies]
    AdminRLS --> Catalog[Create/update/delete resources and books]
    AdminRLS --> Upload[Private Storage upload/update/delete]

    Browser[Frontend role state] -. never trusted .-> AdminRLS
```

## Data model and access model

### Main tables

| Table | Purpose | Public access | Authenticated access | Admin access |
| --- | --- | --- | --- | --- |
| `profiles` | User display profile | None | Read/update own row | Subject to policy |
| `resources` | Main developer resource catalog | Published rows | Published rows | Full catalog management |
| `saved_resources` | User bookmarks | None | Own rows only | No broad user-data access |
| `roadmap_progress` | Completed roadmap stages | None | Own rows only | No broad user-data access |
| `book_categories` | Book categories | Read | Read | Manage through SQL/admin policy as configured |
| `books` | Books and PDF metadata | Published rows | Published rows | Full book management |
| `private.admin_email_allowlist` | Trusted administrator identities | None | None | Database-controlled only |

### Storage buckets

- `devvault-resource-files`: private resource uploads; public reads are policy-gated by a matching published resource.
- `devvault-book-files`: private book files; reads are policy-gated by a matching published book.
- Upload, replacement, and deletion require an authenticated administrator.
- Uploads are limited to 20 MB and allowed MIME types defined in the SQL setup/migrations.
- The client validates magic bytes and uses generated safe storage paths before upload.

## Project structure

```text
DEVVAULT/
|-- src/app/                           Next.js App Router routes, layout, metadata, API routes
|-- package.json                       Scripts and dependency manifest
|-- package-lock.json                  Reproducible npm dependency lockfile
|-- next.config.mjs                    Next.js configuration
|-- vercel.json                        Production security headers
|-- tailwind.config.js                 Tailwind theme and content scanning
|-- postcss.config.js                  PostCSS/Tailwind processing
|-- tsconfig.json                      Root TypeScript project references
|-- tsconfig.app.json                  Application TypeScript configuration
|-- tsconfig.json                      TypeScript configuration
|-- .env.example                       Placeholder public environment variables
|-- .gitignore                         Ignores env files, build output, and TS caches
|-- SECURITY_AUDIT.md                  Initial security findings, fixes, and manual actions
|-- SECURITY_AUDIT_REPORT.md           Current audit report with PASS/manual statuses
|
|-- public/
|   |-- favicon.ico                    Browser favicon
|   |-- favicon.svg                    Vector favicon and accessible brand mark
|   |-- apple-touch-icon.png           Apple/mobile icon
|   |-- apple-touch-icon.svg           Vector fallback icon
|   |-- og-preview.png                 1200x630 social preview image
|   |-- og-preview.svg                 Vector social preview fallback
|   |-- spatial-roadmaps-3d.jpg        Roadmaps section imagery
|   |-- spatial-vault-3d.jpg           Vault section imagery
|   `-- books/
|       |-- ATTRIBUTION.md             Attribution for bundled PDF books
|       |-- computer-networking-principles-protocols-practice.pdf
|       |-- open-data-structures-cpp.pdf
|       |-- open-data-structures-java.pdf
|       `-- open-data-structures-python.pdf
|
|-- src/
|   |-- main.tsx                       React entry point
|   |-- App.tsx                        Application state and feature orchestration
|   |-- index.css                      Tailwind layers, themes, motion, and surfaces
|   |-- app/                           App Router pages/layout/api routes
|   |-- types/
|   |   `-- devvault.ts                Shared domain types
|   |-- data/
|   |   |-- freePdfBooks.ts            Curated free PDF book catalog
|   |   |-- resources.ts               Curated fallback developer resources
|   |   `-- roadmaps.ts                Curated learning roadmaps
|   |-- lib/
|   |   |-- supabase.ts                Publishable Supabase client with PKCE
|   |   `-- backend.ts                 Authenticated reads/writes and public RPC mapping
|   |-- utils/
|   |   |-- fuzzySearch.ts             Client-side resource matching
|   |   |-- googleAuth.ts              Google OAuth intent and error messages
|   |   |-- password.ts                New-password minimum length validation
|   |   |-- security.ts                URL, text, upload, path, and login safeguards
|   |   `-- storage.ts                 Safe browser persistence helpers
|   `-- components/
|       |-- AdminPanel.tsx             Admin resource management
|       |-- AuthBanner.tsx             Auth status banner
|       |-- AuthModal.tsx              Email/password and Google sign-in modal
|       |-- BooksAdminPanel.tsx        Admin book management
|       |-- BooksLibrary.tsx           Books and PDF browsing library
|       |-- CommandSearchModal.tsx     Keyboard command search
|       |-- Footer.tsx                 Site footer
|       |-- GoogleIcon.tsx             Google brand icon
|       |-- HeroSection.tsx            Landing hero section
|       |-- Navbar.tsx                 Navigation and account controls
|       |-- OdometerNumber.tsx         Animated stat counter
|       |-- PasswordRecoveryModal.tsx  Password reset flow
|       |-- ResourceExplorer.tsx       Searchable/filterable resource catalog
|       |-- ResourceModal.tsx          Resource details and PDF viewer
|       |-- RoadmapSection.tsx         Learning roadmap progress UI
|       |-- SavedDrawer.tsx            Saved resources drawer
|       |-- ToastStack.tsx             Toast notifications
|       `-- ToolkitShowcase.tsx        Toolkit showcase section
|
|-- supabase/
|   |-- setup.sql                      Complete fresh-project SQL setup and seed
|   |-- seed.sql                       Catalog seed data
|   |-- books_seed.sql                 Book seed data
|   |-- README.md                      Supabase setup notes and administrator guidance
|   |-- migrations/
|   |   |-- 202612180001_devvault_backend.sql
|   |   |-- 202612190001_books_library.sql
|   |   |-- 202612200001_security_hardening.sql
|   |   |-- 202612220001_google_oauth_profiles.sql
|   |   `-- 202612220002_google_auto_link.sql
|   `-- fixes/
|       `-- 202612220001_fix_freertos_link.sql  Live catalog link repair
|
|-- scripts/
|   |-- create-supabase-setup.mjs      Combines/generates setup SQL
|   |-- generate-resource-seed.mjs     Generates resource seed data
|   |-- generate-books-seed.mjs        Generates book seed data
|   `-- generate-brand-assets.ps1      Rebuilds deterministic ICO/PNG brand assets
|
|-- docs/
|   `-- GOOGLE_AUTH_SETUP.md           Beginner-friendly Google OAuth and Vercel setup
`-- tests/
    |-- googleAuth.test.mjs            OAuth callback and error-message unit tests
    |-- googleAutoLinkMigration.test.mjs Google trigger migration guard tests
    `-- password.test.mjs              New-password validation tests
```

## Environment variables

Create a local file from the example:

```bash
cp .env.example .env.local
```

Required variables:

| Variable | Exposure | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Browser-visible | Supabase project URL; must use HTTPS in the client configuration. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Browser-visible | Supabase publishable/anon key, protected by RLS. |

Never add a Supabase service-role key, database password, private API key, or secret token to any `NEXT_PUBLIC_*` variable. The Google OAuth Client ID and Client Secret are configured only in the Supabase Dashboard, not in Vercel or frontend environment files. `.env.local` is ignored by Git. If a secret is ever committed, revoke/rotate it and remove it from Git history; deleting the latest file alone is not enough.

For Google Sign-In setup, redirect URLs, Vercel Preview warnings, database backup, and rollback steps, see [`docs/GOOGLE_AUTH_SETUP.md`](docs/GOOGLE_AUTH_SETUP.md).

## Local development

### Prerequisites

- Node.js and npm
- A Supabase project
- PowerShell only if regenerating the PNG/ICO branding assets on Windows

### Install and run

```bash
git clone https://github.com/agarwaljay716/DevVault.git
cd DevVault
npm install
cp .env.example .env.local
npm run dev
```

Open the URL printed by Next.js, normally `http://localhost:3000`.

### Supabase setup

For a fresh project:

1. Review `supabase/setup.sql` (or apply the migrations in filename order).
2. Run it in the Supabase SQL Editor.
3. Configure the Supabase Auth Site URL and redirect URLs.
4. Confirm email authentication is enabled.
5. Add only intended, confirmed administrator email addresses to the private allowlist.

For an existing project, apply migrations in filename order. The latest migration is:

```text
supabase/migrations/202612200001_security_hardening.sql
supabase/migrations/202612220001_google_oauth_profiles.sql
supabase/migrations/202612220002_google_auto_link.sql
supabase/migrations/202612230001_phase1_data_model.sql
supabase/fixes/202612220001_fix_freertos_link.sql
```

The security hardening migration protects ownership/audit fields and narrows public search RPC result fields. The Google migrations add profile fields, verified same-email auto-linking, unconfirmed-password revocation, and mismatch rejection. The optional fix file updates the expired FreeRTOS catalog link in an existing live database. Review and apply them manually after backing up the database; this repository does not automatically modify production data or database settings. See [`docs/GOOGLE_AUTH_SETUP.md`](docs/GOOGLE_AUTH_SETUP.md) for the Google Cloud Console, Supabase, Vercel Preview, and rollback instructions.

The Next.js API routes expose `/api/feed`, `/api/export?format=json|markdown`, `/api/flags`, `/api/admin/resources`, `/api/admin/flags`, `/api/teams/resources`, and the public `/api/resources` list. Authenticated routes require a Supabase bearer session; admin routes additionally check the database administrator role. Public resource lists and detail pages use a one-hour cache. Run `node scripts/generate-resource-seed.mjs`, `node scripts/generate-roadmap-seed.mjs`, and `node scripts/create-supabase-setup.mjs` after changing curated catalog data.

### Available commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Next.js development server. |
| `npm run build` | Run TypeScript project builds and create the production bundle. |
| `npm test` | Run OAuth, password-validation, and migration guard tests with Node's built-in test runner. |
| `npm audit --omit=dev --audit-level=high` | Check production dependency advisories. |
| `powershell -ExecutionPolicy Bypass -File .\\scripts\\generate-brand-assets.ps1` | Regenerate deterministic brand PNG/ICO files. |

## Admin and upload flow

```mermaid
flowchart TD
    Open[Administrator opens Admin panel] --> Session{Authenticated session?}
    Session -- No --> Deny[No admin UI / operation rejected]
    Session -- Yes --> RPC[Database admin check]
    RPC --> Allowlist{Confirmed email allowlisted?}
    Allowlist -- No --> Deny
    Allowlist -- Yes --> Form[Admin resource/book form]
    Form --> Validate[Normalize fields, validate HTTPS URLs, size, MIME, signature]
    Validate -- Invalid --> Error[Show safe validation error]
    Validate -- Valid --> Upload{File selected?}
    Upload -- Yes --> Storage[Upload to private bucket with safe path]
    Upload -- No --> Record[Use validated external source or existing path]
    Storage --> Upsert[Upsert explicit allowlisted columns]
    Record --> Upsert
    Upsert --> RLS[Supabase RLS + ownership trigger]
    RLS -- Rejected --> Rollback[Remove newly uploaded temporary file]
    RLS -- Accepted --> Refresh[Reload catalog and invalidate UI]
```

## Security model

- Public Supabase keys are safe to expose only because database and Storage RLS policies are restrictive.
- Admin authorization is evaluated in PostgreSQL using the private email allowlist and confirmed Auth identity.
- Public search functions return curated fields rather than creator/audit columns.
- User bookmarks and roadmap progress are restricted to `auth.uid()`.
- Uploads use private buckets, admin-only write policies, safe generated paths, 20 MB limits, and client-side signature checks.
- Input is normalized before writes; external resource links must use HTTPS.
- `vercel.json` configures HSTS, CSP, frame protection, MIME sniffing protection, referrer policy, and a permissions policy.
- Supabase Auth owns password hashing and recovery; DEVVAULT does not store passwords in application tables.
- The frontend is a browser SPA, so its Supabase session is client-managed rather than an HttpOnly server cookie. True HttpOnly cookies and server-side login throttling would require a server/edge layer.

See [SECURITY_AUDIT_REPORT.md](SECURITY_AUDIT_REPORT.md) for the current audit scope, discovered risks, test results, live-verification boundaries, and final production-readiness assessment. The earlier [SECURITY_AUDIT.md](SECURITY_AUDIT.md) contains implementation-oriented security notes.

The report uses `PASS`, `FAIL`, `NEEDS MANUAL VERIFICATION`, and `NOT APPLICABLE` statuses. Automated checks never replace Supabase dashboard review, authenticated authorization tests, device testing, or deployment-owner approval.

## Deployment

DEVVAULT is deployable on Vercel as a Next.js application:

1. Connect the GitHub repository to Vercel.
2. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in the correct development/preview/production scopes.
3. Deploy the branch containing the app, public assets, and `vercel.json`.
4. Verify the deployed title, favicon, `/og-preview.png`, canonical URL, JSON-LD, and response headers.
5. Refresh cached previews using LinkedIn Post Inspector and the relevant social-platform debugger after deployment.

Do not paste secrets into GitHub issues, pull requests, chat, or documentation.

## Contribution guidelines

1. Keep feature changes aligned with the existing Next.js App Router architecture.
2. Add SQL migrations for database behavior changes; do not silently edit production data.
3. Keep public RPC responses minimal.
4. Never trust frontend role state for authorization.
5. Run `npm run build`, `git diff --check`, and `npm audit --omit=dev --audit-level=high` before opening a pull request.
6. Do not commit `.env.local`, service-role credentials, database passwords, or generated build output.
7. Keep `SECURITY_AUDIT_REPORT.md` aligned with verified repository and deployment state when security-relevant changes are made.

## License

No license has been specified yet. Until a license is added, all rights remain with the project owner.
