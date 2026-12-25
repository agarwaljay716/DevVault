# DEVVAULT Security Review

Date: 2026-12-25
Method: Static code review + build/test verification (no live penetration test)

## Scope reviewed

- Supabase client setup (`src/lib/supabase.ts`)
- Server API auth helpers (`src/lib/server-api.ts`)
- Admin/user API routes (`src/app/api/**`)
- Auth/session handling in UI shells (`src/app/App.tsx`, `src/components/layout/Phase2Shell.tsx`)
- Next.js security headers/proxy (`next.config.mjs`, `src/proxy.ts`)
- Env exposure patterns (`.env.example`, `next.config.mjs`)

## Positive findings

- **Publishable Supabase key usage only on client** (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`); no service-role key referenced in client code.
- **Server API routes require bearer-authenticated user** via `requireRequestUser()`.
- **Admin routes require admin RPC check** via `requireAdmin()` (`rpc('is_current_user_admin')`).
- **Security headers configured** in `next.config.mjs` (HSTS, X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy).
- **CSP nonce/proxy present** in `src/proxy.ts`; `frame-ancestors 'none'` and `base-uri 'self'` set.
- **OAuth uses PKCE** in Supabase client config.
- **No secrets committed** in reviewed files; `.env.example` contains placeholders.

## Findings and actions

## Fixed

1. **PostgREST filter interpolation risk (Medium)**
   - File: `src/app/api/feed/route.ts`
   - Issue: Tag/ID values were interpolated into `.or()` filter strings. Malformed values could break queries or alter filter structure.
   - Fix: Added strict allowlist validation for tags/IDs, de-duplication, and bounded limits before building filters.
   - Residual risk: Still uses string filter composition required by PostgREST `.or()`; values are now constrained.

2. **Admin page access clarity (Low/UX security)**
   - Files: `src/features/community/ModerationPage.tsx`, `src/features/career/AdminOpportunities.tsx`
   - Issue: Signed-in non-admin users could hit admin endpoints and see generic errors.
   - Fix: UI now checks admin state and shows explicit access-required message; no admin fetch for non-admins.
   - Note: Real enforcement remains server-side (`requireAdmin`) and Supabase RLS.

## Not changed (needs product/security decision)

1. **Rate limiting is in-memory only** (`src/lib/server-api.ts`)
   - Works for basic abuse reduction but resets on cold starts/serverless instances.
   - Recommendation: move to shared store (Upstash/Redis/Supabase table) for production-grade limits.

2. **No Next.js middleware route protection for admin pages**
   - Admin APIs are protected; UI now handles state better.
   - Recommendation: add server-side route gating for admin page UX, but keep RLS/API as source of truth.

3. **CSP allows broad `https:` for images/frames/media**
   - Practical for external resources/PDF embeds but weaker than a tight allowlist.
   - Recommendation: tighten to known domains where possible.

4. **`style-src 'unsafe-inline'` and font/style CDN allowances**
   - Needed by current setup; still a CSP tradeoff.
   - Recommendation: evaluate nonce-based style strategy if feasible.

5. **Dependency vulnerabilities not remediated**
   - No `npm audit`-driven dependency upgrades performed during this pass to avoid breaking changes.
   - Recommendation: run `npm audit` and upgrade with targeted regression testing.

## RLS / DB safety notes

- No schema/RLS changes were made.
- Existing migrations were not modified.
- Supabase RLS remains the primary data-access boundary for client-side queries.

## Verification

- `npm test` passed (19/19).
- `npm run build` passed (TypeScript + production build).

## Production deployment checklist

- [ ] Confirm Supabase migrations (including Phase 2/3 migrations) are applied in target environment.
- [ ] Confirm `is_current_user_admin()` RPC exists and is correct in production DB.
- [ ] Confirm RLS policies for all user-owned tables (saved resources, collections, progress, comments/likes/reports, showcase, discussions).
- [ ] Confirm admin allowlist/users are correct.
- [ ] Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in Vercel.
- [ ] Confirm OAuth redirect URLs for production/preview domains.
- [ ] Run `npm test` and `npm run build` in CI.
- [ ] Perform manual authenticated smoke tests (admin + non-admin + guest).
- [ ] Run dependency audit and patch plan.
- [ ] Do not commit `.env.local`, secrets, or build artifacts.
