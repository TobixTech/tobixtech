# CBT submission, student modal, and empty-exam repair

## Reported screenshots
- `/exam-practice/attempts` shows a "New CBT" sign-in CTA that incorrectly links to the confidential admin-only `/auth/login`.
- The saved attempt at `/exam-practice/ae72c3e3-6cf7-4716-bf74-f765726d1cd8?attempt=15367e46-5fe7-41eb-b8cd-c8a6a63df017` shows 404.
- One-click "Submit exam" can finalize without confirming unanswered questions.
- On the attempted Mathematics exam, the live DB query confirms `published=true`, metadata `total_questions=10`, but there are **zero actual practice_questions**. Attempt exists and belongs to that exam.

## Changes in this PR
1. Both manual submission actions in classic CBT open a two-action confirmation dialog. It displays answered/unanswered counts and remaining time. **Automatic deadline submission remains automatic**.
2. The new account-based CBT submit button likewise opens a confirmation dialog, without changing the server-side scoring RPC or offline-sync checks.
3. The original `EmailGateModal` (register/recover student device profile) replaces the student-facing admin login CTA in the history screen. New CBT start/test pages also no longer link to the admin login.
4. **Auth boundary preserved:** the modal creates/recovers an existing classic device-linked profile. It does *not* issue a Supabase Auth session for the new account-based CBT. New CBT screens explain this honestly; no fake successful login is claimed.
5. Classic exam history now marks empty, removed, or unpublished exam sets as unavailable, preserving past records without linking students to dead ends.
6. The classic exam page renders an informative empty-exam screen for a published exam with no questions, instead of offering a blank test.
7. The Study catalog now checks actual question counts in `practice_questions` before offering a playable published exam card. Stale stored counts no longer make empty exams appear playable.
8. History-page top spacing is adjusted to avoid overlapping the fixed site navigation.
9. Added `scripts/check-cbt-student-flow.mjs` to check the intended source-level contracts.

## Rollout and verification
- This is a **review-only PR**. User deploys/merges.
- No Supabase records or schema were changed. Queries used for diagnosis were read-only.
- Preview must build; source-level checks do not replace browser UI checks.
- At mobile 360px and desktop, open a normal classic exam, choose a few answers, and click both submit buttons: confirmation must be shown, Cancel must keep the test open.
- Let a timed test reach zero on staging: automatic submission must not be blocked by the modal.
- Open attempts as a student without a connected profile: original student EmailGateModal must appear, never the confidential admin portal.
- Open the exact Mathematics attempt: the history record should explain that its question set is empty and not open a 404; directly opening the exam should show a friendly unavailable state.
- Verify existing BIO/CSC sets with real questions still start, autosave, resume, submit, and review.
- Run `node scripts/check-cbt-student-flow.mjs`, `pnpm exec tsc --noEmit`, and a real Next.js build. Run authenticated staging tests separately.

## Follow-up not included
- To make the new account-based CBT genuinely usable with the student registration modal, implement a real Supabase Auth identity/sign-in strategy; device profile recovery alone does not authenticate an `auth.uid()`-scoped RPC.
