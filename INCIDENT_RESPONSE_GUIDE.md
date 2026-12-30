# Incident Response Guide (DevVault)

## Purpose
Provide a practical response process for security incidents affecting DevVault (Next.js + Supabase + Vercel).

## Severity levels
- **Critical**: exposed service-role/DB credentials, auth bypass, mass data access, active exploitation.
- **High**: admin access weakness, RLS bypass, stored XSS, leaked private tokens.
- **Medium**: limited data exposure, abusive automation, missing hardening.
- **Low**: minor misconfiguration with low exploitability.

## Immediate response checklist
1. **Contain**
   - Disable affected endpoint/feature if needed.
   - Rotate exposed keys/secrets (Supabase service role, DB password, GitHub tokens, OAuth secrets).
   - Revoke active sessions/tokens if credential/session compromise suspected.
2. **Assess**
   - Identify affected systems: Vercel app, Supabase Auth/DB/storage, GitHub repo/actions.
   - Determine blast radius (users/data/features).
   - Preserve logs/evidence (Vercel logs, Supabase logs, GitHub audit logs).
3. **Eradicate**
   - Patch root cause.
   - Add/verify tests and monitoring.
   - Confirm no secrets remain in code/logs.
4. **Recover**
   - Deploy patched version.
   - Restore from verified backup only if needed.
   - Validate auth, RLS, admin access, and core user flows.
5. **Post-incident**
   - Record timeline, root cause, impact, remediation, follow-ups.

## Credential exposure playbook
If any secret is exposed (chat, commit, logs, screenshot):
- Treat as compromised immediately.
- Rotate in provider (Supabase/GitHub/Vercel/etc.).
- Replace Vercel/GitHub environment secrets.
- Invalidate old tokens/sessions where possible.
- Search git history and remove from future commits (.env must remain ignored).
- If secret was committed, consider history rewrite only with coordinated team plan; still rotate regardless.

## Database/RLS incident playbook
- Disable vulnerable endpoint.
- Review RLS policies for affected tables.
- Check Supabase logs for suspicious reads/writes.
- Verify with two test accounts (owner/non-owner/admin).
- Apply least-privilege policy fix via migration.

## Backup/restore playbook
- Use verified backup only.
- Restore to staging/test first.
- Validate schema, RLS, counts, and app behavior before any production restore.
- Document restore decision and approval.

## Contacts / owners (fill in)
- Product owner: ____________________
- Engineering owner: ____________________
- Supabase admin: ____________________
- Vercel admin: ____________________
- Security contact: ____________________

## Evidence to capture
- Incident ID/date/time
- Reporter
- Affected endpoint/table/user scope
- Logs/screenshots (no secrets)
- Fix commit SHA
- Verification steps/results
