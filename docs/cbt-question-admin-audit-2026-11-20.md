# CBT questions and admin reports audit (20 November 2026)
- Supabase `practice_questions`: 1,562 rows; the public CBT reads exam-specific rows, while the admin Learning Library previously fetched all rows with a single unpaged query, silently truncating at the Supabase row cap (~1,000).
- Fixed admin query to fetch ordered batches of 500 with stable tie-breaking ID and a bounded 100,000-row guard; no existing data changed.
- The exam "Flag for review" button used `localStorage` under `tbx-cbt-flags:<attempt-id>`: a private personal revision bookmark, never an admin report. Renamed it to "Flag for my revision".
- Added separate "Report a question problem to admin" in active CBT and post-exam review. Uses existing rate-limited `/api/student-feedback` (problem, exam-practice), preserving its spam defenses and the existing Admin Feedback Inbox workflow.
- Admin Feedback Inbox includes a deep link to the Learning Library question editor for CBT reports. Direct navigation preselects the target exam and opens its question editor. Reporters cannot edit questions.
- Corrected the review display to use per-attempt `orderedQuestions` instead of the unshuffled original list.
- User-side flag bookmarks stored before this release **do not appear in admin** and are not silently converted into problem reports. Admin only sees reports explicitly submitted by students after this release.
- No database migration and no destructive data updates. Test full inventory, exam editing, report submit, rate limit, admin inbox, deep-link and shuffled result review before merge.
