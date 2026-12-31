# DevVault — Full Security Audit

**Date:** 2026-12-31
**Repository:** `agarwaljay716/DevVault` — branch `arena/ab66bff3-devvault` (base `d029803`)
**Stack audited:** Next.js 16.5.3 (App Router) · React 19 · TypeScript 5 · Supabase (Auth + Postgres RLS + Storage) · Vercel
**Repository visibility:** **PUBLIC** (confirmed via GitHub API) — this materially raises the impact of several findings below.

---

## 1. Executive summary

The application's **authorization core is in unusually good shape**. Row Level Security is enabled on every public table, every `SECURITY DEFINER` function pins `search_path = ''`, admin identity is derived from `auth.users` / a server-only allowlist rather than client-supplied metadata, and the privilege-escalation path through `profiles.role` is closed by column-level grants. I found **no critical vulnerability, no authentication bypass, no privilege-escalation path, and no leaked credential** — in the working tree or in git history.

The real risks are **operational and configuration-level**, not exploit-chain-level:

1. The **database backup workflow has never worked** — it fails its own precheck in ~12 s (last run failed ~10 h ago, 0 artifacts ever produced). There is effectively **no backup coverage** today.
2. Once fixed, that workflow would upload a **full database dump (including `auth.users` — emails and bcrypt password hashes) as an unencrypted GitHub Actions artifact** on a **public** repository.
3. `next/image` is configured to accept **any HTTPS host**, turning `/_next/image` into an unauthenticated image-fetch proxy (quota abuse / SSRF-lite / IP disclosure).
4. Rate limiting is an **in-process `Map`**, which does not survive Vercel's serverless fan-out and cold starts.
5. The **owner's personal email is hardcoded** in `supabase/setup.sql` on a public repo whose GitHub handle matches that email.
6. **No CI runs the test suite**, and the `npm test` script itself is broken on Node 22 — so the 19 existing (passing) contract tests never protect `main`.

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 2 |
| Medium | 4 |
| Low | 9 |
| Informational / verified-good | 25 |

**Bottom line:** the code is defensible; the *operations* around it are not. Fix H-1/H-2 (backups) and M-1/M-2 first.

---

## 2. Method

Every finding below was verified against the code in this checkout. Commands actually run:

```bash
npm audit --json                         # dependency CVE scan (180 packages)
git log --all -p | grep -E '<secret patterns>'   # full-history secret scan (1 commit)
grep -rE '<secret regex>' src/ scripts/ supabase/ # working-tree + docs scan
npx tsc --noEmit                         # typecheck (clean)
node --test tests/*.test.mjs             # test suite (19/19 pass)
npm test                                 # documented entrypoint (FAILS — see L-1)
python3 <policy parser>                  # programmatic RLS/policy/SECURITY DEFINER extraction
gh api repos/.../actions/artifacts       # backup artifact exposure check
gh api repos/agarwaljay716/DevVault      # repo visibility check
```

Static review covered: all 13 API route handlers, `server-api.ts`, `proxy.ts` (CSP), `supabase.ts`, `public-content.ts`, `utils/security.ts`, `utils/password.ts`, `utils/googleAuth.ts`, `utils/storage.ts`, `next.config.mjs`, `.github/workflows/`, and all 15 SQL migrations + `setup.sql` (230 RLS policies, 36 `SECURITY DEFINER` functions, 41 tables, 2 views).

---

## 3. High severity

### H-1 — Database backups have never run; recovery posture is effectively zero

**Evidence**

`.github/workflows/db-backup.yml`:

```yaml
env:
  SUPABASE_DB_URL: ${{ secrets.SUPABASE_DB_URL }}
steps:
  - name: Validate secret is configured
    run: |
      if [ -z "" ]; then          # <-- literal empty string, never the env var
        echo "SUPABASE_DB_URL secret is not configured. Backup NOT performed."
        exit 1
      fi
```

`[ -z "" ]` is **always true**, so the job aborts on its first step. The dump step has the same defect:

```yaml
stamp=20261230T152739Z                                   # hardcoded, not generated
pg_dump ... --file="backups/devvault-.dump" ""           # empty connection string
```

Confirmed live: `gh run list --workflow=db-backup.yml` → `completed failure … 12s` (10 h ago), and `actions/artifacts` → `{"total_count":0}`. **No backup has ever been produced.**

**Impact.** The daily 02:30 UTC backup is advertised in `DATABASE_BACKUP_GUIDE.md` and `INCIDENT_RESPONSE_GUIDE.md` but does not exist. Any destructive event (bad migration, accidental `delete`, compromise) is unrecoverable beyond Supabase's own PITR window — which must be separately confirmed on the plan tier in use. A silent backup failure is worse than no backup, because incident response will assume one exists.

**Remediation**

- Use the env var: `if [ -z "${SUPABASE_DB_URL}" ]; then`.
- Replace the hardcoded stamp and empty connection string:
  ```yaml
  stamp=$(date -u +%Y%m%dT%H%M%SZ)
  pg_dump --format=custom --no-owner --no-privileges \
    --file="backups/devvault-${stamp}.dump" "$SUPABASE_DB_URL"
  ```
- Add `if: always()` failure notification, and a **restore-verification** step (`pg_restore --list`) — an unverified dump is not a backup.
- Add a repository rule / scheduled check that alerts when no successful run exists in 48 h.

---

### H-2 — Fixed backup workflow would publish full-database dumps (incl. password hashes) to a public repo

**Evidence** — `.github/workflows/db-backup.yml`:

```yaml
- uses: actions/upload-artifact@v4
  with:
    name: devvault-db-backup
    path: backups/*.dump
    retention-days: 14
```

`pg_dump` of the full database includes schema **and data**: `auth.users` (email addresses, bcrypt hashes, OAuth identities), all `profiles`, `developer_profiles`, `resume_profiles`, `opportunity_listings`, and every user's saved resources / progress / comments.

The repository is **public** (`"private": false`, `"visibility": "public"`). On a public repo, Actions artifacts are downloadable by anyone with **read access to the repository** — which, for a public repo, means everyone. No collaborator status or approval is required.

**Impact.** Latent today only because H-1 prevents any dump from being created. The moment H-1 is fixed as-is, PII and password hashes become publicly pullable, with no audit trail on who downloaded them. This is a data-protection incident waiting for a one-line fix.

**Remediation** (pick one; option A preferred)

- **A. Store off-GitHub:** upload to a private S3/R2/Supabase Storage bucket with SSE + a short lifecycle rule; grant access only to a dedicated IAM principal. Keep artifacts off the platform entirely.
- **B. Encrypt before upload:** `age -r <recipient>` or `gpg --encrypt`, store only ciphertext, keep the private key offline. Retention ≤ 7 days.
- **C. At minimum:** make the artifact non-public by treating it as sensitive, add `retention-days: 1`, and add a step that fails the run if the dump is uploaded unencrypted to a public repo. *(Weakest — do not rely on this.)*
- Whichever you choose: **restrict the dump to what is actually needed** (`--exclude-schema=auth` is not viable for full DR, so prefer full dump + encryption), and never print the connection string (it contains the DB password — use `set +x` / `::add-mask::`).

---

## 4. Medium severity

### M-1 — `next/image` accepts any HTTPS host → unauthenticated image proxy / SSRF-lite

**Evidence** — `next.config.mjs`:

```js
images: {
  formats: ['image/avif','image/webp'],
  remotePatterns: [{ protocol: 'https', hostname: '**' }],
},
```

Any anonymous client can call:

```
GET /_next/image?url=https://attacker-controlled-host/big.jpg&w=3840&q=100
```

and the deployment fetches it server-side, re-encodes it, and streams it back. Wildcard `hostname: '**'` means *any* host on the internet, including third parties who never opted in.

**Impact.** (a) Vercel Image Optimization quota/cost abuse with no auth or rate limit; (b) the deployment becomes a free anonymising proxy — traffic to a victim appears to originate from your infrastructure IPs; (c) blind probing of internal HTTPS endpoints that return image-like content; (d) reputation/reliability risk (Vercel can throttle or block the project).

**Remediation.** Only one remote host is actually used for `next/image` — verified by scanning every `coverImageUrl` in `src/data/*.ts` (250/250 are `covers.openlibrary.org`):

```js
images: {
  formats: ['image/avif', 'image/webp'],
  remotePatterns: [
    { protocol: 'https', hostname: 'covers.openlibrary.org', pathname: '/b/**' },
  ],
},
```

Add `pathname` scoping, and re-audit if you ever introduce a new image host.

---

### M-2 — Rate limiting is per-instance and does not survive serverless fan-out

**Evidence** — `src/lib/server-api.ts`:

```ts
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
export function enforceRateLimit(key: string, limit: number, windowMs: number): boolean { … }
```

A module-level `Map` exists inside **one** lambda instance. Vercel scales horizontally and recycles instances; N concurrent instances allow ~N× the intended limit, and cold starts reset every counter. The opportunistic cleanup (`rateBuckets.size > 5000`) also only fires on the set path.

**Impact.** Limits that look protective in code are reliably bypassable in production for: comments (10/min), flags (5/h), reports (5/5 min), likes (60/min), DOM report submission, and the admin CRUD routes. Practical result is content/DB spam rather than account compromise — Supabase Auth applies its own server-side limits to sign-in, which is why credential brute-force is *not* a consequence here.

**Remediation.**

- Back the limiter with shared state: Upstash Redis (`@upstash/ratelimit`), Vercel KV, or a Postgres table with an atomic `insert … on conflict … returning` counter.
- Key on `user.id` (already done) and keep IP (`getClientIp`) as a secondary key.
- Note `getClientIp` trusts `x-forwarded-for` / `x-real-ip`; correct on Vercel, **spoofable** if ever self-hosted behind a proxy that does not overwrite it. Prefer the platform-provided value.

---

### M-3 — Owner's personal email hardcoded in a public repository

**Evidence** — `supabase/setup.sql` (and the migration lineage):

```sql
insert into private.admin_email_allowlist (email)
values ('agarwaljay716@gmail.com')
on conflict (email) do nothing;
```

The GitHub account is `agarwaljay716` — the email local-part is the GitHub handle. This is public PII and an explicit map from the repo to the **single account that controls the admin panel**.

**Impact.** Targeted phishing, credential stuffing, and password-reset abuse against the one account whose compromise grants full catalog control. Also leaks personal contact data permanently into a public git history (rewriting is required to remove it, since it is committed).

**Remediation.** Seed the allowlist out-of-band, not in versioned SQL:

```sql
-- run manually in the SQL editor, never committed
insert into private.admin_email_allowlist (email) values ('<admin-email>');
```

Better: add a second admin and rotate, so the allowlist is not a single point of failure. Document the bootstrap step in `docs/SECURITY.md` instead of hardcoding it. Also consider that `private.is_admin()` accepts **either** `profiles.role = 'ADMIN'` **or** allowlist membership — two independent grant paths to keep controlled.

---

### M-4 — No continuous dependency / secret monitoring on a public repo

**Evidence.** `npm audit --json` → **0 vulnerabilities** across 180 packages (45 prod / 86 dev / 51 optional) as of today. But there is no evidence of Dependabot, secret scanning, or push protection: `.github/` contains only `workflows/db-backup.yml`; `gh api …/vulnerability-alerts` and `…/secret-scanning/alerts` returned `403` (insufficient token scope — **cannot verify from here**, treat as unknown). The repo's `security_and_analysis` object came back empty.

**Impact.** A clean audit is a point-in-time result. With 45 production packages and no automation, the next CVE (Next.js, `@supabase/supabase-js`, `three`) reaches `main` silently. A public repo also means any accidental secret push is scraped within minutes — push protection is the only reliable defence.

**Remediation** (all in repo Settings → Code security; ~2 min each):
- Enable **Dependabot alerts** + **Dependabot security updates**.
- Enable **Secret scanning** + **Push protection** (free for public repos).
- Add `.github/dependabot.yml` for npm + `github-actions` weekly.
- Add branch protection on `main`: require PR review + passing checks (see L-1).
- Pin third-party actions to commit SHAs (`actions/upload-artifact@v4` → `@<sha>`) — tags are mutable and a supply-chain entry point.

---

## 5. Low severity

| ID | Finding | Evidence / Remediation |
|---|---|---|
| **L-1** | **`npm test` is broken and no CI runs it.** The 19 tests pass but only via a different invocation. | `package.json`: `"test": "node --test tests"` → `Error: Cannot find module '/home/user/DevVault/tests'` on Node 22.22.3 (both `tests` and `tests/`). Works as `node --test tests/*.test.mjs` → **19/19 pass**. Fix the script to `node --test tests/*.test.mjs` (or `"tests/**/*.test.mjs"`) **and** add a CI workflow running `tsc --noEmit` + the suite on every PR. Today `db-backup.yml` is the only workflow, so nothing gates `main`. |
| **L-2** | CSP over-permissive in three directives. | `src/proxy.ts`: `frame-src https:` — the app embeds **no** iframes (verified), so use `frame-src 'none'`. `style-src 'unsafe-inline'` is needed for Next's inline styles but could migrate to hashes. `img-src … https:` is broad and only needed because of M-1; narrowing M-1 lets you tighten this to `covers.openlibrary.org` + `*.supabase.co`. |
| **L-3** | Missing cross-origin isolation headers. | Add `Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Resource-Policy: same-origin`. (`X-Frame-Options: DENY`, `frame-ancestors 'none'`, HSTS, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, `poweredByHeader:false` are all correctly set — good.) |
| **L-4** | Login cooldown is client-side only. | `src/utils/security.ts` `enforceLoginCooldown()` writes to `sessionStorage` — trivially cleared. It is cosmetic UX, not a control. Real protection must come from Supabase Auth rate limits (verify in dashboard). Rename or document it so nobody mistakes it for brute-force defence. |
| **L-5** | Weak password policy. | `src/utils/password.ts`: min 8, one letter + one digit. No maximum length, no blocklist. Consider 12+ chars, an 8 KiB cap (bcrypt DoS guard), and Supabase's *Leaked Password Protection* (HaveIBeenPwned) toggle. |
| **L-6** | `readJsonBody` may buffer an unbounded body. | `src/lib/server-api.ts`: content-length is checked first, but if the header is absent (chunked) it calls `await request.text()` **then** checks length — a 64 KB limit enforced after the allocation. Read with a streamed byte cap instead. Low impact on Vercel (platform body cap) but worth fixing at the source. |
| **L-7** | `roadmap_views` open to anonymous inserts with no rate limit. | Migration `202612230001` grants `insert` on `public.roadmap_views` to **anon**, policy `viewer_id is null or viewer_id = auth.uid()`. Unauthenticated clients can grow the table unboundedly. Add a rate limit or restrict to `authenticated`. |
| **L-8** | `supabase/setup.sql` duplicates the migration lineage. | 4,464 lines vs 3,913 across `migrations/`. Spot-checks match (e.g. the `profiles` role-protection grants appear 3× in both), but maintaining two sources of truth for **security policies** invites drift — a policy fixed in one and not the other is a silent hole. Nominate `migrations/` as canonical, and generate `setup.sql` from it with a checksum test. |
| **L-9** | Access token persisted in `localStorage`. | Supabase default (`persistSession: true` in `src/lib/supabase.ts`). Acceptable **because** there are no XSS sinks (see §7), but it means any future XSS is instant full-account compromise for the token lifetime. Consider shorter JWT expiry and documenting the invariant "no `dangerouslySetInnerHTML` with user data" in `AGENTS.md`. |

Plus hygiene: `.vscode/` contains a large **C/C++ extension config** (`C_Cpp_Runner.*`) unrelated to this TypeScript project — harmless, but it signals a shared/edited workspace config; consider removing from the repo.

---

## 6. Verified-good: what I checked and found sound

These were actively tested for and are **not** present — worth recording so future changes don't regress them.

**Secrets & credentials**
1. No secrets in the working tree (keys, tokens, JWTs, private keys, connection strings, hardcoded passwords).
2. No secrets anywhere in git history — the repo has a **single commit**, and a full `git log --all -p` pattern scan is clean.
3. `.gitignore` correctly excludes `.env`, `.env.*`, `*.pem`, `*.key`, `*.p12`, `*.pfx`, `backups/`, `.vercel/`; the only tracked env file is `.env.example`, which holds placeholders and documents the `NEXT_PUBLIC_*` rule.
4. **No `SUPABASE_SERVICE_ROLE_KEY` / `CRON_SECRET` / `GITHUB_TOKEN` reference anywhere in `src/`** — the service-role key is never bundled client-side.
5. `next.config.mjs` `env` block only inlines the **publishable** key + URL (safe by design).

**Database & authorization** *(the strongest part of the system)*
6. **RLS enabled on all 41 `public` tables.** The only tables without it are `private.admin_email_allowlist` and `private.google_link_intents`, both in the non-exposed `private` schema with `revoke all … from public, anon, authenticated`.
6a. **The one updatable view is correctly hardened.** `public.bookmarks` is a writable view over `public.saved_resources` with `insert`/`delete` granted to `authenticated` — normally a classic RLS-bypass trap (a view runs with its *owner's* privileges and the owner is exempt from RLS). It is safe here because it declares `with (security_invoker = true)`, so base-table RLS and privileges are evaluated as the calling user. Worth preserving as an invariant: any future view granted write access must set `security_invoker = true`.
7. **230 RLS policies parsed**; every write path on catalog tables is gated on `(select private.is_admin())`. No policy grants a write with `using (true)`. The only `using (true)` policies are read-only on genuinely public data (`book_categories`, `dsa_topics`, `roadmaps`, `roadmap_stages`, `roadmap_stage_resources`, `resource_aliases`, `project_likes`).
8. **All 36 `SECURITY DEFINER` functions pin `search_path = ''`** — zero exceptions (programmatically verified). No `search_path` hijack.
9. **No privilege escalation via `profiles.role`.** `private.is_admin()` trusts `profiles.role = 'ADMIN'`, and that is safe because `revoke update on public.profiles from authenticated` is followed by column-scoped `grant update (display_name, focus_role, avatar_color, skill_level)` — `role` is not client-writable. This is the correct pattern and is applied twice (defence in depth).
10. **No privilege escalation at signup.** `handle_new_user()` derives `role` from `private.admin_email_allowlist`, **not** from `raw_user_meta_data` (which is attacker-controlled at signup). `google_id` is only taken from `raw_app_meta_data` when the provider is Google.
11. **No account takeover via OAuth linking.** `handle_google_identity()` requires `email_verified = true`, requires the Google email to **equal** the DevVault account email, and raises on conflicting `profiles.google_id` or a second Google identity (`23505`). Auto-link is therefore gated on verified same-email.
12. `public.users` view excludes `encrypted_password`, is `security_barrier`, filters to `p.id = auth.uid() or private.is_admin()`, is `revoke`d from `public, anon`, and granted only to `authenticated`.
13. Mass-assignment on audit columns is blocked by `protect_devvault_resource_fields()` — `created_by` / `created_at` are restored from `old` on UPDATE, and `updated_at` forced to `now()`.
14. Storage path traversal is rejected at the DB level (`storage_path` / `file_url` cannot start with `/`, contain `..`, or `//`).

**API layer**
15. **Every one of the 13 route handlers authenticates.** Automated check: no handler lacks `requireAdmin` / `requireRequestUser` / `getCachedPublicResources`. `/api/resources` is intentionally public but returns only `status = 'published'` rows through a 1-hour `unstable_cache`.
16. **CSRF is structurally mitigated** — auth is a `Authorization: Bearer <JWT>` header from the Supabase client, not an ambient cookie, so cross-site form posts cannot carry credentials.
17. **No PostgREST filter injection** in `/api/feed`, the one place that builds a raw filter string (`tags.ov.{…}`, `id.in.(…)`). `safeFilterValue` allowlists `[a-zA-Z0-9 _:/+.#-]` and `safeId` allowlists `[a-zA-Z0-9_-]`, excluding `,` `{` `}` `(` `)` — the characters needed to break out.
18. **No raw error leakage.** `safeApiError()` logs detail server-side and returns a fixed public message; all admin/community/export/feed/teams/flags handlers use it.
19. **Input validation is consistently applied**: bounded string lengths, `isUuid()` for real UUIDs, `isSafeId()` for text IDs, enums allowlisted, `safeExternalUrl()` forces `https:` on every stored/rendered external link (admin resources, opportunities, markdown export).
20. **Upload validation**: client-side magic-byte checks (`%PDF`, PNG, JPEG, WebP RIFF/WEBP, ZIP) plus server-side bucket `allowed_mime_types` and `file_size_limit` (20 MB resources/books, 2 MB avatars); storage RLS folder-scopes avatar writes to `(storage.foldername(name))[1] = auth.uid()::text`. SVG is **not** in the avatar allowlist — correctly avoiding the classic stored-XSS vector.

**Frontend**
21. **No XSS sinks.** No user-derived `dangerouslySetInnerHTML`, `innerHTML`, `eval`, `new Function`, or `srcdoc`. The two `dangerouslySetInnerHTML` uses in `layout.tsx` are a static theme-bootstrap IIFE and `JSON.stringify(jsonLd)` over build-time constants (`siteUrl`, static `description`) — no user data. All **20** `target="_blank"` links carry `rel="noopener noreferrer"`. No open redirect: all `redirectTo` / `emailRedirectTo` use `window.location.origin` (verified — no `next`/`return` query param is honoured).
22. **CSP is correctly wired.** `src/proxy.ts` is the Next.js 16 `proxy` convention (renamed from `middleware`), and I confirmed against the bundled Next 16.5.3 docs (`app/api-reference/file-conventions/proxy.md`) that **a default export is supported** — so the nonce + `'strict-dynamic'` CSP does apply. Directives include `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'none'`, `form-action 'self'`, and `upgrade-insecure-requests` in production.

**Static analysis**
23. `npx tsc --noEmit` — **clean**, no errors.
24. `node --test tests/*.test.mjs` — **19/19 passing** (includes RLS/contract assertions on collections, projects, and the auth routes).

---

## 7. Requires dashboard / live-DB access — NOT VERIFIED here

These cannot be established from the repository and should be confirmed manually:

1. **Supabase Auth settings:** "Confirm email" required; minimum password length matches the client policy; **Leaked Password Protection** enabled; Site URL + redirect allowlist restricted to the production domain (a wildcard redirect allowlist enables token theft).
2. **Live RLS state** — assert the migrations are actually applied:
   ```sql
   select relname, relrowsecurity from pg_class
   where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity;
   -- expect: zero rows
   ```
3. **`public.users` view ownership / privilege model** — confirm the live view's owner and that `security_invoker` behaves as the source suggests (it is created without `security_invoker = true`, so it executes with owner privileges and relies on its internal `auth.uid()` predicate).
4. **PITR availability** on the current Supabase plan (the only real recovery path while H-1 stands).
5. **GitHub Code Security settings** — secret scanning, push protection, Dependabot, branch protection on `main` (API returned 403; unknown).
6. **Verified production headers** — `curl -sI https://dev-vault-black-five.vercel.app/` to confirm CSP/HSTS are actually emitted (proxy matcher excludes `_next/static`, which is intended).
7. **Rotate `SUPABASE_DB_URL`** if its value was ever pasted somewhere other than the GitHub secret store — it embeds the database password. It is not in this repo.

---

## 8. Recommended order of work

| # | Action | Effort | Fixes |
|---|---|---|---|
| 1 | Fix `db-backup.yml` precheck + dump command; add restore verification | 15 min | H-1 |
| 2 | Stop shipping dumps to public artifacts — encrypt, or upload to private object storage | 30 min | H-2 |
| 3 | Narrow `images.remotePatterns` to `covers.openlibrary.org` | 2 min | M-1, tightens L-2 |
| 4 | Enable GitHub secret scanning, push protection, Dependabot, branch protection, SHA-pin actions | 10 min | M-4 |
| 5 | Move the admin email out of `setup.sql` into an out-of-band bootstrap step | 15 min | M-3 |
| 6 | Move rate limiting to Redis/KV; fix `npm test`; add a CI workflow (tsc + tests) | 2–4 h | M-2, L-1 |
| 7 | CSP tightening (`frame-src 'none'`), COOP/CORP headers, password policy, `readJsonBody` stream cap, anon `roadmap_views` limit | 1–2 h | L-2…L-7 |
| 8 | Reconcile `setup.sql` against `migrations/`; generate one from the other | 2 h | L-8 |

---

*Report generated by static analysis of the checkout at branch `arena/ab66bff3-devvault`. No live production system was modified or probed beyond read-only GitHub metadata. No credentials were printed during this audit.*
