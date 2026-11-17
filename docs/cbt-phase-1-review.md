# CBT Phase 1 review (do not deploy yet)

Branch: `feat/cbt-phase-1-foundation`

## Included
- Additive isolated CBT schema (`cbt_*` tables) with schools, departments, courses, sets, questions, options, attempts, answers, and bookmarks.
- Backfill from existing `practice_exams` / `practice_questions`, preserving original IDs. Does not delete or alter existing tables. Do not run without first checking the backfill against a local/staging database snapshot.
- Row-level security and explicit removal of direct student access to correct choices and attempts' answers.
- Authenticated RPCs: `cbt_start_attempt`, `cbt_get_attempt_questions`, `cbt_save_answer`, `cbt_submit_attempt`, `cbt_get_attempt_result`, `cbt_get_attempt_review`, `cbt_toggle_bookmark`.
- Transactional service-only `cbt_admin_import_questions`, backed by an authenticated Next.js admin API.
- CSV preview/validation/admin upload UI at `/admin/exam-practice`.

## Important compatibility boundaries
- The **existing** `/exam-practice/[id]` legacy flow is not switched to new tables in Phase 1.
- The legacy exam tables and their current RLS remain unchanged, so the Phase 1 migration does **not** fix vulnerabilities in the old flow. Cutover and old-policy retirement need a coordinated later phase.
- The new admin route permits only Supabase users whose server-controlled `app_metadata.role` equals `admin`. Old `user_metadata.is_admin` is **not accepted** for the new route. Set roles through a trusted administrative process only.
- Migration is stored in the repository for review; it has **not** been applied to a Supabase project.
- Past-question type classification uses existing exam *titles* as a best-effort backfill. Review before migration, especially naming conventions.
- Backfilled published exam sets must be checked for four options and exactly one correct answer per question. New publication changes validate this condition.

## Pre-deployment verification needed
1. Run SQL migrations against an isolated copy of the schema/data, not the live project.
2. Count rows by legacy exam and compare counts to `cbt_exam_sets`, `cbt_questions`, and `cbt_options` (four options per question).
3. Check that anonymous and ordinary authenticated users cannot select `cbt_questions`, `cbt_options`, or `cbt_attempt_answers`.
4. As student A, attempt to read student B's attempt, save their answer, review before submission, and access answers past the server deadline. All must fail.
5. Confirm service role key is only in server-side environment, never in `NEXT_PUBLIC_*` variables.
6. CSV test with commas, quoted newlines, malformed rows, invalid correct answers, and invalid exam set IDs.
7. Confirm admin access using `app_metadata.role=admin`; ordinary users must receive 403.
8. Check timer, autosave, retries and legacy cutover in Phase 2. No new student UI is wired yet.

## CSV template

```csv
question_text,option_a,option_b,option_c,option_d,correct_option,explanation,topic,difficulty
"What is 2 + 2?",2,3,4,5,c,"2 + 2 equals 4",Arithmetic,easy
```

No production deployment or schema changes are part of this branch.
