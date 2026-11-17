# Classic CBT interface improvement
This change targets the **actual existing exam** route `/exam-practice/[id]`, including the CSC 101 past-question link shown in the user's screenshots.

## What visibly changes
- Focus-first dark navy/cyan background, significantly larger exam header and wider work area.
- Redesigned readiness screen with real question count, actual duration, start button and no fabricated metrics.
- Larger readable question text and answer options, responsive progress and clearer selected state.
- More spacious question map and sticky navigator on desktop.
- Result score ring, stronger topic revision cards and clearer answer review.
- Hide desktop header and mobile floating navigation on classic UUID exam pages; keep a prominent Back to Study link.
- Lightweight CSS animations and reduced-motion fallback.

## What does not change
- Live data, questions, time limit, scoring, profile requirement or the existing exam APIs.
- This is a presentation-only modification and does not deploy or migrate a database.
- It does not port the old exams to the new CBT attempt RPC model.

## Verification before production
1. Confirm preview build successful and route responds for a published exam UUID.
2. Exercise pre-start, start, select, next/previous, question map, submit, result and review.
3. Test 360px/mobile and desktop; check text size, panel width, focus and sticky behavior.
4. Ensure the timer still works and no answers are exposed before submission.
5. Confirm reduced-motion CSS disables animations.
6. Compare actual preview screenshots to previous production screenshots, not only code.
