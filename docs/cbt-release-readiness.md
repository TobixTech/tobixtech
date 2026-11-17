# CBT release-readiness review

This is a review-only patch stacked on Phase 5. No live Supabase queries, writes, migrations or deploys were performed.

## PR dependency order
1. Phase 3 PR #131 is merged.
2. Phase 4 PR #132 remains open and targets the Phase 3 branch. Before merging it, retarget to `main` and verify the diff.
3. Phase 5 PR #134 remains open and targets the Phase 4 branch. Retarget to `main` only after Phase 4 is merged.
4. This release-readiness PR targets Phase 5; review last.

## Changes here
- Fix offline deadline recovery to show **server-confirmed** selected answers instead of deleting earlier correctly saved answers when an unsynced replacement expires.
- Keep legacy published exam listings visible if the new CBT catalog exists but has no published exam sets yet.
- Add a dedicated CBT GitHub Actions workflow running locked dependency install, static contract checks, and TypeScript typecheck.
- Add `scripts/check-cbt-contract.mjs`, a no-dependency source contract check for routes, RPC names, and guardrails.

## Verified during preparation
- GitHub PR statuses were read (Phase 3 merged; Phases 4 and 5 still open).
- Required files and RPC names were found via GitHub file fetches.
- No GitHub Actions runs were present for the Phase 5 head commit before this new workflow.

## Required gate before release
- [ ] GitHub Actions CBT checks pass, including TypeScript. Check logs; a green static contract test alone is not enough.
- [ ] Run `pnpm install --frozen-lockfile`, `pnpm exec tsc --noEmit`, `pnpm run build` locally/CI.
- [ ] Apply migrations 00000–00004 in order to a **staging clone** only, then compare exam/question counts and option correctness to the existing source records.
- [ ] Staging auth: students cannot query correct-option flags or explanations directly, nor see another student's questions/attempts/results/bookmarks.
- [ ] Start, auto-save, reload, disconnect, reconnect, submit and review as a real authenticated student.
- [ ] Practice mode gives immediate feedback; exam mode never exposes answers before submission.
- [ ] Deadline: confirmed server answers survive an expired offline replacement; no late answer is scored.
- [ ] Review Study catalog fallback when CBT tables have zero published sets.
- [ ] Check phones at 360px and 390px, desktop, Home, Housing, Roommates, admin and payments with new global navigation.
- [ ] Confirm CBT test/result/review has no TobixAI controls and that student data is never leaked into browser props.
- [ ] Confirm which branch Vercel auto-deploys before merging; the assistant did not deploy.

**Do not run production migrations or ship this work until all required gates pass.**

## Known limitations
- Static contract checks do not exercise database logic or browser interactions.
- No live/staging Supabase verification or local build was performed by this assistant.
- The legacy device-profile exam flow and new Supabase-authenticated CBT have different identities and need a planned switchover.
- Site-wide navigation changes could affect unrelated pages and must be smoke-tested before deployment.
