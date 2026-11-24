# Private chat history cutover checklist

**Status:** staged, NOT live. Do not apply `docs/security/chat-rls-cutover.sql` before the application release passes validation.

## Why this exists
The prior `chat_histories` policies allowed public reads/updates and gave all authenticated users broad access. This could expose student conversations. Chat sessions currently use high-entropy client-generated IDs; 68 historical chat records lack a recorded email, so direct identity enforcement without compatibility testing would silently hide valid history.

## Changes staged
- `/api/accommodation/history` uses a bounded, server-only service-role lookup keyed to one high-entropy legacy session ID; it refuses to return conversations claimed by other authenticated users.
- New accommodation conversations save `auth_user_id` from the verified Supabase session. Claimed conversations cannot be reopened by an unrelated user.
- Admin fetches chat histories only from `/api/admin/private-chats` with trusted role authorization.
- Accommodation chat updates poll a scoped endpoint instead of subscribing directly to a full-table realtime change stream.
- `docs/security/chat-rls-cutover.sql` removes unrestricted direct PostgREST rights after the application code is deployed.

## Required regression tests
1. Existing anonymous accommodation session can open its *own* chat, including a saved session with no email.
2. A random other session ID cannot enumerate or list chats, and a user cannot access a chat claimed by a different verified Auth ID.
3. Verified student can resume their own AI chat on multiple page visits and retain booking context.
4. Agent chat updates appear in the chat UI (polling interval ~8 seconds).
5. Admin dashboard loads private chat list with verified administrator session, not a public token.
6. Existing roommate agreement and bank-transfer pages still render; do not modify agreement RLS in this phase.
7. Validate zero new errors in Vercel function logs, and back up data before cutover.
8. Only AFTER a successful preview and production build, apply the SQL. Immediately verify anon/authenticated DB privileges are gone and server endpoints continue to function.

## Risk and next phase
Agreement codes have similarly broad policies; 12/14 current records lack occupant email. They need a secure booking-code capability or authenticated ownership migration before turning off direct public reads. This is **not** fixed by the chat policy cutover.
