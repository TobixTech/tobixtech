# Semester freeze and crawlable exam catalog

## Feature request
Keep published first-semester exams visible in second semester but prevent new attempts until admin reopens them. Maintain polished animated frozen cards. Give search engines discoverable, truthful exam information pages without indexing actual CBT sessions or answer keys.

## Existing system audit
- Live classic tables exist. The newer CBT tables were not present in the read-only production schema check (18 Nov 2026).
- Classic published exam listing is under `practice_exams` / `practice_questions`.
- New CBT uses `cbt_exam_sets` and starts with privileged `cbt_start_attempt` SQL function.
- `robots.ts` originally disallowed ALL `/exam-practice/` subroutes.
- `sitemap.ts` listed `/exam-practice` but no published exam or new CBT course details.
- The static sitemap claimed every static page changed on every request.

## Changes
1. Migration `20261118000002_semester_exam_freeze.sql`: classic exam fields `semester` and `is_frozen`, new CBT fields if installed, classic database trigger, and new CBT start RPC guarded by `is_frozen` if installed.
2. Admin `Semester Freeze` sidebar tab: assign first, second, both or unspecified semester, freeze or unfreeze individually, or freeze/reopen **published** first-/second-semester sets in bulk. Each engine is managed separately; a confirmation is required for bulk action.
3. Published + frozen is a distinct state from draft/unpublished. Students still see beautiful animated ice cards and can view information; they cannot start new attempts. Existing in-progress legacy attempts can resume and completed history can still be reviewed. This policy is deliberate.
4. Freeze enforcement is server-side for classic and inside the new CBT database start function, not a UI-only disabled button. Classic INSERT trigger prevents a concurrent freeze from being bypassed.
5. Fallbacks keep existing classic behavior working when preview deploys before this migration is applied. Admin API reports missing schema clearly.
6. Public landing pages:
   - `/exam-practice/exams/[id]`: published, non-empty classic exam information, canonical title/description and honest availability
   - `/exam-practice/sets/[id]`: published, non-empty new CBT set information
   - `/exam-practice/course/[courseId]`: crawlable course listing metadata and structured ItemList
   No public answer keys or attempt/user data.
7. `sitemap.xml` dynamically includes these public pages, excluding drafts and empty sets. No artificial `lastmod` for unchanged static pages.
8. `robots.txt` allows `exams/`, `sets/`, `course/` while continuing to block `test/`, `start/`, `review/`, `result/`, `attempts`, `progress` and `bookmarks`. Legacy dynamic exam sessions already use `noindex`.
9. Freeze visuals support `prefers-reduced-motion`.

## Migration order (important)
The live database currently lacks new `cbt_*` tables. To support **classic only**, apply the reviewed semester-freeze migration: it conditionally skips new CBT controls when that engine isn't installed. If you later install new CBT migrations, ensure this semester-freeze migration is applied **after** them so the new CBT columns and RPC guard are installed. In a fresh database, run CBT foundation migrations in timestamp order first, then the freeze migration.

No existing exam state is frozen by the migration. Existing exams default to `semester='unspecified'`, `is_frozen=false`. Admin needs to assign semester tags and explicitly freeze.

The admin API uses `requireCbtAdmin()`, requiring a server-managed **app_metadata.role='admin'** Supabase Auth user. This is intentional and more secure than user-editable metadata. Do not expose service role keys in the browser.

## Test and release checklist
1. Review SQL, especially the conditional new CBT section, on a staging clone. Do not deploy to production DB without deliberate approval.
2. Run `node scripts/check-semester-freeze-seo.mjs`, `pnpm exec tsc --noEmit`, and production Next build.
3. Tag a published classic exam "first", leave "second" as a different exam. Bulk Freeze first. Verify first remains listed with icy card, is inaccessible for new attempts and server returns `423 EXAM_FROZEN`, while second starts normally.
4. Try a direct POST to classic attempt route while frozen. Verify no new attempt inserted.
5. In-progress classic attempts started before freeze may resume; submitted results remain reviewable.
6. Unfreeze first semester. Verify start succeeds again. Unpublish a set and verify it disappears even if unfrozen.
7. Test a sample new CBT set (only when CBT foundation exists); confirm RPC rejects frozen starts directly with a PostgreSQL error. New CBT review remains available.
8. Check at 360px and desktop; animation is not a click target, and reduced-motion preference turns off drifting particles.
9. Check `/robots.txt`, `/sitemap.xml`, public exam info pages, canonical tags, JSON-LD, and `noindex` on session routes. Use Google's Search Console URL Inspection and Rich Results Test where relevant.
10. After production deployment, submit the site's existing `sitemap.xml` via Search Console. Indexing may take time and is never guaranteed. Monitor impressions and queries by unique course page.
11. Existing published question count is verified rather than trusting stale stored metadata.

## Next SEO priorities
- Publish unique, accurate subject guides and revision resources with genuine value, not keyword-stuffed empty pages.
- Keep titles/course descriptions accurate for FUOYE and avoid implying source-verified past questions when generated from notes.
- Track traffic/CTR/conversions in Search Console, fix broken/slow pages, and build relevant internal navigation from study resources, guides and course listings.
- Linkable public resources for roommate matching, hostel guidance and student services can be audited in a separate phase without making personal student data indexable.
