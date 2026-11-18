# TobixFuoye Study: premium experience redesign

## Direction
Build on the original well-designed Study page, not the flat replacement from Phase 4. A deep navy / cyan visual identity, clean contrast, meaningful motion and a clear path from course discovery to post-exam review.

## Competitive references reviewed (November 2026)
- Quizlet's Learn/Test modes show the value of separating learning practice from exam simulation: https://quizlet.com/features/study-modes
- Kahoot's Your Learning page shows the value of a single place to revisit study materials and activities: https://support.kahoot.com/hc/en-us/articles/40053084572573-Your-learning-How-to-find-and-track-your-Kahoot-learning
- Exam.net offers focused one-question-at-a-time assessment and timing: https://exam.net/blog/whats-new-on-the-exam-net-platform-in-january-2024 and https://exam.net/blog/whats-new-on-the-exam-net-platform-in-april-2024
- Testbook organizes tests and performance analysis: https://testbook.com/

These are product references, **not** claims that TobixFuoye has every feature they offer. No adaptive AI, leaderboard, percentile ranking or fake success rate is implemented here.

## Implemented in this PR
1. Premium animated, responsive hero featuring real published question-set metrics and a real exam preview. No hard-coded "students helped" counts.
2. Course pathways with live published CBT courses, searchable by code/subject, filterable by department, and linked to existing course detail pages.
3. The original rich exam-library filters and existing question sets remain accessible.
4. Quick subject chips based on real published exams, plus Continue studying / Saved questions shortcuts.
5. Redesigned course detail page and practice-vs-exam selection; past-question sets are forced to exam mode by server logic and UI.
6. Redesigned result page with a dynamic percentage ring, answer breakdown and clear review CTA.
7. Navigation keeps the original overall visual system, promotes Study, and hides navigation controls on CBT test/result/review screens.
8. Lightweight CSS animations, reduced-motion support, no new runtime dependencies.

## Important
- This PR is stacked on **restore-original-design PR #136** and should be reviewed against that branch. Do not merge this PR before its parent branch is merged or intentionally rebased.
- No live Supabase migrations or deployments performed by the assistant.
- The old device-profile exam route remains available; new CBT routes still require Supabase Auth.
- Existing published questions remain unchanged.

## Acceptance tests before release
- [ ] Verify Phase 1-5 CBT migrations on isolated staging database; never on live project without explicit review.
- [ ] At 360px / 390px / tablet / desktop, inspect hero, CTA, stats, filter chips, course cards, mode chooser and result ring.
- [ ] Test reduced-motion settings: orbital animation, float, reveal and shimmer must stop.
- [ ] Verify desktop top navigation Study link and no nav on test/result/review routes.
- [ ] Confirm original classic exams are still discoverable and playable.
- [ ] Verify that new CBT course cards match actual published data and link to working sets.
- [ ] As a signed-in student: course > set > mode > test > submit > result > review.
- [ ] As anonymous user: starting new CBT prompts login, never grants attempt data.
- [ ] Test timed vs practice feedback and past-question forced exam mode.
- [ ] Run the added Study GitHub Actions checks, then a full build and staging browser smoke tests. GitHub-only edits were not locally built.

## Future enhancements, NOT implemented
- Real performance trends and topic weakness analytics from aggregated submitted answers.
- Question flagging synced to server (requires database changes).
- Genuine spaced repetition based on prior attempt outcomes.
- Course recommendations based on actual enrollment.
- Resource-to-question workflows (PDF question-bank ingest) with quality-review pipeline.

Keep the UI premium but don't ship decorative fake controls.
