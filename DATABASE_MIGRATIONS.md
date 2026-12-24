# DEVVAULT database migrations

DEVVAULT uses Supabase PostgreSQL migrations under `supabase/migrations/`. Apply them in filename order using the Supabase SQL Editor or the Supabase CLI. Do not expose a service-role key in the browser.

## Phase 1 migration set

- `202612180001_devvault_backend.sql` — profiles, resources, saved resources, roadmap stage progress, search, RLS, and storage foundations.
- `202612190001_books_library.sql` — book categories, book metadata, book search, admin publishing policies, and the private book-files bucket.
- `202612200001_security_hardening.sql` — security triggers and hardened public search behavior.
- `202612230001_phase1_data_model.sql` — unified resource/book records, roadmap/stage/resource relationships, deduplication aliases, paginated search RPCs, and RLS policies.
- `202612230002_skill_level_preferences.sql` — user skill-level preference.
- `202612240001_phase1_learning_progress.sql` — user-scoped book reading status and per-topic roadmap progress.

The latest migration is additive. It creates `user_book_progress` and `user_roadmap_topic_progress`, both protected by RLS, plus `set_roadmap_topic_progress(...)`. Existing rows are not deleted or rewritten.

## Applying the latest migration

Run the migration after the existing Phase 1 migrations have been applied:

```sh
supabase db push
```

If the project is managed only through the dashboard, open the SQL Editor and run the contents of the migration file once. Verify that both new tables have RLS enabled before testing authenticated progress.

## Manual verification

1. Sign in with a normal user and set a book to `Currently reading`; sign out and back in to confirm persistence.
2. Bookmark a book and use the Books Library `Bookmarked` filter.
3. Mark and unmark roadmap topics; inspect that only the signed-in user can read or change those rows.
4. Sign in as an administrator and confirm content publishing remains restricted to the existing admin policies.
