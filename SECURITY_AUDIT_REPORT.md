# Security Audit Report (DevVault)

Date: 2026-12-30
Scope: Existing DevVault Next.js + Supabase codebase (no redesign/rebuild)

## Method (verified)
- Code audit of auth, API routes, Supabase client usage, middleware, config, storage, and migrations.
- Secret exposure scan (tracked files + git history pattern scan; no secret values printed).
- Dependency audit: 
pm audit (prod+dev) reported 0 vulnerabilities.
- Tests: 
pm run test (node --test) passed after updating password-policy test to match hardened policy.
- Build: 
pm run build passed (Next.js 16.5.3 Turbopack, TypeScript check passed).

## Summary
Critical/high issues found were hardened in code. Remaining items requiring Supabase/Vercel dashboard access or production data are marked NOT VERIFIED / manual action.

## Findings

### 1) Raw DB/provider error leakage to clients
- Severity: High
- Affected: src/app/api/admin/*, src/app/api/community/*, src/app/api/feed/route.ts, src/app/api/export/route.ts, src/app/api/flags/route.ts, src/app/api/teams/resources/route.ts
- Root cause: API handlers returned error.message from Supabase/PostgREST directly.
- Fix: Added safeApiError() to log server-side and return generic client messages; replaced raw error returns.
- Verification: Code review + 
pm run build + tests pass.
- Remaining risk: Some non-API server components may still surface generic errors; monitor logs.

### 2) Missing/weak input validation and rate limiting on API routes
- Severity: High
- Affected: admin/community/flags/feed/export/teams API routes.
- Root cause: Several endpoints lacked JSON body validation, ID/URL/date validation, or rate limits.
- Fix: Added eadJsonBody() (size/shape check), isUuid()/isSafeId(), HTTPS URL validation (safeExternalUrl), category/deadline constraints, and enforceRateLimit() on sensitive endpoints.
- Verification: Code review + build/tests pass.
- Remaining risk: In-memory rate limiting is per serverless instance (best-effort). Use Supabase/edge/WAF rate limits for stronger global enforcement.

### 3) Auth error/account-enumeration exposure (client auth flows)
- Severity: Medium
- Affected: src/app/App.tsx sign-in/sign-up/password-reset handlers.
- Root cause: Raw Supabase auth error messages were surfaced to users.
- Fix: Normalized sign-in errors; generic sign-up conflict response; password reset returns non-enumerating success for non-rate-limit cases; added cooldown.
- Verification: Code review + build/tests pass.
- Remaining risk: Supabase Auth behavior/config also affects enumeration/rate limits; confirm Supabase Auth settings in dashboard.

### 4) Weak password policy
- Severity: Medium
- Affected: src/utils/password.ts, src/features/auth/AuthModal.tsx, src/app/App.tsx, 	ests/password.test.mjs.
- Root cause: Only minimum length (8) was enforced client-side.
- Fix: Require letter + number (min 8) for new/reset passwords; updated UI messages and tests. Existing users not blocked from sign-in.
- Verification: 
pm run test pass.
- Remaining risk: Configure Supabase Auth password policy / leaked password protection in dashboard if available.

### 5) Secret handling / repo hygiene
- Severity: Medium
- Affected: .gitignore, .env.example, repo.
- Root cause: .env ignored but supabase/.temp/ and common secret/backup artifacts not ignored; env example lacked explicit warning.
- Fix: Ignored supabase/.temp/, logs, cert/key files, backups, .vercel/; improved .env.example warnings.
- Verification: git status shows .env.local not tracked; history scan found only empty placeholders in .env.example/docs.
- Remaining risk: Local .env.local exists on developer machine (untracked). Rotate any credential that was ever shared outside secret stores.

### 6) Admin/resource ID and URL handling
- Severity: Medium
- Affected: src/app/api/admin/resources/route.ts, src/app/api/admin/opportunities/route.ts.
- Root cause: Admin resource creation accepted loose IDs/URLs and returned raw DB errors.
- Fix: Enforced safe IDs, HTTPS-only URLs via safeExternalUrl, constrained status/date/format fields, safe errors.
- Verification: Build/tests pass.
- Remaining risk: Admins can still publish malicious external URLs by design; content moderation remains necessary.

### 7) Security headers / transport
- Severity: Low (baseline already present)
- Affected: 
ext.config.mjs, src/proxy.ts.
- Root cause: Needed verification/hardening review.
- Fix/Status: Confirmed CSP nonce middleware, HSTS, X-Content-Type-Options, DENY frame, Referrer-Policy, Permissions-Policy, poweredByHeader: false, HTTPS image remote patterns. No unsafe secret exposure.
- Verification: Code review + build.
- Remaining risk: CSP allows style-src 'unsafe-inline' (required by current styling/fonts approach) and broad https: for images/frames/media for external learning resources.

### 8) RLS / DB security
- Severity: Critical (to verify in production)
- Affected: Supabase migrations/schema (reviewed in repo).
- Root cause: Cannot verify live Supabase policies from this environment.
- Fix/Status: Repo migrations show RLS enabled and owner/admin policies for core tables (profiles/resources/saved resources/roadmap progress/books/flags/community/phase2/phase3). Admin checks use server-side RPC (is_current_user_admin / private.is_admin()).
- Verification: Static migration review only.
- Remaining risk: NOT VERIFIED against live DB. Must run SQL checks in Supabase dashboard/SQL editor.

### 9) Backups / restore
- Severity: Critical (operational)
- Affected: Supabase/project operations.
- Root cause: No verified backup/restore evidence available from repo/environment.
- Fix: Added DATABASE_BACKUP_GUIDE.md and backup workflow template (.github/workflows/db-backup.yml) using GitHub secrets.
- Verification: NOT VERIFIED. Workflow requires secrets and first successful run + restore test.
- Remaining risk: Daily backups are NOT confirmed operational until configured and restore-tested.

## Final Checklist

| Requirement | Status | Notes |
|---|---|---|
| Secret audit (repo + history scan) | PASS (limited) | No real secrets found in tracked files/history patterns scanned; local .env.local is untracked. |
| Private secrets not in NEXT_PUBLIC | PASS | Only public Supabase URL/publishable key use NEXT_PUBLIC. |
| .env.example placeholders only | PASS | Updated. |
| .env ignored | PASS | .env* ignored, example kept. |
| Auth hardened (Supabase Auth) | PASS (code) | Generic errors, cooldowns, reset flow hardening; dashboard settings still need review. |
| Admin routes server-protected | PASS | equireAdmin() server-side RPC check on admin API routes; RLS-backed admin checks in DB. |
| User data isolation / RLS | NOT VERIFIED (live) | Migration review indicates RLS/policies; live DB must be verified. |
| Input validation | PASS (targeted) | API validation improved; client+server validation present for key flows. |
| Rate limiting/bruteforce protection | PASS (best-effort) | In-memory API limits + client cooldown; Supabase/global edge limits still recommended. |
| HTTPS/security headers | PASS (code/config) | HSTS/CSP/XCTO/Referrer/Permissions/Frame protections configured. |
| Password security | PASS | Supabase Auth handles hashing; stronger new-password policy; no plaintext logging. |
| DB security audit | NOT VERIFIED (live) | Static migration review only. |
| Daily automated backups | NOT VERIFIED | Workflow/docs added; requires secrets + restore verification. |
| Production-safe error handling | PASS | Generic API errors; server-side logging only. |
| Dependency audit | PASS | 
pm audit found 0 vulnerabilities. |
| Build/tests | PASS | 
pm run test and 
pm run build passed. |
| Docs created | PASS | Required docs added. |

## Manual actions required
1. In Supabase Dashboard: confirm Auth email confirmation, password policy, bot protection/CAPTCHA/rate limits, and redirect URLs.
2. In Supabase Dashboard: run RLS/storage policy verification queries on the live project (see SECURITY_FIXES.md).
3. In Supabase Dashboard: confirm backup/PITR settings for your plan.
4. In GitHub repo secrets: add backup secrets and run the backup workflow; perform restore test to a non-production environment.
5. Rotate any credentials ever exposed outside secure stores (none found in git history scan, but cannot inspect external chats/logs).
6. In Vercel: confirm only required env vars are set; no secrets use NEXT_PUBLIC_.
