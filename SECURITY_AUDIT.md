# DEVVAULT security and branding audit

Audited 20 December 2026. This report describes repository changes; Supabase and Vercel dashboard state still require the manual checks below.

## Implemented in this repository

| Area | Finding | Status |
| --- | --- | --- |
| Secrets | Only `VITE_SUPABASE_URL` and the publishable browser key are documented; `.env*` is ignored and no service-role key was found in tracked history. | FIXED AND VERIFIED |
| Admin authorization | Admin UI is only exposed after `is_current_user_admin()`; database policies use the private email allowlist and confirmed email. | FIXED BUT REQUIRES MANUAL VERIFICATION |
| IDOR / ownership | Resource and book writes remain RLS-protected; the hardening migration prevents changing `created_by` and audit timestamps on updates. | FIXED BUT REQUIRES MANUAL VERIFICATION |
| Public data exposure | Public search RPCs in `202612200001_security_hardening.sql` return catalog fields only, excluding creator and audit data. | FIXED BUT REQUIRES MANUAL VERIFICATION |
| Uploads | Browser checks size, MIME, magic bytes, safe filenames, and HTTPS resource URLs. Storage buckets remain private and admin-only for writes. | FIXED BUT REQUIRES MANUAL VERIFICATION |
| Session handling | Supabase uses PKCE and automatic refresh. This is a browser SPA, so Supabase's client session storage is not an HttpOnly cookie. | FIXED BUT REQUIRES MANUAL VERIFICATION |
| Login throttling | A short client cooldown prevents accidental repeated submissions. It is not a substitute for Supabase Auth rate limits. | FIXED BUT REQUIRES MANUAL VERIFICATION |
| Headers | `vercel.json` adds HSTS, CSP, frame protection, MIME sniffing protection, referrer policy, and permissions policy. | FIXED BUT REQUIRES MANUAL VERIFICATION |
| Branding | Updated title, canonical URL, description, Open Graph/Twitter metadata, JSON-LD, ICO/SVG/PNG favicons, Apple icon, and 1200×630 PNG/SVG preview. | FIXED AND VERIFIED |
| Dependencies | `npm audit --omit=dev --audit-level=high` reports zero vulnerabilities. | FIXED AND VERIFIED |

## Manual actions required

1. Run `supabase/migrations/202612200001_security_hardening.sql` in the Supabase SQL Editor after reviewing it. This was intentionally not applied to production from this workspace.
2. In Supabase Auth settings, enable email confirmation, configure the production Site URL and redirect URLs, keep password sign-in rate limits enabled, and enable CAPTCHA/bot protection if signup abuse is observed.
3. Confirm the admin allowlist contains only intended, confirmed administrator emails. Rotate any credential if a secret is ever found in Vercel, GitHub, or local shell history.
4. Deploy and verify response headers with `curl -I https://dev-vault-black-five.vercel.app/`. Verify the CSP against the production Supabase project URL if it is not a `*.supabase.co` hostname.
5. Social networks cache previews. Re-scrape the deployed URL using LinkedIn Post Inspector, Facebook Sharing Debugger, and the relevant Discord/Telegram preview refresh flows after deployment.

## Not applicable / not present

- No local password hashing: passwords are handled by Supabase Auth.
- No payment or webhook flow was found.
- No AI or privileged tool execution was found.
- No server-side API route exists in this Vite SPA, so true HttpOnly session cookies and server-enforced login rate limiting require moving privileged operations behind a server/edge function. Supabase RLS remains the data authorization boundary.

## Verification performed

- `npm run build` passed.
- `npm audit --omit=dev --audit-level=high` passed with zero reported vulnerabilities.
- Tracked-file and Git-history checks found no `.env.local`, service-role key, private key, or API secret pattern.
- Safe static review confirmed admin writes use Supabase RLS and storage buckets are configured private in the checked SQL files.

