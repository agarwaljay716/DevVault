[Live site: DevVault](https://dev-vault-solve-x7.vercel.app)

# DevVault

**A curated home for your developer learning journey.** Discover programming resources, explore roadmaps, and keep track of the courses, references, and tools you want to come back to.

DevVault brings learning links from across the developer ecosystem into one searchable vault, with dedicated coverage for programming languages and data structures and algorithms (DSA).

## What you can do

- **Explore tech resources** across courses, documentation, books, roadmaps, GitHub repositories, developer tools, and DSA.
- **Find resources quickly** with search, language and level filters, sorting, and paginated results.
- **Read PDF books and study guides in place** with an embedded viewer and a download action when a resource links directly to a PDF.
- **Browse more than 100 programming PDFs** in Books & Notes; direct links stay hosted by their original sources.
- **Use the dedicated Books & PDFs library** with category, difficulty, format, search, sorting, featured books, details, and admin bulk import.
- **Learn across languages** including Java, C++, Python, JavaScript/TypeScript, C#, Go, Rust, and many more.
- **Save resources** to a personal list and revisit recently viewed items.
- **Track roadmap progress** and keep your learning progress with your account.
- **Use light or dark theme** to match your preference.
- **Sign in securely** with Supabase Auth, including password recovery.
- **Manage the catalog** through the admin area, including publishing resources and adding external links or permitted file uploads.

## Tech stack

- React and TypeScript
- Vite
- Tailwind CSS
- Supabase Auth, PostgreSQL, Row Level Security, and Storage

## Run locally

### Requirements

- Node.js and npm
- A Supabase project for authentication and persistent data

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env.local` and fill in the Supabase project URL and **publishable** (or legacy anon) key from your Supabase project settings.

```bash
cp .env.example .env.local
```

Keep `.env.local` private. Never put a Supabase service-role key in frontend environment variables or commit secret keys to Git.

### 3. Set up Supabase

Run the SQL in [`supabase/setup.sql`](supabase/setup.sql) in the Supabase SQL Editor to create the application schema, policies, and initial catalog data. The SQL files in `supabase/` document the database setup and migrations.

In Supabase Authentication settings, configure the site URL and allowed redirect URLs for your local and deployed app. For local development, use the URL Vite prints in the terminal (usually `http://localhost:5173`). Configure an email provider if you want confirmation and password recovery emails to be delivered beyond the project's default email limits.

### 4. Start the development server

```bash
npm run dev
```

Open the local URL printed by Vite.

## Other useful commands

```bash
npm run build
npm run preview
```

## Supabase and security notes

- The browser connects using the public Supabase URL and publishable/anon key. Database access is governed by Row Level Security policies.
- Admin privileges must be assigned and maintained through the trusted Supabase setup; they must never be granted by client-side UI state alone.
- Resource file access is subject to the configured Supabase Storage policies.
- User passwords are handled by Supabase Auth and are not stored in the DevVault application tables.

## Project structure

```text
src/                 React application, components, data, and utilities
  components/        App interface and feature components
  lib/               Supabase client and backend operations
  utils/             Client-side helpers and storage utilities
supabase/            SQL setup, migrations, and seed data
scripts/             Project maintenance and SQL generation scripts
public/              Static assets
```

## Contributing

Issues and pull requests are welcome. For changes involving database behavior, update the SQL migration/setup files alongside the application code so a fresh Supabase project can be configured consistently.

## License

No license has been specified yet. Unless a license is added to this repository, all rights remain with the project owner.
