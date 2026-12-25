# DEVVAULT Phase 3 Database (Stage 2)

**Date:** 2026-12-25  
**Migration:** `supabase/migrations/202612260001_phase3_foundation.sql` (additive, idempotent-friendly)  
**Scope:** schema/RLS foundation only. No feature UI/API added in this stage.

## Design principles
- Additive only; no existing table/data removal.
- Reuse existing auth/profile/catalog/progress tables.
- RLS enabled on new user-owned tables.
- Admin-only writes for platform-managed content (opportunities/interview question bank/DSA topic bank/moderation actions).
- Public reads only for explicitly public/published/visible rows.

## New enums
- `content_visibility`, `showcase_status`, `moderation_status`, `report_status`, `opportunity_type`, `dsa_progress_status`.

## New tables

### Community / profiles
- `developer_profiles` (1:1 user) — public profile fields + privacy flags (`is_public`, show_*). No email.
- `showcase_projects` — user-owned project showcase (draft/published/archived + moderation status).
- `project_likes` — unique `(project_id, user_id)`.
- `project_comments` — user-owned comments with moderation status.
- `project_reports` — reporter-owned reports for projects/comments; admin review.
- `discussion_threads`, `discussion_comments` — simple community discussions with moderation.

### Career / learning
- `dsa_topics` — admin-managed topic catalog (external URL allowed, no copied problem statements required).
- `dsa_problem_progress` — user-owned progress/notes/status per topic.
- `interview_questions` — admin-managed/original question bank (active flag).
- `interview_attempts` — user-owned quiz attempts/scores.
- `resume_profiles` — private owner-only resume data (JSONB sections).
- `opportunity_listings` — admin-managed opportunities (published/verified/expiry metadata).

### AI support
- `ai_saved_generations` — user-owned saved AI outputs (structured JSON).
- `ai_usage_logs` — per-user usage logging (minimal metadata).

## RLS summary
- **Owner-only:** `dsa_problem_progress`, `interview_attempts`, `resume_profiles`, `ai_saved_generations` (and user-owned rows in showcase/comments/likes/reports).
- **Public read (restricted):** `developer_profiles` only when `is_public` (or owner/admin); `showcase_projects/comments/threads` only visible/published rows (or owner/admin); `dsa_topics` readable; active `interview_questions` readable; published `opportunity_listings` readable.
- **Admin-managed:** DSA topics, interview questions, opportunities, report moderation updates.

## Notes / follow-ups for Stage 3+
- Add server-side rate limiting/validation for AI endpoints and public posting endpoints.
- Add storage bucket/policies only if screenshots/resume uploads are implemented (avoid unnecessary buckets now).
- Consider admin moderation RPC/view for reports queue in Stage 6.
- Validate SQL in a real Supabase project before production use.
