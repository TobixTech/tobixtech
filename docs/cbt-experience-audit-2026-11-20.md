# CBT experience audit, 20 Nov 2026

## Confirmed from existing code

- Manual submit uses a two-button confirmation modal showing answered/unanswered counts; timer expiry automatically submits.
- Classic attempt route POST rejects `is_frozen` exams with HTTP 423; the exam page displays a frozen archive screen.
- Classic scoring is performed on the server, not by the browser; question IDs and answers are saved under an attempt.
- The classic attempts history page retrieves persisted records from the server. Student feedback uses the existing `student_feedback` table.

## Changes in this PR

- Fisher-Yates shuffle seeded from the saved attempt ID: each new attempt receives its own deterministic question order, stable on refresh/resume; review and question navigator use the same order. Correct answer letters are unchanged, preventing mismatches.
- Catalogue lists available exams before frozen semester archives, uses a muted frozen-card appearance and an archive label, and reports available versus frozen counts separately.
- Hero selection prefers an available exam over frozen ones.

## Database read-only audit

- 16 published and unfrozen exams, 15 published and frozen; 2 unpublished/unfrozen, 1 unpublished/frozen.
- 34 classic attempts: 20 status `failed`, 5 `submitted`, 9 `in_progress`; all 25 completed have scores, no invalid correct+wrong+unanswered breakdown and no out-of-range percentage.
- `failed` appears to be a legitimate final grade/status and should not be assumed to mean a request failed.

## Still needs browser QA before deployment

1. Open two new attempts and confirm differing order; refresh each and verify stable order and saved answers.
2. Confirm manual submit modal can cancel, cannot double-submit, and timeout submits correctly.
3. Compare server score and topic breakdown against known answer sheets, including zero answers and all-correct.
4. Confirm attempt history is scoped to the student's profile and remains accessible for frozen exams.
5. Submit a student rating and a problem report; verify admin feedback moderation and no public exposure of private contact details.
6. Verify frozen exams cannot be started by calling the API directly and unfrozen exams remain accessible.
7. Run project build/type checks and browser tests in deployment environment. This PR has not been verified in a running browser.

No freeze flags or publication settings were changed by this PR.
