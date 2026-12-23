# DevVault Skill Level System

## What is implemented

- Every classified resource and book card exposes its difficulty level.
- Resource Explorer and Books & PDFs both support `All Levels`, `Beginner`, `Intermediate`, and `Advanced` filters. These filters combine with search, category, language, format, saved-only, and sorting controls.
- The details modal carries the resource difficulty label alongside its language and format metadata.
- Users can choose `Beginner`, `Intermediate`, `Advanced`, or `Not sure yet` in the account banner. The choice is optional and never hides other levels.
- Logged-out choices are stored locally for the current browser. Signed-in choices are stored in `public.profiles.skill_level` through the existing Supabase client and RLS grants.
- When a level is selected, matching resources are promoted within the normal featured ordering. The complete catalog remains available.
- The catalog and book library render dedicated Beginner, Intermediate, Advanced, and All-level sections. Within each section, featured records remain first and titles provide a stable tie-breaker.
- Admin resource management includes difficulty assignment and filtering. Existing book administration already validates and stores the same level values.

## Data and security

`supabase/migrations/202612230002_skill_level_preferences.sql` adds a constrained profile field and grants authenticated users permission to update only profile display fields and `skill_level`. Resource difficulty remains admin-controlled through the existing resource policies.

Unclassified static records are ranked by a documented prerequisite rubric using their descriptions, tags, format, and category. The rubric reflects publisher guidance such as MDN's no-prerequisite Getting Started modules, MIT 6.006's Python/discrete-mathematics prerequisites, and ESP-IDF's board/toolchain setup requirements.

After applying migrations, regenerate the one-shot SQL bundle with:

```bash
node scripts/create-supabase-setup.mjs
```

## Verification

- `npm run build`
- `npm test`
- `git diff --check`
