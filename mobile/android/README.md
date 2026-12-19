# UniBix 1.7.1 development source

Use feature/study-partners-android for Build 28 and feature/study-partners for iOS build 3. The iOS branch includes the iPhone adapters and Expo profiles. This is a reconstructed mobile Git history from clean source snapshots. The commit IDs belong to this repository. They do not identify the original EAS upload.

| Branch | Purpose |
| --- | --- |
| baseline/build-23 | Sanitized Android 1.5.4 Build 23 source from EAS upload 4271c994-25a4-4965-aa40-37bb0b30ffc9 |
| feature/build-24 | Android 1.6.0 version code 24, including the staged Android permission restrictions |
| feature/ios-1.6.0 | iOS 1.6.0 build number 2 previous preview, based on the previous iPhone source |
| feature/study-partners-android | Android 1.7.1, version code 28 |
| feature/study-partners | iOS 1.7.1, build number 3 |

## Combined development release

Study Partners is available from Home and Campus after the website’s Study Partners launch control is enabled. Install the separate website changes and database migrations in a test environment first. Match preferences, invitations, pair chat, scheduling, check-ins, groups and practice battles share one backend. Profiles use self-reported department and level. The app never needs official exam keys for a battle. The matching score describes preference overlap. It does not estimate future grades.

See src/study-partners for the shared interface and src/official/gateway.ts for the mobile transport. The website carries its own copy of board.tsx. Keep both copies aligned. Chapter and offline practice markers sync on launch, activity changes, foreground return and periodic retries while open. Me offers a manual retry. The past year of local activity is eligible for upload. Official marks, answer sheets, exact reading positions, bookmarks, notes and downloaded files are outside that sync. Offline packs support up to 100 questions within the existing size limit. Updating pack support does not publish new content.

Study Partners notifications use an in-app count. No new production push deliveries are enabled. Chat and battle replies can be refreshed. TobixAI prompts open for review. The app sends nothing to an AI provider until the student chooses to send.

## Get started

If you downloaded the Git bundle, you can compare versions locally.

```sh
git clone -b feature/study-partners-android UniBix-Mobile-1.7.1.bundle unibix-mobile
cd unibix-mobile
git diff --stat origin/baseline/build-23 HEAD
```

For a source ZIP, extract it and open the folder containing package.json. With Node.js 24 installed, run the following commands.

```sh
npm ci
npm run typecheck
npm run test:mobile
node tests/build24.test.cjs
```

The app uses Expo SDK 58, React Native, Expo Router, TypeScript and SQLite. The native gateway checks the package ID, so use a native build for sign-in. Restore EXPO_PUBLIC_TOBIXFUOYE_KEY from your Supabase publishable client settings in the build environment. The service role must stay on the server. Restore the correct Firebase Android client configuration at android/app/google-services.json before testing Android push. Keep signing material and environment files outside source control.

For local Android development use Android Studio, a compatible JDK, the Android SDK and a separate test device or emulator. Use npm run android. A debug signature cannot replace the installed production app. Keep the existing com.tobixtech.unibix identity and release certificate for updates. The unsigned-release profile targets arm64 and requires separate signing. Check the next free version code before any EAS submission. The iOS branch contains README-iOS.md and generates the native project with Expo prebuild.

## Where to read the code

| Feature | Files |
| --- | --- |
| App entry and authentication | app/index.tsx, app/_layout.tsx, src/official/hub.tsx, src/official/gateway.ts |
| Tabs, navigation and admin gates | src/campus/workspace.tsx, src/campus/use-launch-features.ts |
| Home | src/campus/dashboard.tsx, src/campus/home-feed.ts, src/campus/use-resume.ts, src/study-progress/home.tsx |
| Student details and activity | src/study-progress/identity.tsx, profile.tsx, activity.tsx, insights.ts and src/local.ts |
| Timed practice and answer review | src/cbt/screen.tsx, practice.ts, revision.tsx, review-topics.tsx |
| Reading and bookmarks | src/study/screen.tsx, src/study-progress/bookmarks.tsx |
| Accessibility and appearance | src/campus/screen-motion.tsx, src/study-progress/motion.tsx, src/theme.ts |

## Data and feature boundaries

- Display name continues to use authenticated campus profile updates. The username is a private local handle without uniqueness enforcement. Cover, profile picture, department, level, calendar, goals, bookmarks, and new learning totals are device-local. The current campus supplies the school. Do not use local activity to issue rewards or control access.
- New scores count confirmed standard online CBT results on this phone. Answered questions exclude blanks. The average is the arithmetic mean of exam percentages. Official attempt history remains separate. There is no estimate of lifetime questions or time from partial historical records. Offline practice and weekly challenge results can contribute study days but stay outside official CBT totals.
- The clock covers visible, signed-in reading and timed practice. It pauses in the background and after 90 seconds without interaction. Lagos dates determine streaks. Yesterday’s streak remains active until the end of today. Perfectionist requires at least 10 questions. Bookworm counts unique chapter markers. Unlock celebrations appear on visiting the profile. The optional 7 pm device reminder is local, generic, and repeats daily until disabled.
- Home recommendations use course codes from recent completed attempts and unattempted sets on the newest catalogue page. The calendar is personal. The campus news and exam lists use the website APIs. The five paused features retain their existing controls.
- The server grades the original option IDs. The app uses repeatable shuffling keyed by attempt ID and preserves option order for recognized positional wording. Topic summaries use guide text matches and can leave questions unmatched. Review retries are ungraded. Reports use the private support queue.
- The system theme is sampled at launch. Some older views retain fixed colors. Restart after changing theme. Existing Android camera, storage and overlay permission restrictions apply. Test photo selection without granting broad access.

## Verification and release checks

Both 1.7.1 source trees passed TypeScript, Metro/Hermes export, 10 focused mobile test files and 48 integration test files against the local TobixFUOYE checkout. Use npm run test:integration -- /path/to/tobixfuoye with the website dependencies available. The integration tests use fixtures and temporary copies. No signing, device installation or external deployment is implied.

### Previous 1.6.0 reference

TypeScript and Expo Hermes exports passed for Android and iOS. All 10 focused mobile test files passed on each source tree. The five Build 24 cases cover ordering, review validation, SQLite account isolation, deduplication, badge thresholds and date boundaries. These automated checks do not establish native device behavior.

The backend and website folders contain supporting historical fixtures from the mobile workspace. The full TobixFUOYE website lives in its own repository. Run npm run test:integration -- /path/to/tobixfuoye with dependencies installed in both trees. The integration runner tests a temporary copy. Standalone npm test expects website files, so use test:mobile in a mobile-only checkout.


Before release, verify the upgrade from a signed Build 23 on a test phone, sign-in and account switching, background timer expiration, save failures, duplicate submissions, photos, reminders, reduced motion, low-memory behavior and dark/light layouts. Test a real signed iPhone separately. Remote push cutover and Apple provisioning remain pending. No APK, IPA or production release is included.
