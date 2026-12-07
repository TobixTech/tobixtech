# UniBix Android expanded release: staging and activation

The owner directed that the public launch stay on hold for verified Roommates, accommodation payments, and native TobixAI, then added downloaded CBT practice and Android push for CBT updates. A signed build by itself is not an approval to publish. Keep the initial web install prompt and the app-update feed inactive until the verified public APK is deliberately published.

## Student flows

- Roommates uses existing verified FUOYE sign-in. Opt-in and matching data for the new flow are separate from the legacy browser-session tables. Never copy or expose old session identifiers or link the old entries by display name, code, or email alone. Legacy site roommate access needs a separately verified cutover before claiming shared web/app chat history.
- Payments lists only verified owner-bound accommodation bookings, reviews the authoritative share and fees, then opens the payment provider's hosted checkout on an explicit click. Status is controlled by verified server settlement, not the browser return. A provider return must not mark any booking paid. There is no safe automatic link for unbound legacy booking codes. Connect verified booking issuance and test server-to-provider settlement in sandbox before general activation.
- TobixAI is in-app chat for student help. It does not negotiate rent, authorize payments, make bookings, or store conversation text on the server. Test errors, quota, and safe campus navigation.
- Offline CBT is a separate downloadable practice-only pool. The draft starter has original sample questions; it is not the official exam bank. Maintain rights and curriculum review and keep official online questions/keys, timed attempts and results outside this pool. Verify no network when answering downloaded practice, individual device progress, account separation and sign-out cleanup. Publish reviewed practice packs explicitly. The starter must not become discoverable by installation of the migration alone.
- My Attempts reads the verified profile's official online history and only resumes the exact selected in-progress attempt. Archived titles and answer keys are not returned from the history API.
- CBT push is documented in [UNIBIX-CBT-PUSH.md](./UNIBIX-CBT-PUSH.md). An opted-in Android device can receive an alert for a verified new CBT set, a CBT-tagged post, or its own completed official attempt. Tap opens the CBT section. Do not expose grades or account identifiers on lock screens. Do not activate a scheduler or dispatch a broadcast during dry testing.

## Recommended release order

1. Verify the private website preview and Android package, and resolve the legacy booking ownership/issuance and roommate security gaps. Do not bypass the application's fail-closed controls. Run the mocked website tests, disposable local PostgreSQL migrations, and an internal device smoke with a controlled account and sandbox booking.
2. Stage the private push store and queue (300–301) if absent; stage applicable 302–306 migrations after their reviewed production approval. The new work is isolated from existing live rows. Verify service-only roles, no unintended grants, and no actual push job or payment at this step. Preserve the official existing Android signing key.
3. Configure and test the official FCM authorization in the production project with validate-only or an authorized isolated target. No student-wide test. Activate only explicitly intended feature flags, and schedule the protected outbox endpoint only once production push safely works. For Talk screen changes, independently follow its server moderation and permission cutover.
4. Verify the signed Android artifact and site link. Publish only the intended immutable APK through TobixFuoye Admin, following [UNIBIX-ANDROID-RELEASE.md](./UNIBIX-ANDROID-RELEASE.md). Verify SHA-256 on a complete public download and confirm release feed, website Android install UI, and app update behavior. Keep the first release optional until separately required.

No live migration, charge, notification send, or student-wide release is implied by a draft PR or staged build.
