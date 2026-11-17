# CBT attempts route and Study dropdown hotfix

## Confirmed production failure
Vercel runtime logs for **GET /exam-practice/attempts**, 2026-11-17T14:50:54Z:
- PostgreSQL error 22P02, `invalid input syntax for type uuid: "attempts"`.
- Next.js fell through to `app/exam-practice/[id]/page.tsx` because `app/exam-practice/attempts/page.tsx` did not exist on the deployed branch.
- Server error digest `3273842397`.

## Fixes
1. Create the actual `/exam-practice/attempts` static route with a polished, mobile-friendly CBT history page. It handles sign-out, unavailable new CBT functions, empty results, and resume/review links without server crashes.
2. Reject non-UUID legacy exam slugs in `app/exam-practice/[id]/page.tsx` before the Supabase service-role queries. Invalid IDs now return a normal 404.
3. Replace the oversized department selector with a compact searchable popover. It has a maximum height of 17rem or 43dvh, internal scrolling, close-on-outside-click/scroll, Escape support, and stays within the viewport.
4. Extend `scripts/check-study-ui.mjs` with regression checks for the missing route, UUID validation and popover constraints.

## Preservation and release checklist
- No changes to exam content, database tables, migrations or service-role credentials.
- No Supabase migrations were applied; the new history page displays an honest unavailable state if the new RPC is not enabled yet.
- This branch starts from `fix/restore-study-premium-ui`, the branch reported in Vercel's production runtime logs. Merge or cherry-pick into the **actually deployed production branch**, after verifying its configuration.
- Verify desktop and mobile Study filters, including searching a long department list and scrolling within the dropdown.
- Verify `/exam-practice/attempts` as signed-out and signed-in students.
- Verify `/exam-practice/garbage` produces 404 rather than 500; existing real UUID exam links still load.
- Verify `/exam-practice/bookmarks`, course routes and classic exam routes.
- Run Next.js build/TypeScript checks and inspect the Vercel preview. Source-level checks alone do not verify browser behavior.
- Do not make production database changes for this UI routing fix.

No deployment was made by the assistant.
