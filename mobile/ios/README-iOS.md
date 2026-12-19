# UniBix for iPhone

The iOS preview uses the same React Native and Expo Router source as UniBix 1.7.1 Android Build 28. The iOS version is 1.7.1, build 3, under bundle ID `com.tobixtech.unibix`. Its Expo project is `@tobixtech/unibix`. The generated Xcode project targets iOS 16.4 or later.

Home, CBT, study guides, the offline course library, TobixAI, and Word of the Day use the shared app screens. Online features use the existing TobixFUOYE API and verified FUOYE sign-in. Sign-in persistence and the account marker for downloaded CBT use Keychain on iPhone. Books and offline CBT packs are downloaded separately on each phone.

The website admin controls which optional features are available. Anonymous Tobix Talk, Marketplace, Accommodations, Weekly CBT, Study Partners, and Drops follow those same controls. Booking uses the existing website checkout. In an enabled test environment, a confirmed receipt can be saved to Files or shared using the iPhone share sheet. Video tours use the existing TobixFUOYE video page.

## Run the simulator build on a Mac

Install Xcode and an iPhone simulator runtime. Launch Simulator, select a device, and install the finished iOS simulator artifact. If the file is a compressed archive, extract it first.

```sh
xcrun simctl install booted /path/to/Unibix.app
xcrun simctl launch booted com.tobixtech.unibix
```

To work from the source, use Node.js 24 and run `npm ci`, then `npm run typecheck`. Set `EXPO_PUBLIC_TOBIXFUOYE_KEY` to the TobixFUOYE Supabase **publishable** client key in your local environment before running `npm run ios`. Expo generates the native iOS project from `app.json` and `app.config.ts`. Changes to those files require regenerating the generated `ios` directory before the next local native build.

The downloadable source excludes account credentials, signing files, and local environment files. For a cloud build from that ZIP, confirm the publishable client key is available as `EXPO_PUBLIC_TOBIXFUOYE_KEY` in the Expo **preview** and **production** environments. The Supabase service role key belongs on the backend.

## Sign and test on an iPhone

1. Use the Apple Developer Program account that will own UniBix. On the same Apple team, register the bundle ID `com.tobixtech.unibix` and create its iOS app record in App Store Connect.
2. Open a terminal in the source folder and sign into Expo as TobixTech. Run the credentials command privately and select the same Apple team. EAS can manage the distribution certificate and provisioning profile for the app.
3. Build with the store profile. After it finishes, submit that exact build ID to App Store Connect.

```sh
npx --yes eas-cli@latest login
npx --yes eas-cli@latest credentials --platform ios
npx --yes eas-cli@latest build --platform ios --profile ios-production
npx --yes eas-cli@latest submit --platform ios --profile ios-production --id YOUR_IOS_BUILD_ID
```

4. In App Store Connect, wait for processing, complete any prompts, and add the processed build to an internal TestFlight group. Install TestFlight on your iPhone and accept your invitation. Future TestFlight uploads need a higher iOS build number. The Android version code is separate.

TestFlight can be prepared from a Windows laptop because EAS compiles in the cloud. To install directly on a registered iPhone instead, register it with `npx --yes eas-cli@latest device:create` and build with `--profile ios-preview`. That profile uses Apple ad hoc signing and includes the registered devices in its provisioning profile.

- [EAS iOS submission guide](https://docs.expo.dev/submit/ios/)
- [Apple internal TestFlight testing](https://developer.apple.com/help/app-store-connect/test-a-beta-version/add-internal-testers/)

## Test notifications, links, and offline use

- Sign in with a test FUOYE account, force-quit, and reopen the app. Download a CBT pack and guide, switch to airplane mode, and check that both reopen. Check the exam timer, question grid, and result.
- Allow notifications in Word of the Day. It schedules local reminders for Tuesday and Friday at 8 a.m. local time. In TobixAI, try “Remind me to read in 2 minutes” to check iPhone delivery quickly. Test rescheduling, canceling, and changing the app's notification permission in iOS Settings.
- Campus announcements and background TobixAI reply alerts need iOS remote push integration. App signing and APNs credentials are separate. Enable Push Notifications for the Apple App ID, configure an APNs key privately with the selected push provider, add iOS registration and delivery to the shared backend, and test delivery on a signed iPhone build. The current notification provider path uses Android FCM registration. [Expo push setup](https://docs.expo.dev/push-notifications/push-notifications-setup/)
- The app registers the `unibix://` scheme. To open shared TobixFUOYE HTTPS links directly in UniBix, serve an `apple-app-site-association` file without redirects at `https://app.tobixfuoye.com.ng/.well-known/apple-app-site-association`. Include the Apple Team ID and bundle ID and match the shared routes accepted by `src/share/model.ts`. Set `UNIBIX_IOS_UNIVERSAL_LINKS=1` for the signing build once the file is live. [Apple associated domains](https://developer.apple.com/documentation/xcode/supporting-associated-domains)
- In a test environment with Accommodations enabled, open a video tour, try a sandbox checkout, and select **Save or share PDF** for a confirmed payment. Verify account switching preserves receipt privacy.

## Prepare for a public App Store release

TestFlight is the beta step. Public release also needs the store listing, screenshots, support and privacy information, and App Review. Check Apple's account-deletion requirement if UniBix creates accounts and the moderation requirements before launching user-generated features such as anonymous talk or marketplace. [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
