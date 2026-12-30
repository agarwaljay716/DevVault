# Security Fixes

## Implemented in code

### API hardening
- Added safeApiError(), eadJsonBody(), getClientIp(), isUuid(), isSafeId() in src/lib/server-api.ts.
- Replaced raw Supabase error messages with generic client responses across admin/community/feed/export/flags/teams routes.
- Added rate limiting to admin GET/PATCH/POST routes, community comments/likes/reports, flags, feed, export, team resources.
- Added request body size/shape validation for JSON API routes.
- Added ID validation (isSafeId/isUuid) for route params/body IDs.
- Added HTTPS URL validation for admin resource/opportunity URLs (safeExternalUrl).
- Added opportunity field constraints (category allowlist, deadline format, bounded lengths).
- Sanitized export markdown values and removed userId from export payload.

### Auth hardening
- Normalized sign-in errors to avoid leaking auth internals and reduce account enumeration.
- Normalized sign-up conflict/rate-limit responses.
- Password reset returns non-enumerating response for non-rate-limit failures.
- Added cooldown checks on password reset flow.
- Strengthened new-password policy to min 8 chars + letter + number (signup/reset only; existing sign-in unaffected).

### Secrets / config hygiene
- Hardened .gitignore to ignore supabase/.temp/, logs, cert/key files, backups, .vercel/.
- Improved .env.example placeholder guidance.
- Confirmed no private secrets in NEXT_PUBLIC_* code paths.

### Verification
- 
pm run test PASS (19/19).
- 
pm run build PASS (Next.js production build + TypeScript).
- 
pm audit PASS (0 vulnerabilities).

## Not changed (intentional)
- No UI redesign.
- No destructive DB changes.
- No deletion of user data/tables.
- No Supabase Auth replacement (existing architecture retained).

## Manual Supabase/Vercel checks required

### Supabase Auth
- Enable/confirm email confirmations as required.
- Configure password minimum policy and leaked password protection (if plan supports).
- Configure bot protection/CAPTCHA and auth rate limits.
- Review redirect URLs/site URL.
- Review OAuth provider settings (Google/GitHub) and ensure secrets stay in Supabase dashboard.

### Supabase DB/RLS verification (run in SQL editor)
`sql
-- Tables without RLS (should be empty for user data tables)
select schemaname, tablename, rowsecurity
from pg_tables
where schemaname = 'public' and rowsecurity = false;

-- Policies
select schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
from pg_policies
where schemaname = 'public'
order by tablename, policyname;

-- Storage policies
select policyname, permissive, roles, cmd, qual, with_check
from pg_policies
where schemaname = 'storage' and tablename = 'objects';
`

### Vercel
- Confirm env vars exist only where needed (NEXT_PUBLIC_* public only).
- Confirm production domain uses HTTPS (Vercel default).
- Confirm no preview secrets leaked to unintended environments.
