# Student CBT progress and per-attempt question shuffle

## Why this exists
TobixFuoye has two different CBT engines:
- **Classic exams:** use public.practice_exams, practice_questions, exam_attempts, exam_answers and device/email-linked user_profiles.
- **New CBT:** uses auth.uid()-scoped functions and a separate Supabase Auth account; the existing student EmailGateModal does NOT sign into that account.

This PR provides a useful student dashboard **for classic CBT records** without inventing a second identity, and shuffles questions in BOTH engines.

## Implemented
1. Stable random per-attempt question sequence. The ID of the attempt seeds a deterministic Fisher–Yates shuffle, so it changes on a new attempt, but **never** changes during refresh, resume, or review of that attempt. Option and question IDs remain unchanged. Do not shuffle options without remapping answer keys.
2. New CBT remembers the last viewed question in device-local storage so refreshes do not return to question one.
3. `/exam-practice/progress` shows real classic profile stats: completed exams, average, best score, answered questions, score graph, time, subject performance, recent sessions, and resume links.
4. Topic insights are calculated from correct/incorrect **submitted** answer rows and topic names; only the latest 12 completed attempts are analyzed for these insights. Topics with fewer than 3 answers are not presented as weak.
5. Seven-day practice calendar and a transparent **three-exams-per-week goal**. Milestones are computed from real records: first exam, five exams, best score >= 80%, and three active practice days this week.
6. Progress can be opened from the Study homepage, student profile menu, classic exam results, and CBT history.
7. Progress API is read-only, validates device profile as the pre-existing history API does, filters by exact user_profiles.id, does not return answer keys, and uses `Cache-Control: private, no-store`.
8. Mobile-first UI and accessible text alternatives for score charts, with honest loading/empty/error states. No new dependency.

## Important scope and security
- The profile page **does not** combine New CBT Supabase Auth statistics with classic device-profile statistics. Identity linking needs explicit auth architecture and the user's separate approval.
- The existing legacy identity model (device fingerprint + email) is **not a secure replacement for authenticated sessions** and cannot be described as verified cross-device private sync. Further authentication work is required before broader profile sharing.
- Stats analyze up to 250 latest classic attempts; if more exist, UI explicitly explains the window.
- Topic insight calculations cover up to 12 recent submitted attempts, not lifetime mastery. If source data is partial or unavailable, UI displays the limitation rather than making up percentages.
- No live database changes, migrations, or data deletions; all stats derive from existing records.
- The user's active session is not changed by the shuffle; no question/option IDs or grades are edited.

## Release verification before production
- Run `node --experimental-strip-types scripts/check-cbt-progress.mjs` (Node 22+).
- Run `pnpm exec tsc --noEmit`, `pnpm run build` and lint for modified files.
- On staging with a separate database, start two attempts at the same exam; question order should differ in general.
- For a particular attempt, refresh at question 8; the question order and answer selection must remain unchanged. The new CBT should return to question 8.
- Verify submitting and reviewing both modes produces correct grades despite changed display order.
- Verify classic profile stats don't mix across device profiles. Confirm no student sees another student's data.
- Test new user (no attempts), long history, missing topic data, offline and mobile at 360px.
- Test routes `/exam-practice/progress`, `/exam-practice/attempts`, classic /[id], new /test/[attemptId], and new /review/[attemptId].
- Do not deploy this without preview checks.

## Possible later work (NOT implemented here)
Verified account linking, secure cross-device sync, spaced repetition, revision reminders, optional weekly goals, exports, instructor progress reports, and adaptive practice exams require separate product/security reviews.
