# CBT Phase 3: results and review

## Added routes
- `/exam-practice/result/[attemptId]`: post-submit score summary, correctness breakdown and review link.
- `/exam-practice/review/[attemptId]`: every submitted question, selected/correct option, explanations, status filters and bookmarks.

## Access and data
- Both routes call the Phase 1 `cbt_get_attempt_result` and `cbt_get_attempt_review` authenticated Supabase RPCs.
- The server functions check that the caller owns the attempt and it is already submitted.
- The review page uses the Phase 1 `cbt_toggle_bookmark` RPC for owned bookmark writes, and RLS to read the user's bookmarks.
- Correct answers are not embedded in the Phase 2 test page.
- The results page uses an explicitly labeled **50% practice benchmark** rather than claiming a university grade.

## Manual verification before production
1. Apply previously approved migrations only in an **isolated staging Supabase project** first. Phase 3 itself adds no migration.
2. Start a CBT exam as account A; submit it and confirm result breakdown sums to total questions.
3. Open the review page. Verify correct answer, selected answer and optional explanation for correct, wrong and unanswered questions.
4. Test the filter tabs and bookmark/unbookmark.
5. Attempt to open A's result/review as account B or while logged out. Data must not be visible.
6. Attempt to view review before submission; it must be rejected by the RPC.
7. Verify layout at mobile 360px and keyboard controls.
8. Confirm the site-wide TobixAI widget does not appear on test, result or review routes. Global widget changes were reserved for Phase 4.
9. Validate build and TypeScript checks in CI. No build/staging test has run during this GitHub-only implementation.

## Current rollout status
- Existing /exam-practice discovery and legacy exam pages remain unchanged.
- The new start/test/results/review paths exist in separate route groups, but navigation to them from the main Study homepage belongs to Phase 4.
- Merging to main can trigger a connected CI/Vercel deployment, depending on project configuration. **Do not merge until you're ready to review deployment behavior.**
- Live Supabase was not accessed or modified for Phase 3.
