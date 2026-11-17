# TobixFuoye Phase 4: Study discovery and navigation review

## Branch / dependency
- Branch: `feat/cbt-phase-4-study-discovery`, based on `feat/cbt-phase-3-results-review`.
- Phase 3 PR #131 must be reviewed and merged before merging Phase 4. This PR should target the Phase 3 branch until then.
- No live Supabase SQL was executed, no deployment was triggered by this implementation.

## Changes
1. `/exam-practice`: calm mobile-first study landing page; searchable School > Department > Level > Course filters.
2. `/exam-practice/course/[courseId]`: published question sets, total question counts, durations and entry links.
3. `lib/cbt/catalog.ts`: server-side published-only catalog loader; falls back to existing `practice_exams` if new CBT tables have not been migrated. No correct answers or question explanations are sent by this catalog.
4. `components/navigation.tsx`: single navigation system with Home, Housing, Study, Roommates, Me. Desktop top bar; mobile fixed bottom tabs. Removes existing floating pill.
5. Study start, test, result and review screens receive extra desktop top clearance and mobile footer clearance.

## Compatibility and limitations
- Legacy published exams remain discoverable and link to the old attempt flow when the new CBT schema does not exist.
- Once CBT tables exist, the page lists published CBT sets and links to new authenticated tests.
- Existing logged-in **device profile** is not interchangeable with a Supabase Auth user. New tests require auth; inspect the sign-in experience before switching students.
- `Me` links to the existing `/auth/login` route as a temporary account entry point. Building a complete account dashboard is outside Phase 4.
- The nav change is **site-wide**, so review Housing, Roommates, Home, authentication, admin, and payment pages visually before deployment.
- No global TobixAI widget is mounted in `app/layout.tsx`; new test/result/review routes contain no AI controls.
- No new libraries installed.
- Existing study resources remain available at `/study-resources`.

## Checks before merging
1. Check Phase 1 migrations and Phase 2 resume migration on staging only; confirm backfill row counts and published sets.
2. Confirm `/exam-practice` loads with migrated CBT tables. Verify School > Department > Level filters and searches.
3. Confirm fallback to legacy exam discovery if CBT tables do not exist. Old question sets must open as before.
4. Open a course, start a new CBT, answer, submit, view result and review. Authenticated flow and owner checks must work.
5. Check mobile width 360px for nav and card text, keyboard focus, and sticky browser bars.
6. Check top navigation on desktop and mobile bottom tabs on every major site area.
7. Check `/payment/*` still hides site navigation.
8. Check that no AI appears on CBT test/result/review.
9. Run `npm run build` and `npm run lint` in a checked-out workspace, plus staging integration tests. These have **not** been run by this GitHub-only implementation.
10. Check Vercel deployment automation before merging to a production-linked branch.

## Rollout
Review Phase 3 PR #131 first. This Phase 4 PR is review-only until staging validation. No production DB changes are authorized.
