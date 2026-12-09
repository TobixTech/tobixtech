# FUOYE marketplace batch candidate

Nothing is enabled by this change. Do not enable `UNIBIX_MARKETPLACE_ENABLED=1` or run `scripts/unibix_marketplace_batch.sql` on production during feature builds. Both the website and the endpoint return 404 with the flag unset. Apply the schema to the **private integrated staging** environment for the single batch QA round, using synthetic accounts/data, then review launch separately.

## Website
- `/marketplace` is the canonical first-party FUOYE marketplace route on Tobix Fuoye. It is deliberately noindex for this beta; signed-in students interact with inventory, not crawler-facing duplicated content.
- Add a discoverable link on the Tobix Fuoye campus pages only when the feature is enabled. Do not duplicate listings or the moderation UI on unibix.com.ng. The multi-campus discovery site can link to the canonical FUOYE route after rollout.
- Trusted staff see the Staff review tab. It shows pending listings, exact reports, approve/reject/hide actions, and single-report resolution. A draft stays private until seller submission and staff approval; edits to a rejected listing require resubmission, and published listings must be withdrawn or marked sold rather than edited in place.

## App
Apply `docs/unibix/marketplace-android.patch` to the exact current mobile source, then integrate `src/marketplace/screen.tsx` from the authenticated campus workspace without altering any existing entry. This patch adds one file; shared gateway, navigation, dock, and settings remain batch-owner responsibilities.

`MarketplaceScreen` props:
- `request(input, signal)`: call the existing verified-session/FUOYE gateway against the **fixed first-party path** `POST /api/unibix/marketplace`, with Bearer authentication, JSON body `input`, and the existing generation and abort handling. Return parsed JSON; surface same-origin API errors as Error instances. Memoize this function so rendering does not retrigger reads.
- `onBack()`: return to the campus workspace.
- `newDraftId()`: return a fresh secure UUID (sync or async; use the mobile install's Expo Crypto or existing secure UUID utility). The same unsaved draft ID persists through retries to avoid duplicate writes.
- Hide the entry in builds without the marketplace feature. Eligible users must have a linked student profile in the existing FUOYE Auth project. Admin moderation is web-only.

## Contract
- `browse` optionally accepts category and campus, `mine`, `inbox` (as buyer/seller), and `moderation-queue` are paginated with zero-based `page`; responses contain `items` and `hasMore`.
- Listing writes are `create`, `edit`, `submit`, `sold`, `withdraw`; edits and transitions require the current numeric `revision` for compare-and-set.
- Buyers may `report` a visible listing by category and `inquire` privately once per item. Only the owner can `reply` to that inquiry; this MVP permits one reply rather than a full chat system. No public email, phone, account IDs, payment identifiers, addresses, or URLs are needed. Text contact filters are conservative, and staff moderation remains essential (no free-text filter can guarantee absence of disguised contact information).
- Staff `moderate` with a decision and current revision. `resolve-reports` takes the opaque ID of a single report, not a reporter or listing ID. A resolved report does not silently hide a listing.
- No image upload, payments, escrow, shipping, or external contacts are implemented; no broadcast or notification is sent.

## Combined QA scenarios (not yet run)
1. Flag off: web and API blocked. Flag on in isolated staging: no anonymous access, unverified account denied, wrong-origin cookie POST denied.
2. Seller creates a private draft, retries same draft ID, edits, submits; a second student cannot view draft or modify it. Review rejects with a note; seller edits and resubmits. Staff approves, and browse includes only published offer.
3. Buyer filters by Oye/Ikole and categories, sees no seller private identifiers, private inquiry is visible only to buyer and seller, unrelated account cannot reply, owner reply shows once. Report ignores duplicate submissions and staff can resolve exactly one report.
4. Verify hide removes availability, stale revision fails, sold/withdrawn listing is no longer browsable, active mobile request cancels on navigation, and voice-over/TalkBack can use the listing form.
5. Confirm no public launch, production migration, public messages, or financial effects as part of private QA.
