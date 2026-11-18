# Restore Study UI: visual regression fix

The Phase 4 rewrite replaced the existing rich Study landing page with a much plainer layout.

## Restored exactly from the pre-Phase-4 branch
- `app/exam-practice/page.tsx`: prior SEO metadata and the original `ExamPracticeClient`.
- `components/navigation.tsx`: prior desktop/mobile site navigation.

The original `app/exam-practice/exam-practice-client.tsx` was never deleted and is still used, so the original hero, card treatments, filters and mobile layout return.

## Preserved
- CBT catalog and course routes in separate files.
- New authenticated CBT start/test/result/review pages.
- Saved questions, recent attempts, and existing question data.
- Supabase migrations remain **files only**; no live DB changes.

## Follow-up
- Reconnect the new CBT flow to the restored premium UI with a design-sensitive change after reviewing the restored appearance, not by replacing the page again.
- Check desktop and 360px mobile manually. The pre-Phase-4 navigation includes the earlier floating dock.
- Run the build and lint checks. This PR hasn't been built in CI yet.
- This is code only. Deployment is user's decision.
