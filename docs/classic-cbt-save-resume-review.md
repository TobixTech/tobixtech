# CBT classic save, resume and saved-study integration
Branch: `feat/cbt-classic-save-and-resume`, stacked on `feat/classic-cbt-premium-screen`.

## Previously broken
- The existing CSC 101 / BIO classic exam created a new `exam_attempts` row each time Start was pressed and had no GET resume or per-answer autosave.
- The `/exam-practice/attempts` page only queried the new account-based CBT RPC and did not list the real profile-based classic attempts.
- Saved Questions depended entirely on the new CBT database migration and displayed an error when missing.
- Published exam cards had no functional Save Exam action.

## Fixed in this branch
1. POST `/api/exam-practice/[id]/attempt/resume` finds the caller's saved attempt by validated device-profile and returns selected answers only while in progress. Completed attempts may return review/answer keys. Profile identity stays in the POST body, not a URL.
2. POST reuses an already in-progress classic attempt instead of duplicating it.
3. PUT autosaves the full current answer sheet, validates selected questions/choices, removes cleared selections and blocks edits after the server deadline.
4. PATCH uses server-saved answers when the timer has expired so late browser-only choices are not counted; it reconciles cleared answers.
5. Classic exam UI restores attempt, choices, current question, and original server start time on refresh. It caches a device-local draft for offline recovery and retries autosave on reconnect.
6. POST `/api/exam-practice/history` and the My CBT Attempts page display real classic attempt history, plus separate account-based attempts if available.
7. Classic published exam cards include Save/Unsave. `/exam-practice/bookmarks` displays saved exams and reviewed classic questions from this browser, even without the new CBT migrations.
8. After completing a classic exam, individual reviewed questions can be saved for later, including explanations and options.

## Critical boundaries
- **No live Supabase database was accessed or modified by this branch.** All changes reuse existing tables; no migration was applied or required for the classic path.
- Classic session ownership is still the pre-existing device-fingerprint/email profile mechanism. It is **not** equivalent to a secure authenticated account. Do not market these attempts as cross-device secure sync.
- Server autosave uses existing `exam_answers`; saving reviewed question bookmarks and exam cards uses browser localStorage only, so they do NOT sync across browsers/devices.
- New account-based `cbt_get_bookmarks` is optional. If the migration is missing, the saved library still functions locally.
- In-flight late network requests, server restarts, concurrent tabs and retries require explicit staging tests. A database transaction/RPC is recommended for stronger atomicity before high-scale rollout.
- New CBT question sets still have their own separate authentication/RPC workflow. Unifying ownership models is future migration work.

## Verification required on staging, not live
1. Use a staging clone with one published 63-question example. Start an attempt and answer three questions.
2. Wait for the page to show **Answers synced**. Reload; verify same attempt id, three answers, and original server countdown.
3. Pick an answer, disconnect. Refresh and reconnect before deadline; verify latest choice syncs to server.
4. Clear all answers while still in time; reload. Verify server has zero selected answers and result scores them unanswered.
5. Open a second browser with a different profile; confirm it cannot access the first profile's saved choices/history.
6. Let time expire with an offline choice. Confirm only previously saved answers are scored.
7. Submit and refresh; confirm the completed result/review returns using the saved attempt id.
8. Open My CBT Attempts; confirm completed and in-progress classic entries and links.
9. Tap Save on a classic exam card, open Saved Study, remove it; repeat with a reviewed question.
10. Check the Saved Study page still works when `cbt_get_bookmarks` RPC is absent.
11. Test 360px mobile and desktop. Build, type-check and lint before merge.
12. Keep service-role key server-side. Review existing device/email profile security before enabling cross-device sharing.

Do not promote this branch to the production domain until the above tests are complete.
