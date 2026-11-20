# TobixFuoye CBT: evidence-informed learning redesign (November 2026)

## Evidence and patterns
- Retrieval and spaced practice support durable learning: Carpenter, Pan & Butler, Nature Reviews Psychology (2022), https://www.nature.com/articles/s44159-022-00089-1
- Classroom meta-analysis on retrieval, distributed, interleaved practice (2026): https://link.springer.com/article/10.1007/s10648-026-10225-5
- AERO implementation guide: https://www.edresearch.edu.au/guides-resources/practice-guides/spacing-and-retrieval-practice-guide-full-publication
- Moodle quiz modes and deferred vs interactive feedback: https://docs.moodle.org/403/en/Quiz_settings
- Moodle controls for what appears in post-exam review: https://docs.moodle.org/404/en/Adding/updating_a_quiz
- Student anecdote (commercially affiliated; not scientific proof): https://www.reddit.com/r/studytips/comments/1xox5v6/study_smarter_for_exams_3_activerecall_habits/

## UX principles
1. Keep **Mock Exam** separate from **Learn & Practise**. Exam mode is timed and reveals no answers before submission. Study mode allows hints and corrective feedback.
2. Mobile: one question per viewport, large 44px+ touch targets, persistent timer and progress, minimal scrolling, immediate retry after timeout.
3. Answer review: avoid showing all correct choices as an answer-key wall. Offer compact navigation, show one question, student response first, reveal explanation on demand.
4. Make feedback instructional: show *why*, common misconception, worked method, and a short retrieval question before revealing the final answer.
5. Add flag-for-review during attempts; preserve flags per attempt. Current implementation is **device-local only**, not account-synced.
6. Show completion confirmation with unanswered and flagged counts; no accidental one-tap submission.
7. Preserve server-authoritative start time, autosave, offline state, and deadline. An expired attempt must be finalized from pre-deadline saved answers only.
8. Don't invent explanations or mark unverified scanned questions as official.

## Feature roadmap
### P0: safety, correctness and mobile UX
- Verify timed-out attempt finalization on return, including expired server attempts and retry without scrolling.
- Ensure automatic timeout scoring is idempotent and returns completed result on duplicate submissions.
- Add flagged question counts to submit confirmation and question navigator.
- Add explicit sync state and last successful autosave timestamp.
- Test offline reconnect, background tab, reload, wrong device, slow network and 320px screen.

### P1: learning experience
- Three entry modes: Mock Exam, Learn & Practise, Smart Revision.
- Hints and worked examples in learning mode only, not in mock mode.
- Retest missed questions without revealing answers until a new response.
- Spaced review queue (example configurable intervals: 1, 3, 7 days, not a claim of optimality).
- Topic mastery from multiple attempts; avoid treating one good score as mastery.
- Personalized 5/10/20-question practice by course/topic/difficulty.
- Visual maths renderer for LaTeX, graphs, diagrams, with accessible alt text.

### P2: teacher/admin and quality
- Review workflow for imported PDF questions, mathematical notation and answer keys.
- Student report-question button, admin moderation, version history and duplicate detection.
- A/B test score-to-retry completion, question abandonment, hint usefulness, repeat success.
- Accessibility review: screen reader, keyboard, reduced motion, contrast, font scaling.

## Implementation note
This branch implements a **small P0 feature**: flag-for-review control, persisted per attempt in localStorage. It does not yet implement account sync, smart revision scheduling, new practice modes or backend question review.
