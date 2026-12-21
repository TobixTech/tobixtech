# UniBix Plus and private rental staging

This branch is for review. No live charges, APK replacement, migration or release activation are required to inspect it.

## Free preview

Set UNIBIX_FREE_PREVIEW=1 on an isolated deployment with existing sign-in configured. Leave UNIBIX_CENTRE_ENABLED and UNIBIX_PAYMENTS_READY unset. No Plus schema or gateway key is needed. The preview takes precedence over the centre switch. Do not point a preview at a database with active billing triggers.

Signed-in students can view /plus, the website CBT allowance and Me. Staff can inspect the read-only /admin/unibix/revenue page. All Plus mutations and reward callbacks are refused. The existing accommodation payment system remains separate. Test with scripts/staging-cbt-session.cjs using synthetic local accounts. This does not certify a hosted checkout.

## Controls and defaults

Use a disposable Supabase project with the application schema and synthetic accounts. Apply supabase/migrations/20261221000200_semester_centre.sql there. Confirm REST roles cannot read the private tables or execute the Plus RPCs. The database owner must be able to read the auth schema for the restricted access and latest-session functions. Never grant blanket access to auth tables.

For a separate billing test, unset UNIBIX_FREE_PREVIEW and set UNIBIX_CENTRE_ENABLED=1 only in that isolated environment. Visit /admin/unibix/revenue as a trusted staff account. The student pages are /plus and the Me section. Preview has no sales or new set restriction. The new AI meter, sponsored invitations, latest-session enforcement, managed rentals and reward processing default to off. The existing AI route is still live under its old limits when metering is off. Preview suppresses eligible website ads for signed-in students. Exam introduction and review slots are suppressed independently.

| Setting | Starting value |
| --- | --- |
| Founding first pass and standard pass | ₦2,500 and ₦4,000 |
| Term | Six calendar months, no automatic renewal |
| Already verified and newly verified trial | 14 and 7 days from activation and verification respectively |
| New online sets each Lagos day | Basic 2, Plus 10 |
| AI requests when metered | Basic 3, Plus 10 |
| Basic online reading | Two chapters per guide |
| Optional reward | One new set, two AI credits or two extra chapters per guide for the day, up to three rewards daily |

Set prices and trial periods before activation. Changing trial lengths later recalculates eligibility. First activation fixes the founding cutoff. Consider every policy edit sensitive. Review audit entries after each change. Account-based allowances are enforced at new classic exam insertion. Audit any alternative CBT start path before activation. Offline guide downloads stay complete and are intentionally outside online preview restrictions.

## Release gates

1. Keep production off. Verify a non-admin cannot render financial data or submit a server action. Exercise Overview, Access, Payments, Departments, Rentals, Costs and Audit on narrow and wide screens. Ensure one student cannot read another's pass or enquiry. Check sessions and totals separately on Android, iPhone and the website.
2. Only in a KoraPay sandbox, set UNIBIX_PAYMENTS_READY=1 with test credentials. Set UNIBIX_CHECKOUT_ORIGIN to the isolated HTTPS staging origin for sandbox runs. The default is the public domain. Configure the test webhook on /api/korapay/webhook. Test an abandoned checkout, retries, changed price, wrong currency, duplicate confirmation, late callback, renewal and full refund. Full and partial refunds, out-of-order callbacks, disputes and alternative provider flows need manual reconciliation. No refund initiation is implemented. Do not distribute native digital checkout through a store without reviewing the relevant billing rules.
3. Test simultaneous new sets, refresh, resume, midnight Lagos, expiry during a timed test, historical results and offline reopening. Test real concurrent database connections in staging. The embedded SQL test runs in one database process. Check current Groq prices against invoices before setting daily and monthly ceilings. Only the two student chat routes use the new meter. Estimates include conservative reservations on failures. Other services and scheduled jobs have separate costs.
4. UNIBIX_SESSION_READY gates the optional newest-session check on integrated routes. Confirm device replacement and recovery. This is not universal Supabase token revocation. A browser and an app on the same phone create distinct sessions. Leave this off until device policy and bypass coverage are reviewed.
5. Department links are voluntary bearer invitations. Seats must be approved and funded manually. Reps see totals only. Test forwarding, repeated joins and two accounts competing for one seat. Restrict to verified rosters before using for confidential cohorts.
6. For rentals, separately review scripts/307_unibix_owned_booking_requests.sql and its identity verification prerequisites. Apply it in the isolated project before scripts/semester-managed-holds.sql. Confirm booking_intake_open is present on unibix_launch_controls. Only then evaluate UNIBIX_RENTALS_READY and the existing housing switches. Test private notes, expiry, competing holds, stale rents, third-party inspection and issuance. Inspect the existing solo web endpoints for alternate routes. A hold is a staff confirmation in this workflow, not a global inventory lock across all rental channels. After issuance, existing agreement expiration and checkout rules apply. Reconcile a sandbox payment and verify personal receipt ownership, shared rental regression and expired requests. Video inspection is coordinated manually.
7. Rewards require UNIBIX_REWARDS_READY, a dedicated random UNIBIX_REWARD_SECRET of at least 32 characters and the numeric UNIBIX_REWARDED_UNIT. The client must request a reward-intent only after consent, send the returned customData to the provider and refresh access after its server callback to /api/plus/reward. No client-side grant is valid. Native SDK, consent and real test-unit callbacks remain outstanding. Keep off.
8. Run a full Worker build, signed-in preview, Android upgrade and iOS device checks before merging. Review release identity and signing independently. Do not remove an APK until the current pointer, historical rollback references and staged objects are reconciled with the inventory.

## Checks and rollback

Run node scripts/semester-web.test.cjs and node scripts/semester-centre.test.cjs with @electric-sql/pglite available in NODE_PATH. From each mobile directory run npm run typecheck and npm run test:integration -- ../.. with the appropriate dependencies installed. The standalone mobile suite expects a populated website checkout.

If a pilot needs to stop, disable sales, AI metering, single login, rewards, rentals and departments in Access first. Verify the saved database flags before disabling the environment switch or rolling back code. Database triggers remain installed. Keep verification and reconciliation available for outstanding orders. Preserve grants, study history, issued agreements, payments and audit records. Restore the previous Worker and bindings if needed. Do not drop ledger tables.
