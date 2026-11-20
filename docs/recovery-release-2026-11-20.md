# TobixFuoye unified recovery release — 20 November 2026

## Why this recovery exists
The production main branch at `55e5377b781f2c430528345bd4c76fe1903395a0` merges PR #201, which reverts the sitewide Adsterra release from PR #198. The previous PR #200 had already reverted the same update. Open branches for home (#168), about (#169), Smart Revision (#174 and #175), CBT shuffle (#195), maintenance (#199), and academic journey (#170) were not consolidated in production.

## Backup
`backup/production-2026-11-20-pre-recovery` points to the original production main commit as a rollback reference. Never force-push main or delete this branch before a verified recovery release.

## Consolidated on recovery branch
- Original student-journey About page from PR #169, rather than overwriting with a new generic design
- Homepage study-first SEO, animation, responsive CSS from PR #168
- Ad Studio sitewide/native ads and the four approved Adsterra units (Native / 300x250 / 320x50 / 728x90), restored from PR #198
- Admin toggle for welcome promotion duration 10–15s, sitewide ad placements, and CBT catalog inserts after two cards
- Per-page/global Site Availability admin controls from PR #199; maintain admin/API bypass
- CBT per-attempt deterministic Fisher–Yates question order, frozen semester ordering and badges, repeated native slots, pre-exam/post-result ads
- Smart Revision API/pages and Study Resources revision hub from PR #175; review/result improvements from current main preserved
- Department academic journey and shared-course matching from PR #170, without changing database student/exam records
- Source regression check script and GitHub Actions workflow to detect missing critical files/feature markers

## Database state
- Existing `practice_exams`, `practice_questions`, `exam_attempts`, `exam_answers`, `ads` and `ad_placements` data were not deleted/rewritten.
- `site_maintenance_rules` has all initial switches off.
- `ad_network_settings` Adsterra remains disabled; enabling is an explicit admin action after testing.
- `cbt_revision_progress` and `academic_practice_links` already exist in Supabase; schema migration files retained for reproducibility.

## Build blocker (critical)
The current recovery head reports a **Vercel failure linking to `upgradeToPro=build-rate-limit`**. Its latest Ready Vercel preview is an old intermediate commit, not the complete recovery head. GitHub workflow feedback currently reports `startup_failure`. Thus the combined source HAS NOT passed a production build/typecheck/preview QA, and must NOT be presented as production-ready or automatically merged. A green earlier preview does not validate later commits.

## Release gates
1. Resolve Vercel build quota/availability and get a **Ready preview for the exact current recovery HEAD SHA**, then inspect build logs.
2. Run TypeScript check, production build, regression script, access-control tests and check Supabase migrations/state. Check GitHub Actions startup failure.
3. Browser-check homepage and About against screenshots, CBT start/resume/submit/score/review, semester frozen catalogue, Smart Revision, admission department pages, Ad Studio settings, support/feedback, accommodation and payments.
4. Verify 320x50 mobile and 728x90 desktop Adsterra ad rendering, external ad script sandbox behaviour, frequency caps, sitewide ad exclusion from admin/auth/timed CBT, and payouts. Keep external ads disabled until verified.
5. Verify maintenance global, per-page and nested cases with admin and API exemptions; keep all switches off until requested.
6. Compare updated recovery HEAD against current production main again before merge: if main has advanced, rebase/resolve conflicts rather than replacing newer code.
7. Merge one tested recovery PR into main and confirm the custom domain resolves to that exact commit. Do not merge old revert PRs.

## Not auto-included
Some separate experimental branches (full FUOYE curriculum importers, classic CBT progress dashboard #143, unsourced content revisions, unrelated storage fixes) are *not* blindly merged, because they alter common exam/admin pages and can remove newer changes. Review individually after the recovery builds.

