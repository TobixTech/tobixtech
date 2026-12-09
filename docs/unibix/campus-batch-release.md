# UniBix campus release candidate

This is one release candidate for the UniBix Android app and the Tobix Fuoye website. Do not turn on any public feature or ask for a signed phone test until the five slices are combined. The standalone UniBix website stays a campus discovery/download surface and should not mirror FUOYE-only content.

| Slice | Website | Android |
| --- | --- | --- |
| Native Drops | Existing /drops inbox and admin grants | Native inbox/claim screen through the same ownership checks and encrypted write path |
| Weekly CBT and standings | /weekly-cbt and /admin/unibix/weekly-cbt | Online one-attempt challenge and post-review standings in the CBT tab |
| CBT and Study | Published guide links across relevant CBT screens | Open the exact published guide inside UniBix |
| Anonymous Talk | Student discussion and staff moderation | Same identity and moderation rules in app |
| Used-item marketplace | Listings and staff review | Same campus listings and private enquiries in app |

## Assembly

1. Use the currently released Android source as the baseline, including the offline startup behavior from the final Android 1.3.0 build, not merely an earlier candidate snapshot. Apply the scoped client changes to that baseline. If the earlier verified source checkpoint is the only available input, apply `offline-home-preservation.patch` after the four feature patches. That restores verified returning-device offline behavior in the candidate, but does not establish byte-identical source to build 15; treat signed upgrade and airplane-mode restore as mandatory in the joint test. Do not apply this supplemental patch over a source tree that already includes the final offline home update. Preserve the existing production Android application ID, signing key and public client configuration.
2. Combine the website slices in a draft branch only. Keep all new runtime flags disabled publicly and use a private test deployment. Install new schemas only in an isolated/staging database after consolidation. Never run a seed containing live contest questions or student data in CI, in a public preview, or in documentation.
3. Bind the same approved test accounts and data in both clients. For weekly CBT, install the separate pilot and standings schemas in that order. Configure the runtime round, staff-verified roster, and test-only bank; no payment information or live prize records are required for tests. The native Drops flag is separate from the existing web Drops system.

## One integrated test round, then release

- Verify Android upgrade/relaunch and existing account + offline CBT/Study before trying the new features.
- Verify a test Drop stays in the app, both clients see the same receipt, another account cannot see it, and private claim fields are neither logged nor returned. Do not fulfill a real gift during testing.
- Verify shared weekly challenge attempt and unchanged server deadline across both clients, one attempt per account, easy-to-understand connection errors, idempotent submit, disabled pre-release standings, and rank ties by score without sending notifications. Do not launch a real cash round until its exact prize, eligibility, tie rules and dates are settled.
- Verify independent published CBT and Study search results, exact companion links, and that frozen exams remain frozen.
- Verify pending anonymous messages never become public before moderation, author identity does not appear to students, and report/moderation actions have the intended access.
- Verify listing review and campus filter, private conversations, sold state, reporting, and no public contact details or in-platform payments.
- Publish only after joint verification. Prepare one reversible website release and one signed Android release; leave previous stable versions available. No production broadcast or prize payout is part of this rollout.
