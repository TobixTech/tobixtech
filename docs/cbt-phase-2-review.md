# Phase 2: CBT test engine review

Branch: `feat/cbt-phase-2-test-engine`. This phase is **not** deployed or applied to Supabase.

## Changed
- `supabase/migrations/20261117000002_cbt_attempt_resume.sql`: private owner-checked resume RPC `cbt_get_attempt_state`; returns saved *selected* option IDs, never correctness.
- `app/exam-practice/start/[examSetId]/page.tsx`: authenticated practice/exam start flow.
- `app/exam-practice/test/[attemptId]/page.tsx`: mobile-first one-at-a-time CBT test with server deadline, question navigator, local pending-answer queue, reconnect/interval sync, practice feedback, and submission.
- Reuses the Phase 1 `cbt_start_attempt`, `cbt_get_attempt_questions`, `cbt_save_answer`, and `cbt_submit_attempt` RPCs. No new dependencies.

## Deliberate boundaries
- Legacy /exam-practice and /exam-practice/[id] remain unchanged, as do all old exam questions.
- The new route can be entered manually using a published CBT set UUID at /exam-practice/start/<examSetId>. Course listing/navigation is Phase 4.
- Results and review routes are Phase 3. Submission redirects to /exam-practice/result/[attemptId], which will not exist until Phase 3.
- New flow needs a real Supabase-authenticated user, not the legacy device/profile identity.
- Browser localStorage holds only selected question/option IDs, keyed by attempt ID. Server validates ownership, deadline and option membership.
- UI timer is informative; Phase 1 RPC enforces the actual deadline.

## Required checks before applying/merging
1. Apply Phase 1 migrations then this Phase 2 migration to an isolated staging database. **Do not use live Supabase.**
2. Confirm published CBT sets and options were backfilled correctly (the current user's live DB has not been touched in this phase).
3. Authenticate as user A, start test, save two answers, refresh, confirm both are restored, and complete another question.
4. Go offline, choose an answer, reload, reconnect, confirm queue syncs; submit only when queue is empty.
5. Start as user B; confirm B cannot fetch, edit or submit A's attempt.
6. Expire a timed exam; confirm the database refuses new answer changes. Confirm server submit still finalizes saved answers.
7. In practice mode, confirm feedback appears after save. In exam mode confirm no correct-answer or explanation fields are exposed.
8. Check mobile at 360px; buttons at least 44px high, question text and option labels wrapping.
9. Confirm no AI widget is injected on /exam-practice/test/* at site layout level. This phase does not change the existing global AI widget mounting.
10. The test screen is **not a complete release** without Phase 3 result/review pages, route-level AI exclusion, and integration tests. Do not merge/deploy until these dependencies are addressed.

## Potential limitations
- A submitted attempt is redirected to a not-yet-built Phase 3 results page.
- Client countdown uses its local clock to display remaining time; all server rules use server time.
- Offline queue requires this browser's localStorage and is device-local until synced.
- This branch has not been executed against staging and no automated build is confirmed.
