# DEVVAULT Security Audit Report

Audit date: 20 December 2026
Scope: existing DEVVAULT repository, checked-in configuration, SQL policies, production static deployment, and safe read-only checks.
Production data, credentials, Vercel settings, and Supabase settings were not modified. No database migration was applied.

## 1. Executive security summary

DEVVAULT is a Vite/React single-page application using Supabase Auth, PostgreSQL, Row Level Security, and private Storage buckets. The checked-in code has a strong authorization design on paper: administrator access is based on a confirmed email allowlist in PostgreSQL, user-owned rows use `auth.uid()`, and public catalog RPCs are intended to expose only curated fields.

The repository build and dependency checks pass, and the deployed site currently serves the updated security headers and branding metadata. This report does not declare DEVVAULT completely secure or fully production-ready. Supabase dashboard state, applied migration state, Auth rate limits/CAPTCHA, real authenticated role tests, and mobile/performance behavior on physical devices still require manual verification.

Status summary: `PASS` = verified by this audit, `FAIL` = a checked requirement is currently broken, `NEEDS MANUAL VERIFICATION` = not provable without dashboard/credential/device access, `NOT APPLICABLE` = no matching feature exists. No checked item was classified as `FAIL`; payment processing, webhooks, and AI tool execution are `NOT APPLICABLE` to this codebase.

## 2. Vulnerabilities and risks discovered

| Finding | Severity | Status | Evidence / impact |
| --- | --- | --- | --- |
| Browser SPA sessions cannot be HttpOnly server cookies | Medium | NEEDS MANUAL VERIFICATION | Supabase Auth is initialized in `src/lib/supabase.ts` for a client-rendered SPA. HttpOnly cookies require a server/edge authentication layer. |
| Login cooldown is client-side only | Medium | NEEDS MANUAL VERIFICATION | `src/utils/security.ts` reduces accidental repeated submissions, but an attacker can bypass browser storage. Supabase Auth rate limits/CAPTCHA must be checked in the dashboard. |
| RLS and hardening migration application state is not visible from the repository | High | NEEDS MANUAL VERIFICATION | SQL policies and `202612200001_security_hardening.sql` are present, but this audit did not apply them or access the Supabase dashboard. |
| Public RPC and Storage policy behavior needs authenticated negative testing | High | NEEDS MANUAL VERIFICATION | Static SQL review is positive; anonymous, normal-user, and administrator behavior must be tested against the actual project without modifying data. |
| Production bundle is large | Low | PASS with observation | Vite reports a 742.82 kB minified entry chunk, 179.80 kB gzip, and a chunk-size warning. This is a performance concern, not an authorization vulnerability. |
| CSP Supabase hostname coverage depends on deployment hostname | Medium | NEEDS MANUAL VERIFICATION | CSP allows `*.supabase.co`; confirm the actual Supabase URL is covered if a custom API hostname is used. |

No payment, webhook, AI tool execution, local password database, server API route, or service-role key was found in the checked repository.

## 3. Fixes implemented in the codebase

These changes were already committed in the repository before this report-only pass:

- Added input normalization and HTTPS-only external URL validation.
- Added upload size, MIME, magic-byte, safe filename, and safe storage-path checks.
- Replaced broad public/admin catalog reads with explicit field selections where applicable.
- Restricted book import payloads to an explicit allowlist of columns.
- Configured Supabase Auth with PKCE, automatic refresh, and session persistence.
- Added a short client-side login cooldown; this is not treated as server-side rate limiting.
- Added Supabase hardening SQL to protect ownership/audit fields and minimize public RPC responses.
- Added Vercel HSTS, CSP, frame protection, MIME sniffing protection, referrer policy, and permissions policy headers.
- Added DEVVAULT title, canonical URL, Open Graph/Twitter metadata, JSON-LD, ICO/SVG/PNG favicon assets, Apple icon, and 1200x630 social preview assets.

This audit pass only creates this report and does not add application features or alter the UI.

## 4. Tests performed and results

| Test | Result | Notes |
| --- | --- | --- |
| `npm run build` | PASS | TypeScript build and Vite production build completed successfully. |
| `npm audit --omit=dev --audit-level=high` | PASS | Zero reported vulnerabilities. |
| `git diff --check` | PASS | No whitespace errors in the checked working tree. |
| Tracked environment-file check | PASS | Only `.env.example` is tracked; `.env.local` is ignored. |
| Tracked secret-pattern scan | PASS | No service-role key, private key, or common API secret pattern was printed/found in tracked source. |
| Static SQL/RLS review | PASS | RLS enablement, policies, private buckets, and admin checks are present in setup/migrations. Live application remains unverified. |
| Live HTTP header check | PASS | Production returned 200 and the expected CSP, HSTS, Referrer-Policy, Permissions-Policy, and X-Content-Type-Options headers. |
| Live branding metadata check | PASS | Production returned the DEVVAULT title, canonical URL, OG title, OG image, and 1200x630 dimensions. |
| Live branding assets | PASS | `favicon.ico`, `apple-touch-icon.png`, and `og-preview.png` returned HTTP 200 with expected image content types. |
| Live Supabase API read-only check | NEEDS MANUAL VERIFICATION | No usable local Supabase configuration was available to this audit process; no credentials were requested or printed. |
| Unauthorized admin/API negative tests | NEEDS MANUAL VERIFICATION | Requires controlled test identities and actual Supabase project access. No destructive requests were made. |
| File upload negative tests | NEEDS MANUAL VERIFICATION | Static validation was reviewed; no upload was sent to production. |
| XSS/CSRF/IDOR runtime tests | NEEDS MANUAL VERIFICATION | Requires a deployed test account and safe test records. Static code review found no direct HTML injection sink. |

## 5. Supabase RLS verification

### Code-level verification: PASS

The checked SQL contains:

- RLS enabled for `profiles`, `resources`, `saved_resources`, `roadmap_progress`, `book_categories`, and `books`.
- Public reads limited to published resources/books.
- User profile, saved-resource, and roadmap policies tied to `auth.uid()`.
- Resource/book inserts, updates, deletes, and Storage writes gated by `private.is_admin()`.
- Private Storage buckets with 20 MB limits and allowlisted MIME types.
- Published file reads tied to a matching published database record.
- A private administrator email allowlist and confirmed-email check.
- A hardening migration that prevents changing `created_by` and `created_at` during updates and narrows public search RPC output.

### Live verification: NEEDS MANUAL VERIFICATION

Confirm in Supabase Dashboard that:

1. All listed tables have RLS enabled.
2. The hardening migration has been reviewed and applied if approved.
3. Storage buckets are private and policies match the checked SQL.
4. The administrator allowlist contains only intended confirmed accounts.
5. Anonymous users cannot read drafts or private files.
6. Normal users cannot insert/update/delete catalog records or other users' rows.
7. Administrators can perform only the intended catalog and file operations.

## 6. API and authentication verification

| Area | Status | Assessment |
| --- | --- | --- |
| Supabase publishable key usage | PASS | Browser client references only `VITE_SUPABASE_PUBLISHABLE_KEY`; no service-role key is present in checked source. |
| HTTPS Supabase URL guard | PASS | Client initialization requires an HTTPS Supabase URL. |
| PKCE auth flow | PASS | Configured in `src/lib/supabase.ts`. |
| Server-side admin authorization | NEEDS MANUAL VERIFICATION | Database policies implement it in SQL, but live policies and identity behavior were not tested. |
| IDOR resistance | NEEDS MANUAL VERIFICATION | Client writes include ownership filters/policies; live authorization tests are still required. |
| Password storage | PASS | Passwords are delegated to Supabase Auth and are not stored in DEVVAULT application tables. |
| HttpOnly/Secure/SameSite cookies | NEEDS MANUAL VERIFICATION | This browser SPA does not provide an application server cookie boundary. Review the chosen Supabase Auth deployment model. |
| Brute-force protection | NEEDS MANUAL VERIFICATION | Client cooldown exists; dashboard Auth rate limits and bot protection were not inspected. |
| SQL injection | PASS for reviewed code | Supabase query builder/RPC parameters are used; no raw SQL query construction was found in frontend code. Database RPC behavior still requires live testing. |

## 7. Frontend secret exposure checks

| Check | Status | Result |
| --- | --- | --- |
| `.env.local` tracked by Git | PASS | Only `.env.example` is tracked. |
| Service-role key in frontend source | PASS | No match found in the checked commit. |
| Private key/API token patterns | PASS | No match found in tracked source; actual environment values were not printed. |
| Environment example contains placeholders | PASS | `.env.example` uses placeholder Supabase values only. |
| Secrets in production bundle | NEEDS MANUAL VERIFICATION | Static source review is clean; inspect the deployed bundle and Vercel variable scopes after every configuration change. |
| Git history secret remediation | PASS for checked patterns | No tracked env secret file or service-role/private-key pattern was found in the checked history. Credential-provider history and external GitHub secrets still require owner confirmation. |

## 8. SEO and social-sharing verification

| Check | Status | Result |
| --- | --- | --- |
| Browser title | PASS | Live page returns `DEVVAULT — Everything Developers Need. One Vault.` |
| Meta description | PASS | Present in `index.html`; live deployment should be rechecked after cache expiry. |
| Canonical URL | PASS | Live page returns the configured production canonical URL. |
| Open Graph metadata | PASS | Live OG title/image and image dimensions are present. |
| Twitter/X metadata | PASS | Configured in `index.html`; platform fetch behavior requires external cache/debugger verification. |
| JSON-LD | PASS | WebSite structured data is included in the document head. |
| Favicon/Apple icon | PASS | Live files return HTTP 200 with image content types. |
| WhatsApp/Discord/Telegram/LinkedIn previews | NEEDS MANUAL VERIFICATION | Metadata is live, but each platform's cached preview must be checked or refreshed through its own tooling. |

## 9. Performance and mobile checks

| Check | Status | Result |
| --- | --- | --- |
| Production build | PASS | Build completed without errors. |
| Dependency audit | PASS | No high-severity production dependency findings. |
| Bundle size | NEEDS MANUAL VERIFICATION | Entry bundle is 742.82 kB minified / 179.80 kB gzip and triggers Vite's 500 kB warning. Use Lighthouse or real-user monitoring before declaring performance acceptable. |
| Responsive code structure | PASS | Viewport metadata, Tailwind responsive classes, mobile navigation, and reduced-motion styles are present. |
| Real mobile layout | NEEDS MANUAL VERIFICATION | No physical-device/browser emulation audit was run. Test iOS Safari, Android Chrome, keyboard navigation, modals, upload controls, and external PDF viewers. |
| Accessibility | NEEDS MANUAL VERIFICATION | Several labels, dialog roles, and focus styles are present, but a complete axe/Lighthouse/manual screen-reader pass was not run. |

## 10. Remaining risks

- Database and Storage policy state cannot be proven from checked-in SQL alone.
- True server-side rate limiting, HttpOnly session cookies, and server-side privileged API boundaries are not provided by this SPA architecture.
- The client-side upload signature check can be bypassed by a custom request; Storage policy/MIME enforcement and server-side file inspection remain important.
- The CSP may need an additional `connect-src` origin if the Supabase project uses a nonstandard hostname.
- The production bundle is large and needs measured performance optimization if real-device metrics are poor.
- Social platforms may cache old previews even though the live metadata is updated.
- No destructive or authenticated negative test was performed against production.

## 11. Manual deployment and verification instructions

1. Review, then manually apply `supabase/migrations/202612200001_security_hardening.sql` in the intended Supabase project. Do not run it against production without approval and a rollback plan.
2. In Supabase Auth, verify email confirmation, Site URL, redirect URLs, password policy, rate limits, and CAPTCHA/bot controls.
3. In Supabase Database and Storage, verify RLS and bucket policies using separate anonymous, standard-user, and administrator test identities.
4. In Vercel, verify `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` are configured in the correct environment scopes. Never add a service-role key to a `VITE_*` variable.
5. Deploy the approved Git commit and verify:
   - `curl -I https://dev-vault-black-five.vercel.app/`
   - `/favicon.ico`
   - `/apple-touch-icon.png`
   - `/og-preview.png`
   - browser title, canonical, OG/Twitter tags, and JSON-LD
6. Use LinkedIn Post Inspector and the relevant WhatsApp/Discord/Telegram preview workflows to refresh cached cards.
7. Run Lighthouse/axe and a real-device mobile pass before final release approval.

## 12. Final production-readiness assessment

**Overall status: NEEDS MANUAL VERIFICATION**

The code-level build, dependency, secret-pattern, branding, and live-header checks passed. That is not sufficient to declare DEVVAULT completely secure or production-ready. Release approval should wait for confirmed Supabase RLS/Storage/Auth dashboard settings, safe authenticated negative tests, mobile/accessibility testing, and measured performance results.

