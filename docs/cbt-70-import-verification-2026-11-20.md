# CBT 70-question import verification — 2026-11-20

## Executed in connected Supabase project
- SQL source: user-approved `cbt_70_draft_import.sql` from conversation.
- Imported 2 draft exams and 70 questions via `execute_sql`, transaction committed.
- MTH 101 original practice set `1dff9021-2f4b-42cb-9737-c4b6d90e1c01`: **20/20** questions, `published=false`.
- AMS 103 original practice set `1dff9021-2f4b-42cb-9737-c4b6d90e1c02`: **50/50** questions, `published=false`.
- Verified counts with database join after execution. Existing published exams were not modified.
- Local CSV basic validation: 70 unique stems, four distinct choices per question, all fields present. This is not independent academic verification.

## Curriculum check
- FUOYE official Business Administration page lists AMS 103 (Introduction to Computers), 100 level, first semester, 2 units: https://fuoye.edu.ng/rt-department/department-of-business-administration/
- FUOYE distance-learning page lists AMS 103 (Introduction to Computing) and syllabus information: https://fuoye.edu.ng/distance-learning/
- FUOYE faculty course page includes AMS 103 learning outcomes: https://fuoye.edu.ng/rt-faculty/faculty-of-template/
- The AMS 103 bank covers hardware, software, OS, number systems, algorithms, office tools, internet and security. Gaps relative to the stated curriculum include computer history, analogue/digital/hybrid systems, humanware, information processing in business and practical computing tasks. Expand topic coverage before claiming comprehensive syllabus alignment.
- MTH 101 draft covers indices, logarithms, quadratics, sets, functions, trigonometry and sequences. Verify the particular faculty/department course outline before asserting full alignment.

## Release gate
- Drafts must remain unpublished until subject-matter review, duplicate checks against existing published questions, syllabus mapping, and student-facing QA.
- All 70 are original practice items, **not authenticated FUOYE past examination questions**.
