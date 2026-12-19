# UniBix 1.2.4 (build 9): Study Schedules and first-launch consent

Replay this consolidated overlay on the official 1.2.0 Review/Support source base.
Use the verified official Firebase config and exact Supabase publishable key. Neither
is carried in this source overlay. Use the release preflight and check the key in the
compiled Hermes string table before signing.

Android Study Schedules reads the existing app-private Expo schedule store on the
native module thread, without the failing broadcast-return path. Only local study
DateTrigger records with the UniBix channel and marker are returned or canceled.
Existing pending reminders need no re-creation; expired/delivered reminders may
already have been removed by Android. Cancelling uses the standard Expo scheduling
delegate with the narrow study scope. Notification delivery timing is unchanged.

On a fresh official Android install, show a dismissible explanation with Enable
notifications and Not now after navigation has loaded and the app is foregrounded.
Only Enable may trigger Android's permission dialog or attach the opt-in to the first
signed-in account; Not now or a dismissal records a choice without asking Android.
Existing launch choices are respected and settings still allow a later change.
Test fresh Allow and Not now separately, and update without uninstalling to test that
an already-pending reminder is listed. Check delivery separately on a handset.
