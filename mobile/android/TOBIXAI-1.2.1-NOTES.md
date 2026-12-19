# UniBix 1.2.1 — TobixAI
Apply this source overlay to the UniBix 1.2 Review & Support Android source. Android package remains com.tobixtech.unibix; version code 5. Existing installs can update only if the APK is signed with the established release key.

The overlay does not include any signing keys, passwords or Firebase configuration. Supply the existing official Android Firebase application configuration in the controlled release environment. Do not substitute the UniBix Test config. Verify the APK's package, version, signer and file hash before releasing. Keep the update optional unless the owner separately requests a mandatory update.

The native changes focus the screen on the conversation, make replies wider, and allow a request to be stopped without losing the draft. The server change is separate and also benefits the currently installed version when deployed.

- The Android chat renders star emphasis, headings, numbered and bullet lists, quotes, and mobile-friendly tables without launching links.
- A request like “Remind me to read tomorrow at 7 pm” is parsed on the phone. Confirm before scheduling a one-time study notification. Android can deliver it later depending on device settings; this is not an exact alarm. No model access to timers, device actions, or user accounts.
- Talk to Tobix opens comments and replies natively, supports likes on posts and comments, and clearly shows when the server has disabled writing. Keep the website's official link rendering intact.
- The app-wide styling pass introduces shared dark-cyan surfaces, type sizes and rounded controls across Home, Campus, CBT, Study, profile, settings, and notifications. The existing campus selector, tab order and navigation structure are unchanged.
- Guide, news and room descriptions share the native text renderer. Keep poster links and formatting actions separately controlled.
- Build this direct-download update with `-PreactNativeArchitectures=arm64-v8a` to match the published 1.2.0 package's device support and avoid increasing the download with unused architectures.
