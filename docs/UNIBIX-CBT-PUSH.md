# UniBix CBT push release checklist (staged, not live)

Purpose: Android app push for newly published FUOYE CBT sets, published CBT posts and completed CBT results. The existing general in-app notifications view and manual admin push remain unchanged. No email or messaging connector is used.

## Eligibility and privacy

- A set event is captured when a trusted backend inserts a published set or changes `published` to true. It must be for Federal University Oye-Ekiti, unfrozen and currently published with real questions when sent. Publishing the same set twice does not notify twice. Changing a freeze flag does not backfill a notification.
- For a CBT Talk post use the existing admin Tags field: add the exact tag `cbt`. A published `cbt` or `exam-practice` category also qualifies. The first published matching version queues the event; unpublishing it or removing the matching category/tag before send suppresses it. Keyword matches in titles or unrelated posts do not qualify.
- A result is for a completed `submitted` or `failed` attempt with `submitted_at`, looked up through its canonical `profile_id` to the verified student's linked `auth_user_id`. Users with a legacy profile not linked to Auth are not eligible. Calling the device-registration endpoint requires verified account and app notification permission/opt-in; the worker cannot override it. A result goes only to current opted-in installations for the same account. The lock screen never includes score, student identity or the attempt link.
- All notifications use the official Firebase app/channel and known app route `cbt`. Coarse routing deliberately avoids taking another device account directly into a result on a stale alert.
- Only trusted site/backend writes can capture events. Registration, source checks and delivery state are in security-definer-free, RLS tables/routines not granted to client roles. The queue never exposes answer keys or copies them. The worker rechecks source and active installation ownership immediately before send. As with any external delivery, a notification already accepted by Firebase cannot be recalled.
- Source events and delivery identities are unique. Interrupted or ambiguous sends resolve to `unknown` and are not automatically replayed. Events expire for delivery at 24 hours. The batch endpoint claims up to 12 deliveries per call and returns only aggregate counts. There is no historical backfill.

## Install in the staging environment before approval for production

1. Confirm the dedicated Firebase sender identity, production app channel, server environment and actual official APK `cbt` route work against a controlled opted-in staging device. Never test with a public broadcast audience.
2. Apply existing push migration 300, then 306, in an isolated staging database. Verify anon/authenticated cannot read tables or call their functions, then run:

   ```sh
   UNIBIX_PGLITE_PATH=/path/to/@electric-sql/pglite node --test tests/unibix-cbt-push.test.cjs
   ```

3. Staging: create one public tagged post, one newly published unfrozen eligible set, one frozen published set that must not send, and submit a result under one of two opted-in test accounts. Confirm the other account only gets the eligible public notices. Repeat the same source update and invoke concurrently; opt out before dispatch and confirm no later delivery. Confirm app opens CBT and that a locked screen shows no grades.
4. Leave production `UNIBIX_CBT_PUSH_ENABLED` unset and do not add a production scheduler until the checked release is approved. Then apply reviewed 306 after 300, configure existing Firebase server variables plus `UNIBIX_PUSH_ENABLED=1`, `UNIBIX_PUSH_SEND_ENABLED=1`, and an independently protected production `CRON_SECRET` (>=16 chars). Only after staging verification choose a trusted once-a-minute scheduler for the HTTPS GET `/api/cron/unibix-cbt-push` with Authorization: Bearer (the exact secret), then enable `UNIBIX_CBT_PUSH_ENABLED=1` during rollout.
5. Check the actual provider plan before adding any Vercel cron config. [Vercel's cadence limits](https://vercel.com/docs/schedules/cron-jobs/usage-and-pricing) can make once per minute unavailable. If the present plan cannot run promptly, keep the feature disabled pending an approved scheduler rather than promising immediate student alerts. Validate aggregate throughput before enabling larger enrollment. No existing Vercel schedule was edited by this change.

To stop delivery, disable the dedicated feature switch and scheduler. It does not turn off general app announcements or change exam publishing/marking. Keep the queue/source dedupe records until a reviewed retention policy preserves replay protection.
