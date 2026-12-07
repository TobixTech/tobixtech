# UniBix CBT push operations and release checklist

Purpose: Android app push for newly published FUOYE CBT sets, published CBT posts and completed CBT results. The existing general in-app notifications view and manual admin push remain unchanged. No email or messaging connector is used.

## Eligibility and privacy

- A set event is captured when a trusted backend inserts a published set or changes `published` to true. It must be for Federal University Oye-Ekiti, unfrozen and currently published with real questions when sent. Publishing the same set twice does not notify twice. Changing a freeze flag does not backfill a notification.
- For a CBT Talk post use the existing admin Tags field: add the exact tag `cbt`. A published `cbt` or `exam-practice` category also qualifies. The first published matching version queues the event; unpublishing it or removing the matching category/tag before send suppresses it. Keyword matches in titles or unrelated posts do not qualify.
- A result is for a completed `submitted` or `failed` attempt with `submitted_at`, looked up through its canonical `profile_id` to the verified student's linked `auth_user_id`. Users with a legacy profile not linked to Auth are not eligible. Calling the device-registration endpoint requires verified account and app notification permission/opt-in; the worker cannot override it. A result goes only to current opted-in installations for the same account. The lock screen never includes score, student identity or the attempt link.
- All notifications use the official Firebase app/channel and known app route `cbt`. Coarse routing deliberately avoids taking another device account directly into a result on a stale alert.
- Only trusted site/backend writes can capture events. Registration, source checks and delivery state are in security-definer-free, RLS tables/routines not granted to client roles. The queue never exposes answer keys or copies them. The worker rechecks source and active installation ownership immediately before send. As with any external delivery, a notification already accepted by Firebase cannot be recalled.
- Source events and delivery identities are unique. Interrupted or ambiguous sends resolve to `unknown` and are not automatically replayed. Events expire for delivery at 24 hours. The batch endpoint claims up to 12 deliveries per call and returns only aggregate counts. There is no historical backfill.

## Production operation

The verified launch uses the existing Supabase Cron service, once a minute, via the job `unibix_cbt_push_production`. It calls `public.unibix_cbt_scheduler_tick('dispatch')`, which issues a short-lived signed request to the live site's existing CBT push route. No reusable bearer is stored in the outbound request queue. The route atomically consumes the one-use nonce before accessing the outbox. The nonce issuer is not granted to student or service API roles; the server role may consume but cannot issue or read nonce rows.

Keep the production Vault secret and Vercel `UNIBIX_CBT_CRON_SECRET` in approved secret stores. Do not export or share them. The push feature switches are `UNIBIX_PUSH_ENABLED`, `UNIBIX_PUSH_SEND_ENABLED`, and `UNIBIX_CBT_PUSH_ENABLED`. Firebase uses the dedicated production-only keyless identity. Do not change manual settings when adjusting automatic alerts. UniBix Test is separate.

Verify healthy runs using aggregate job and response counts. An authorized `unibix_cbt_scheduler_tick('probe')` request checks the Firebase credential path but cannot dispatch or reserve deliveries. An actual timer run can succeed with zero deliveries when nothing qualifies. Do not broadcast as a smoke test.

At initial activation only, suppress preexisting events before starting the timer so rollout does not send stale notices. To pause these alerts, disable `UNIBIX_CBT_PUSH_ENABLED` and redeploy, or unschedule only the named CBT job. Do not delete source deduplication records, reset ambiguous deliveries, or automatically backfill while restoring the worker.

## Staging checks for future changes

- Run `UNIBIX_PGLITE_PATH=/path/to/@electric-sql/pglite node --test tests/unibix-cbt-push.test.cjs` against isolated PostgreSQL. Verify the student roles have no direct access to send or outbox tables.
- Test an eligible published set, a frozen set, an explicitly tagged CBT post, and an owner-only result with controlled accounts. Confirm opt-out, request replay rejection, repeat-publication deduplication, and no grades or student identity on the lock screen.
- If changing scheduler or platform, verify the actual allowed cadence and cost without subscribing or broadcasting. Continue to use a single authorized scheduler on the official production app only.
