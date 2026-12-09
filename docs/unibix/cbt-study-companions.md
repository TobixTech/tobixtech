# FUOYE CBT–Study release slice

- A companion is resolved from the exact exam UUID, using its authoritative managed publication pair or an existing explicit legacy mapping. Both require a currently published FUOYE study_guide resource and exact first-party URL. Unpublished managed pair registrations suppress legacy fallback. No fuzzy course-code joins.
- Public exam details, classic pretest page and results share the same companion resolver. Frozen availability does not change.
- Existing UniBix paged exam catalogue adds an optional `studyGuides: [{id,title}]` field. An existing APK safely ignores it; the next release reads it. Without it, the native app keeps serving the existing catalogue.
- Apply `cbt-study-companions.patch` from the native UniBix project root (not the website repo). It changes `src/cbt/catalogue.ts`, `src/cbt/screen.tsx`, and `src/official/{exams,hub}.tsx`. There is no edit to shared navigation or gateway.
- The companion opens the existing Study reader in a native modal. Back to CBT preserves catalogue or submitted review. Explanation text remains visible only after an attempt, with honest missing-text guidance.
- No DB migration, service settings, publication changes, alerts, deployment or APK built.

## Combined QA checklist

1. Confirm one exact paired published exam and one curated legacy exam open the correct guide on both surfaces. Verify hidden/retired, cross-campus, unmanaged duplicate and missing guides never appear as companions. Independently published unpaired guides remain searchable under Study.
2. A frozen exam may offer reading, but never starts a new attempt; offline access and saved progress remain intact.
3. Return from the live guide to the same exam or review, with correct browser detail link. Compare results with and without a written explanation.
4. Confirm an existing APK ignores the optional response field; the new version opens the native reader rather than a website. Use the agreed combined device and web QA round only.
