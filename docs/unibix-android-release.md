# Unibix Android 1.0 candidate and TobixFuoye adapter

This source does not publish an APK, switch on production access or change a database schema.

## Website rollout

- Add the files under `website/app` and `website/lib` to the matching paths in TobixTech/tobixtech. The only adjustment to the classic CBT code path is an internally scoped authenticated identity; ordinary browser requests continue to use their original cookie identity.
- Leave `UNIBIX_MOBILE_MODE` unset on normal previews. Confirm that GET/POST /api/unibix/v1 return 503 with no-store and no profile data.
- For a controlled rollout use `UNIBIX_MOBILE_MODE=pilot` and `UNIBIX_PILOT_EMAILS` containing only explicitly approved confirmed addresses. This uses the existing TobixFuoye Supabase project, not a copied database or a new identity service. Only switch to `live` after the supervised acceptance checks pass.
- Verify signed-out or invalid/expired tokens return 401, nonpilot accounts return 403, plain email/device values do not select profiles, two accounts cannot inspect each other's attempt IDs, and active questions contain no answer keys. Check new account -> verified email -> finish existing-school profile; old account -> same canonical profile; logout clears local storage. The server never returns backend secrets.
- Verify an installed signed Android build can start, save, reopen and submit a timed native CBT, that repeated submit reads the same finalized result and frozen exams do not start. Verify cutoff and concurrency with another web/device session before broad rollout. Visual questions currently use the existing website exam route. The app shows the newest 50 published sets and has a link to the full web catalogue.
- Validate published Study guides, Talk, News, and available Rooms against the existing website. Drops still uses the existing private website inbox with the same school account. Test push credentials are not shipped: production Firebase and actual verified notification delivery are a separate gate.
- For updates use the separate verified first-party release feed templates in `backend/releases`. Do not turn on mandatory updates until the signed APK download is confirmed.
- Rollback: unset `UNIBIX_MOBILE_MODE` and redeploy. Existing website sign-in and exams continue using their original endpoints.

## Android signing

- Official applicationId: `com.tobixtech.unibix`, version `1.0.0`, versionCode 1.
- Compile the native app with the existing school's publicly distributable publishable key configured as `EXPO_PUBLIC_TOBIXFUOYE_KEY`. Never use service-role keys in the app.
- An unsigned release build is not installable. Do not call it a delivery APK.
- For direct APK distribution the owner's dedicated Android release keystore must be backed up outside the source repo and must never be sent via chat. Use the same key for all later direct updates. Configure `UNIBIX_SIGNING_STORE`, `UNIBIX_SIGNING_STORE_PASSWORD`, `UNIBIX_SIGNING_KEY_ALIAS`, `UNIBIX_SIGNING_KEY_PASSWORD` only in the secure signing environment. Keep the old test APK and its key independent.
- Verify the signed package/certificate, install and upgrade behavior on Android, then decide on the initial public download audience. No debug signature should be used on an official installer.
