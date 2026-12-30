# Database Backup Guide (DevVault / Supabase)

## Status
- Automated daily backup is **NOT VERIFIED** as operational in this environment.
- Reason: no Supabase dashboard/API access and no backup secrets configured in this workspace/CI run.

## 1) Check existing Supabase backups first (preferred)
In Supabase Dashboard:
1. Project Settings / Database / Backups.
2. Confirm plan capability:
   - Free: daily backups may be limited/unavailable depending on plan; verify exact current plan.
   - Pro+: automated backups/PITR available per plan.
3. Record retention period and restore point objective (RPO/RTO).

Do not claim backups are active until confirmed in dashboard.

## 2) Free fallback: scheduled pg_dump via GitHub Actions
This repo includes .github/workflows/db-backup.yml as a template.

### Required GitHub secrets (never commit)
- SUPABASE_DB_URL - production Postgres connection string (use read-only/backup-appropriate credentials where possible).
- Optional: BACKUP_ENCRYPTION_PASSPHRASE - if you add encryption step.

### What it does
- Runs daily on schedule.
- Dumps schema + data using pg_dump.
- Compresses backup artifact.
- Stores artifact in GitHub Actions artifacts (short retention by default; configure per needs).

### Hardening recommendations
- Use least-privilege DB credentials.
- Store backups in encrypted offsite storage (S3/R2/B2) with restricted access.
- Enable bucket/object retention lock/versioning where supported.
- Do not store backups in git.
- Keep retention policy documented (e.g. 14 daily, 8 weekly).

## 3) Restore procedure (safe test)
**Never restore over production first.**

1. Create a fresh Supabase test/staging project or local Postgres instance.
2. Download backup artifact.
3. Restore:
   `ash
   # example (local/test postgres)
   pg_restore --clean --if-exists --no-owner --no-privileges -d "" backup.dump
   `
   or for SQL format:
   `ash
   psql "" -f backup.sql
   `
4. Verify:
   - tables exist (profiles, esources, saved_resources, oadmap_progress, etc.)
   - row counts match expected snapshot
   - auth-linked IDs/relations are intact
   - RLS policies present
   - app can read published resources and user-owned data
5. Record restore test date/result in this file.

## 4) Restore verification log
| Date | Backup source | Restore target | Result | Notes |
|---|---|---|---|---|
| NOT VERIFIED | NOT VERIFIED | NOT VERIFIED | NOT VERIFIED | No secrets/access to run backup or restore test in this environment. |

## 5) Manual action required
- Configure Supabase backup or GitHub secrets for workflow.
- Run workflow manually once.
- Perform restore test to non-production target.
- Update this document with evidence.
