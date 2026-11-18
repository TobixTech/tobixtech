# TobixFuoye advertising audit and rebuild (November 18, 2026)

## Problems found in existing code

1. Global interstitial opened 900ms after every page entry and re-triggered on popstate / `[data-ad-trigger]` clicks, separated only by 15 seconds, making navigation uncomfortable.
2. The only dismiss affordance was a small low-contrast X in an upper corner. No countdown, obvious skip button, or automatic dismissal.
3. Interstitial delays could be set freely by creatives in Admin, and impression settings accepted unlimited appearances. Users could repeatedly receive disruptive interstitials.
4. Ad cards/floating formats had hardcoded site-owner images and names regardless of the advertiser's uploaded ad creative.
5. Unvalidated ad CTA destinations were passed directly to navigation elements.
6. `GET /api/ads` returned all ad database fields and accepted unchecked target strings; the admin mutation route checked only for **any logged-in user** rather than a trusted administrator. Admin list access was also not guarded by a verified admin role.
7. Client ad retrieval and lifecycle did not abort fetches on unmount. Visibility and session state were fragile during navigation.
8. The page placement selector in Admin is not a fully automatic insertion engine; placements still need explicit components in page templates. Treat it as descriptive inventory metadata until additional slot orchestration is implemented.
9. Campaign impression/click analytics are not currently stored server-side. Dashboard counters in this PR intentionally describe inventory, not fabricated conversion performance.

## Rebuild in this branch

- One central ad policy for safe page targeting, link/image validation, formats and interstitial timing.
- Interstitial manager never intercepts navigation, does not trigger on popstate or clicks, skips exams, authentication, booking, payments, support and other sensitive paths. Once per session and a 30-minute browser cooldown.
- Global interstitial shows after an initial 2.5-second browsing period, without blocking initial page load. Creative immediately begins a strict six-second lifetime.
- Dismiss X **and labelled Close** are visible immediately. Large **Continue to website** button becomes available at the 3-second mark; automatic removal at 6 seconds (no consent or action required). Escape and backdrop click dismiss too.
- Ad fetches are abortable, skip missing creative, respect session limits, and fail closed (never obstruct content).
- All variants (banner, short, large, card, floating, interstitial) use the selected ad's own title, image and CTA; use a neutral graphic when no image exists; include **Sponsored** labelling; prominent dismiss controls and responsive width.
- Public endpoint exposes only approved ad creative on active scheduled campaigns, with target/variant allowlists. Admin writes require server-verified Supabase user with trusted `app_metadata` role; requested fields are allowlisted, numbers clamped, and links validated.
- Admin dashboard uses private API for complete inventory, shows active/total/interstitial counts, and displays immutable 3s/6s timing.
- No database schema changes, no existing campaign deletions, and no production modifications.

## Release verification

- Review scope on a protected branch; audit authorization and test admin login, create/edit/pause/delete.
- Check all six ad variants in dark/light mode on mobile (320px, 375px, 768px) and desktop.
- Interstitial manual 0s Close, Continue at 3s, auto-close at 6s; verify no overlay remains after route changes.
- Verify new tab visit, first page access, back/forward, localStorage blocked and multiple tab sessions.
- Verify no interstitial on exams, payment, login, admin, contact/support or personal/booking flows.
- Test scheduled targeting, empty ad inventory, invalid CTAs, missing ad image and repeated ad impressions.
- Confirm RLS and lack of admin mutations by ordinary signed-in users.
- Verify page layout stability, no images being replaced with unrelated founder photos, no pointer-events overlays after dismissal.

## Build blocker

The Vercel team returned HTTP 402 `api-deployments-free-per-day` with 24-hour retry window when trying to build a new preview from the latest branch. Previously READY previews cover only early partial commits, **not the complete rewrite**. Therefore this branch must remain draft/unmerged until a full Next.js production build and browser smoke tests can run after Vercel quota is restored.

The existing user-visible content remains immediately accessible because no DB migration or production deployment is part of this change.
