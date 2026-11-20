# CBT sourcing audit: 20 courses × minimum 50 Q&A

Date: 2026-11-20. Status: research and gap analysis, **not a completed 1,000-question import**.

## Verified database inventory
Query: published practice_exams JOIN practice_questions GROUP BY course_code.
- GST 102: 154 existing records
- BIO 101: 150
- BIO 102: 126
- GST 104: 67
- CSC 101: 63
- MTH 101: 30 (20 short)
- AMS 103: 0 (50 short)
- MTH / GENERAL MATHEMATICS: 0 (50 short)
- Total: 590 published-question records, **not audited for uniqueness, accuracy or past-paper provenance**.
- CBT catalog tables cbt_courses/cbt_exam_sets are not present in this live Supabase project. Avoid claiming those courses exist.
- Existing student_resources yielded no published course-coded resources in the inspected database.

## Proposed candidate courses (not verified against FUOYE departmental curriculum)
1. GST 102 (existing)
2. BIO 101 (existing)
3. BIO 102 (existing)
4. GST 104 (existing)
5. CSC 101 (existing)
6. MTH 101 (existing)
7. AMS 103 (existing)
8. General Mathematics (existing generic code, not a verified official course)
9. PHY 101 (proposed, requires verification)
10. PHY 102 (proposed, requires verification)
11. CHM 101 (proposed, requires verification)
12. CHM 102 (proposed, requires verification)
13. STA 111 (proposed, requires verification)
14. COS 102 (proposed, requires verification)
15. GST 101 (proposed, requires verification)
16. GST 103 (proposed, requires verification)
17. ENT 101 (proposed, requires verification)
18. MTH 102 (proposed, requires verification)
19. BIO 103 (proposed, requires verification)
20. COS 104 (proposed, requires verification)

These are candidates based on the user's earlier course discussions and adjacent first-year disciplines; do not auto-create official course listings until the curriculum is verified.

## Research sources
- OpenStax https://openstax.org/higher-education : openly licensed introductory textbooks in mathematics, biology, chemistry, physics, statistics, business, and computer science. Generate **original practice questions** from learning objectives; cite the title/chapter. Do not imply these are FUOYE past questions.
- OpenStax science https://openstax.org/new-subjects/science-books
- OpenStax computer science https://www2.openstax.org/openstax-computer-science-2026
- MIT OpenCourseWare https://ocw.mit.edu : course material and some past examinations, but these are **MIT exams, not FUOYE exams**. Verify reuse license and course relevance per resource.
- FUOYE official course outlines and instructor/department approved papers: must be obtained and verified before labelling content as FUOYE past questions.

## Question acceptance rules
- Each item: course, topic, question, four plausible choices, exactly one correct option, concise verified explanation, source title/URL, source type, year/session if authentic, reviewer status.
- No duplicate stems or trivial rewording. Math/physics calculations independently recomputed; units, symbols, and diagrams validated.
- Respect licenses, copyright and provenance. No unauthorized scraping or reproduction of copyrighted past papers.
- Keep imported/generated items **draft** until reviewed. Do not directly bulk-publish 1,000 unverified answers.
- Mark source_type as authentic_past_paper | original_practice; never blur the two.
- First close MTH 101 gap and prepare 50 reviewed questions for one new course as a quality benchmark.
