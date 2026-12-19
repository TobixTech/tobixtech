# Anonymous Tobix Talk: release candidate

This is a parallel draft, not a production change. Nothing in this branch should be enabled or applied separately from the integrated UniBix release. Standard Tobix Talk stays unchanged. UniBix.com.ng has no duplicate feed or discussion content.

## Surfaces

- Students on Tobix Fuoye: `/talk/anonymous` (first-party, noindex, sign-in and owned profile required to read/write).
- Staff: `/admin/unibix/anonymous-talk` (verified Supabase administrator only). Review every submitted topic/reply, or keep/remove reported entries.
- Native: apply `docs/unibix/anonymous-talk-native.patch` to the latest Android source checkout and mount `AnonymousTalkScreen` as an in-app entry under Campus → Chat.
- Shared data: `POST /api/unibix/anonymous-talk`. JSON contract below. The same feature flag controls all server entry points: `UNIBIX_ANONYMOUS_TALK_ENABLED=1`; absent/off returns 404. Existing mobile live/pilot permissions still apply. No notifications or public messages.

## Native wiring

Add a dedicated authenticated method to the gateway that uses the same token refresh and generation guards as its existing `request` method. Use only the fixed first-party path and reject parameter override of `action`:

```ts
async anonymousTalk(
  action: "list" | "mine" | "submit" | "report",
  args: Record<string, unknown>,
  signal?: AbortSignal,
) {
  const generation = this.generation
  const token = await this.access()
  if (generation !== this.generation) throw new Error("Sign-in required")
  const result = await this.send("/api/unibix/anonymous-talk", { ...args, action }, token, signal)
  if (generation !== this.generation) throw new Error("Sign-in required")
  return result
}
```

Pass a stable callback from the active signed-in gateway. Mount the screen only under a verified FUOYE profile and existing content-gating rules; unmount on sign-out/account change, and return to regular Talk on back. Add a discreet link to `/talk/anonymous` on existing Tobix Talk and to `/admin/unibix/anonymous-talk` on existing UniBix admin inside the integrated branch. Keep links hidden when the flag is off; the native caller may use a successful `list` to gate its optional entry. Do not add a browser detour for native.

## Contract

- `list`: optional `parentId` (one top-level thread) and `offset`; returns approved `posts`, optionally the approved `thread`, `nextOffset`.
- `mine`: last 40 own submissions with their moderation state.
- `submit`: `body` (8–800 characters), optional `parentId`; accepts into pending queue only.
- `report`: `postId`, `reason` in `harassment, personal-info, spam, other`; idempotent by verified account + post.
- Browser staff alone: `moderation` queues; `review` with `postId` and `decision` in `approve, reject, keep, remove`.
- Staff and student API responses never include author or reporter identifiers. Only service-private tables record them for abuse handling. Posts and replies are text only, not Markdown/HTML. They may not include names/accusations, contact details, links or other identifying information; staff must review for context. HTML-like text is displayed literally.
- No default opt-in, push, or activity cross-linking. Rotating staff duties and retention are launch operations, not assumed by this code.

## Integrated QA and rollout prerequisites

1. Apply `scripts/332_unibix_anonymous_talk.sql` only to isolated review data after receiving the shared QA go-ahead. Verify anon/authenticated have no table and no RPC access, and feature-off gives 404 with no database calls.
2. Check two synthetic student profiles plus staff on web and native: submit -> author alone sees pending -> staff approve -> other sees generic Anonymous student -> reply remains pending until reviewed -> report -> staff keep/remove -> removed parent hides child discussion. Check ordinary Tobix Talk unaffected and unrelated/nonpilot accounts denied as applicable.
3. Verify rate limits, basic personal-contact checks, anonymous report redaction and single report per account. Test flags and sign-out on the exact signed build. Do not use real student activity as the test sample.
4. Before any enablement, name the moderator and agree an escalation/report review schedule and retention policy.
