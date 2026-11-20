# Visual MTH 101 ingestion

## What this adds
- `practice_question_visuals` stores source page, alt text, private image path and review state.
- Private Supabase Storage bucket `practice-math-figures`; no public storage policies.
- `/admin/visual-math`: admin crops scanned PDF page screenshots, previews and uploads to an unpublished question UUID.
- `/api/admin/practice-visuals`: requires `requireCbtAdmin`, validates image signature/size, checks that the parent exam is unpublished, and rolls back storage on DB failure.
- The existing classic CBT exam page signs **reviewed** figures only for published exams, and the student UI displays them during practice and review.
- `MathGraph` SVG renderer for coordinate axes, polynomial curves, line segments and labelled points. This is a deterministic drawing tool, not an AI-generated image.

## Ingestion workflow
1. Render the source PDF page as a high-resolution image.
2. Identify each question, subpart and diagram, with source PDF page.
3. Transcribe mathematics in text/LaTeX and write four suitable answer options if adapting to MCQ. Preserve the original question separately; never imply an adaptation is a verbatim historical MCQ.
4. Independently check calculations, options and worked solution. Record uncertainties and source discrepancies.
5. Save the question as draft in `practice_questions`, then use `/admin/visual-math` to crop figures and attach them to its UUID.
6. A reviewer marks `practice_question_visuals.transcription_status='reviewed'` only after checking the image and rights. The exam remains unpublished until every question is approved.
7. On publication, the student exam page signs the private image URLs, and renders the reviewed figures without exposing answers.

## Scope and provenance
The source is Eben's scanned 125-page **MATH 101 / FASC 101** historical booklet, not verified as a FUOYE paper. PDF pages 2-25 contain historical question sheets, followed by worked solutions. This branch does **not** claim to have transcribed or validated every paper. The existing 11 MTH 101 adaptations remain unpublished. The scanned review images are for internal transcription and not public redistribution.

## Before merging
- Confirm deployed project uses the intended Supabase database and private storage bucket.
- Verify admin auth, page crop preview, storage upload and rollback.
- Add a review action for approving figure rows, with audit logging.
- Validate diagram rendering in mobile CBT, timer resume and review views.
- Check source redistribution permissions and correct all answer discrepancies.
- Run `pnpm build`, TypeScript and E2E tests on preview.
