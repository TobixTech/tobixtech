# UniBix 1.2.2 (build 7): device-only TobixAI history

Replay this consolidated overlay onto the official 1.2.0 review/support Android source base.
Use the official project's exact publishable key and Firebase config; run the read-only
release auth check before assembling and verify the exact compiled Hermes key after.
Do not include credentials, device SQLite files or personal test records in artifacts.

TobixAI saves the latest 24 threads per verified FUOYE account in app-private SQLite
and up to 20 completed message/reply pairs per thread. A sent prompt is written before
starting the request; an interrupted send can be edited and retried. Chats do not sync
or appear in Android backup: the existing Expo SecureStore backup rule files allow only
shared preferences, minus SecureStore itself. Switching accounts requires normal verified
sign-in and isolates history in both the UI and store. A user can delete individual chats.
History from earlier builds cannot be recovered. Continuing a conversation sends only
the existing bounded context to the existing provider, without adding backend storage.
Study reminders are Android notifications, not guaranteed exact Clock alarms.

Device smoke after signing: upgrade an installed 1.2.1 build, send a harmless prompt,
leave/re-enter TobixAI, fully close/reopen the app, start another conversation, resume
and delete one, then confirm another authenticated account cannot see the first history.
Check Android scheduled reminder visibility and delivery separately. Do not log user text.

The AI now opens in a fullscreen native dialog with labeled Chat, History and Schedules
tabs, one compact header, and a composer anchored in the keyboard-resized layout.
Schedules displays upcoming Android reminders and supports preview/confirmation, add,
reschedule and cancel. A failed replacement keeps the prior schedule when possible;
uncertain rollback is disclosed. Android settings access is available; no new permissions.
Device smoke additionally: check Send above Gboard during typing, back navigation, confirm
a reminder, reschedule and cancel. Expo timing is still best effort, not a promised alarm.
