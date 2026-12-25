# DEVVAULT Security Review

Date: 2026-12-26
Scope: lightweight code + runtime smoke review (non-destructive). No production DB/schema/RLS changes.

## Checks performed
- Reviewed admin API route handlers for auth guard usage (`requireAdmin`).
- Performed unauthenticated HTTP checks against admin API endpoints on local dev server.
- Checked admin pages for unauthenticated behavior.
- Searched for obvious secret exposure patterns in source (`SUPABASE_SERVICE_ROLE_KEY` not referenced in app/API source).
- Confirmed no destructive DB actions/migrations were run.

## Findings

### SEC-001 (Low/Informational) — Admin APIs protected by requireAdmin
- **Evidence:** `src/app/api/admin/*` routes call `requireAdmin()`; unauthenticated requests returned 401 for `/api/admin/resources` and `/api/admin/flags`.
- **Status:** PASS (observed).

### SEC-002 (Medium, risk) — Admin pages render 200 shell when unauthenticated
- **Evidence:** `/admin/moderation` and `/admin/opportunities` returned HTTP 200 and rendered app shell/sign-in UI in browser smoke test.
- **Risk:** Exposes admin page surface/structure (not confirmed data exposure because APIs are protected).
- **Recommendation:** Add server-side admin auth/redirect guard for admin routes (or middleware check) to prevent admin UI shell loading for unauthorized users.

### SEC-003 (Low) — Service role key not referenced in app source
- **Evidence:** `rg` search for `SUPABASE_SERVICE_ROLE_KEY|service_role` in `src/app/api` returned no matches.
- **Status:** PASS (basic static check only).

### SEC-004 (Unknown/Blocked) — RLS policy enforcement not runtime-verified with real sessions
- **Evidence:** No test user/admin credentials and no safe disposable Supabase test setup used.
- **Recommendation:** Run authenticated/unauthenticated RLS tests with dedicated test users in a safe environment.

### SEC-005 (Low, hygiene) — No automated security scanning in scripts
- **Evidence:** no lint/security scan scripts; no dependency audit executed as part of build.
- **Recommendation:** Add CI checks (`npm audit` policy, lint, SAST/dependency scanning) and E2E authz tests.

## Not performed (blocked/safety)
- No penetration testing, fuzzing, or exploit attempts against production.
- No RLS policy changes.
- No credentialed admin/user session tests.
- No destructive API mutation tests.
