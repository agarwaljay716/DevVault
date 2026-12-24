# Supabase setup for DevVault

## What is prepared

- `migrations/202612180001_devvault_backend.sql`: profile, resource, saved-resource, and roadmap-progress tables; search function and indexes; RLS; allowlisted administrator; and a private Storage bucket with admin-only uploads.
- `migrations/202612190001_books_library.sql`: Books & PDFs categories, metadata, search, RLS, admin policies, and a private book-files bucket.
- `migrations/202612200001_security_hardening.sql`: Security-hardening triggers and narrowed public search RPC results.
- `migrations/202612220001_google_oauth_profiles.sql`: Additive Google OAuth profile fields (`avatar_url`, `google_id`), verified-email checks, and the original trigger setup for existing email/password users.
- `migrations/202612220002_google_auto_link.sql`: Automatic verified same-email Google linking, unconfirmed password credential revocation, mismatch rejection, and removal of the obsolete manual-link RPCs/table.
- `migrations/202612230002_skill_level_preferences.sql`: Adds the optional learner skill-level preference (`Beginner`, `Intermediate`, `Advanced`, or `Not sure yet`) with a database constraint and user-safe update grant.
- `fixes/202612220001_fix_freertos_link.sql`: Optional live-database update replacing the expired FreeRTOS release-asset URL in existing `books`/`resources` rows.
- `seed.sql`: the 317 currently curated frontend resources, including more than 100 direct PDF links.
- `books_seed.sql`: 105 direct PDF book records with publisher/source links and download permissions.
- `setup.sql`: generated combination of the migration and seed for a one-time dashboard run.
- The initial administrator allowlist contains the verified-email identity `agarwaljay716@gmail.com`.

No Supabase service-role key is used in the frontend. The only browser credential belongs in the ignored `.env.local` file and is a publishable key.

## Apply the database setup

The browser publishable key cannot create tables, RLS policies, or Storage policies. Apply the SQL using your authenticated Supabase Dashboard, or apply the files in `migrations/` in filename order. See [`docs/database/DATABASE_MIGRATIONS.md`](../docs/database/DATABASE_MIGRATIONS.md) for the full migration set:

1. Open the [DevVault SQL Editor](https://supabase.com/dashboard/project/rubcclppfsqmxcdbcurv/sql/new).
2. Open `supabase/setup.sql` in this project, copy its full contents, paste them into a new SQL query, and click **Run**.
3. Confirm the query completes successfully. The script creates tables and policies and seeds the curated catalog. Its seed uses `ON CONFLICT DO NOTHING`, so rerunning it does not overwrite admin edits or republish resources.

## First administrator login

1. In Supabase **Authentication → URL Configuration**, add the current local development origin (for example, `http://localhost:3000/**`) to **Redirect URLs**. The app uses its current origin for email confirmation.
2. Start the frontend and create an account with `agarwaljay716@gmail.com`.
3. Confirm the email, then sign in. The database checks that this authenticated account has a confirmed email matching the private allowlist before granting admin policies.
4. The **Admin** control appears in the navbar. It can add/edit/delete resources, publish or unpublish them, and upload PDFs, Markdown/text, images, or ZIP files up to 20 MB. External URLs are also supported.

Admin status is determined in PostgreSQL and enforced by RLS. Hiding the admin UI is only a convenience; it is not the security boundary.

## Google OAuth

Google Sign-In uses Supabase Auth as the OIDC broker. Back up the database before applying the latest migration, then follow [`docs/GOOGLE_AUTH_SETUP.md`](../docs/GOOGLE_AUTH_SETUP.md) for Google Cloud Console, Supabase redirect URLs, automatic same-email linking, Vercel Preview warnings, and rollback. Google Client ID/Secret belong only in the Supabase Dashboard, never in `.env` files or any `NEXT_PUBLIC_*` variable.

## Local environment

`.env.local` is excluded by `.gitignore`; create it from `.env.example` and populate `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` for your project. Never add a service-role/secret key to any `NEXT_PUBLIC_*` variable.

## Regenerate the catalog seed

After changing the curated frontend catalog, run:

```sh
node scripts/generate-resource-seed.mjs
node scripts/create-supabase-setup.mjs
```

The seed is additive by stable resource ID. New static resources can be seeded without replacing any resource previously edited in the admin panel.

