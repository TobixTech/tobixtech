# UniBix 1.2.3 (build 8): TobixAI chat polish and keyboard fit

Apply this consolidated overlay to the official 1.2.0 Review/Support Android base.
This supersedes the 1.2.2 chat UI, which the owner reported still let Gboard cover
the composer and put the header beneath the system status icons. Use the real
public app config, auth preflight, and verified Hermes key from the build steps.

TobixAI renders as its own activity-content screen inside the existing Android
safe area, not a separate fullscreen dialog. Native keyboard geometry measures
only the part of the activity content that the current IME overlaps, subtracting
bottom space React already reserves. No keyboard text, extra privileges, or data
is read. There is one small avatar header, cyan and charcoal message bubbles,
and one pill composer. Plus opens Chat history and Study schedules; upper-right
compose starts a new chat. Saved chats and existing schedules are not migrated or
recreated, and stay on this device as before. Study notifications remain best effort.

Smoke on Android: upgrade from 1.2.2 without uninstalling; verify status/header
separation, long drafts and Send above Gboard, rotation and keyboard dismiss,
opening the Plus panel, saved history after restart, then a confirmed reminder.
Do not claim this handset check solely from automated results.

Schedules stops waiting after three seconds if Android does not return the reminder
queue. The previous list remains visible for in-screen refreshes and editing
is disabled until a fresh read succeeds. Retry is available. This is not a change
to the notification delivery or its OS-managed timing.
