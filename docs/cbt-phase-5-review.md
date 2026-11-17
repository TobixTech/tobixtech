# CBT Phase 5 review: personal study tools and resilience

This PR is stacked on Phase 4, which is stacked on Phase 3. It is NOT ready to merge directly into main while those PRs are open.

## Added
- `/exam-practice/bookmarks`: owner-only saved question library, removal controls, links to course pages. It does NOT return answer keys or explanations.
- `/exam-practice/attempts`: owner-only last 30 attempts with resume / results links.
- `lib/cbt/catalog.ts` and Study homepage from previous phases remain unchanged except links to these two tools.
- New staging-only migrations:
  - `20261117000003_cbt_student_library.sql`: `cbt_get_bookmarks()` and `cbt_get_recent_attempts(integer)` RPCs with explicit auth.uid() checks.
  - `20261117000004_cbt_expired_attempt_resume.sql`: permits fetching question text/options after a timed attempt expires, without permitting answer changes or leaking correctness. Enables the previous test screen to load and submit saved answers after refresh.

## Safety and rollout
- No production database writes or deployments were performed here.
- Existing 339 published questions have not been edited or deleted.
- New SQL migrations are **files only**.
- Existing `cbt_save_answer` still rejects answer writes after the deadline.
- `cbt_get_attempt_review` still denies review until a completed submission.
- Do not merge or run on production until staging smoke tests succeed.

## Required staging checks
1. Install Phase 1 through Phase 5 migrations on a nonproduction Supabase clone **in order**.
2. Compare old and new question counts by exam set and verify exactly 4 options and 1 correct option each.
3. As student A, bookmark a reviewed question and see it on Saved Questions, then remove it.
4. As student B, verify A's bookmarks and attempts cannot be listed.
5. Start as A, save answers, reload and confirm recent attempts can resume. Submit and see the score link.
6. Force a timed attempt to expire, refresh, ensure question text/options still load but `cbt_save_answer` rejects new changes, then submit previously saved answers.
7. Sign out and confirm both personal pages require login.
8. Verify button sizes and text wrapping on 360px phone screens.
9. Run `npm run build` and `npm run lint` in an installed checkout, and test all affected routes. CI/build was NOT run during this GitHub-only implementation.

## Known remaining gaps
- Phase 2 offline queue may contain unsynced answers when the timer expires. The server rightly rejects these late changes; the UI currently blocks submission while such a queue remains. This needs a dedicated reconciliation/expiry handling test and fix before production.
- The site-wide navigation from Phase 4 requires full QA across accommodation and admin pages.
- The legacy exam system remains active and has a different authentication model; do not retire it without a planned migration.
- No automatic UI tests have been added yet.
