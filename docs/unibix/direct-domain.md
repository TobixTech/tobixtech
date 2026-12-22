# UniBix web app domain rollout

Keep one Supabase account and profile per student. A confirmed session on the app origin can resume after server verification. Otherwise the student verifies the same email address. There is no cross-domain session transfer. Browser storage, offline downloads and sign-out are origin-specific. Keep the existing TobixFUOYE /uni installation working.

## Before switching traffic

1. Use an isolated Supabase project with a test profile, a KoraPay test key on the preview Worker and an exact test callback allowlist. Never copy production secrets to preview. Exercise the dedicated hostname in isolation with a test-only hostname mapping. Verify the host seen by Next.js matches the intended origin behind Cloudflare.
2. Confirm existing and new profile flows, email code, changed session rejection, profile editing, logout, return to Plus and history, and permissions on both origins. Test iOS Safari and installed mode plus desktop. Check Android entry redirects separately. The entry redirect is a download recommendation, not access control. Reconcile the separate Android tester policy before launch.
3. Use sandbox payments to verify Plus and accommodation checkout, cancellation, pending and confirmed returns, reconciliation and receipts. Confirm the existing webhook remains on TobixFUOYE. Previously issued payment links can still return there. Do not change commercial switches.
4. After verification, allow https://app.unibix.com.ng/auth/callback in production Supabase. Deploy the reviewed Worker and bind app.unibix.com.ng/* to tobixfuoye-cloudflare. Record the previous Worker version and redirect rule. Verify TLS, route ownership and bindings before disabling the Cloudflare redirect named Open UniBix study app. Check the root, deep links, account, payment returns and old /uni path immediately.

## Recovery

Restore the previous redirect and Worker routing if necessary. Preserve callback and payment return paths for pending transactions, including query parameters. Never forward an auth code to another origin. Leave database records, webhook processing, installed app data and feature flags intact. Recheck outstanding transactions against the provider.
