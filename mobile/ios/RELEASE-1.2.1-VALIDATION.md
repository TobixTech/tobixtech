# UniBix 1.2.1 release candidate

Android package com.tobixtech.unibix, versionName 1.2.1, versionCode 5. Apply this overlay to the UniBix 1.2.0 Review & Support Android source archive. Supply the existing official Android Firebase client configuration and campus public authentication configuration from their approved storage before rebuilding. No sign-in state, Firebase config, signing key, or build credentials are in this source archive.

## Implemented in native app
- Housing filters and sorting; native Request a Room intake uses the first-party TobixFuoye website endpoint and only submits on tap. Booking review, verification status, and approved payment remain separate. Listing, filters and scroll position survive navigation. Video remains native and visible only on the listing.
- Roommates Discover, Requests, and Chat; match reasons based on stated preferences; existing mutual acceptance rules. Transient network problems preserve loaded messages; revoked access clears them. Website roommate chats are not migrated or copied.
- Timed CBT retains the student's most recent unacknowledged selection while the attempt stays open, marks it Not saved, and gives an explicit Retry. This is not a promise of offline timed exam submission or persistence across a force-close. Existing permitted offline practice remains.
- Native destinations for individual CBT alerts and owned result summaries; grouped alerts stay in the catalogue.
- Keyboard-resizing Talk to Tobix composer with a reachable Post/Reply action and draft retained on retry. Upcoming study reminders can be viewed and canceled on the device.
- Existing cyan styling, campus picker and navigation order retained. Native screen transitions and subtle button feedback respect Android Reduce Motion.
- First launch permission choice on supported Android 13+; students can decline and continue. Allow permits campus push registration after signing in to FUOYE.

## Backend companion changes, not deployed automatically
- Apply and review website/staged-release/UniBix-1.2.1-Housing-metadata-backend.patch for structured campus, amenities and availability metadata. Without it existing listing details remain usable but those extra filters may not appear.
- Apply and review website/staged-release/UniBix-1.2.1-CBT-notice-backend.patch for newly sent individual notices to open the right set or owned result summary. It keeps older and grouped notices compatible. Figure-based CBTs still use the website; the existing mobile API refuses those exams.

## Release verification before public switch
- Use the existing official release certificate; do not install/publish the unsigned APK or re-sign with a new/debug key.
- Test both Android notification choices from a clean installation. Then upgrade from the current official APK and check prior permissions, opt-out and sign-out still work.
- Test listings -> rent -> status -> Back, and roommate chat reconnection with controlled test accounts. Use test data for booking, payment and roommate invites.
- Test the native Talk editor at large Android font size, and CBT response with Wi-Fi briefly interrupted. Confirm only saved selections are counted.
- Check a targeted set/result push to a controlled account versus a grouped alert, and confirm a device-only reading reminder can be canceled. No student-wide test.

## Build 6: Android email sign-in correction

Set EXPO_PUBLIC_TOBIXFUOYE_KEY from the official project's publishable key source,
never by scanning raw APK strings. With the build's exact value exported in the
shell, run node scripts/verify-release-auth.mjs before assembling. Verify the
exact publishable key as a literal in the compiled Hermes string table, not a
substring test on the APK. Then verify email sign-in on Android with an approved
test account and the same input a user uses. Build 5 must not be distributed.
