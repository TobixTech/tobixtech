# TobixFuoye Ad Studio v3: audit, rebuild and safe release

## Root cause of missing pop-ups
As of November 19, 2026, the active legacy interstitial campaigns had `frequency` 40 and 5.
The old browser banner selected the highest-priority interstitial first and rejected it if its per-slot frequency didn't match.
The outer interstitial manager then set `sessionStorage` to "shown" before fetching/rendering inventory, so on many visits **no interstitial appeared but the visitor was already capped**.

## Implementation on this feature branch
- `/api/ads/deliver?slot=...`: independently queries eligible published and scheduled campaigns. Interstitials are exempt from the obsolete per-campaign frequency modulo. Registered display slots are explicit and never render unsafe external scripts.
- Global interstitial is rendered into `document.body`, independent of parent transforms. Close is immediate; a large Continue appears at 3s; automatic dismissal at 6s; Escape/backdrop close and cleanup on route change. Only successful campaign selection consumes once-per-session/30-minute cap.
- One shared responsive `AdCreative` design for cards, short, large, banners, floating, interstitial. **Paid sponsor** creatives always show Sponsored and advertiser name; house promotions identify TobixFuoye.
- Internal house campaigns and direct sponsors share media uploads via existing R2/B2 media API, with source-specific labels. Ads can target exact slot (new) or a broad legacy page/variant match.
- Optional AdSense integration only through validated publisher ID and numeric unit IDs, in eligible **in-content** slots. No AdSense in the custom interstitial or floating promo.
- Dedicated Admin Ad Studio replaces the old oversized ad editor. Four major tabs plus sponsor enquiries: Campaigns (3-step wizard), Placements, Ad networks, Performance, Enquiries. Existing ads are not deleted.
- Server APIs enforce trusted admin roles for mutation and view access, allowing only sanitized settings. Public enquiry form is rate-limited with a honeypot and a private admin inbox.
- Daily event analytics for impressions, clicks and dismissals, using 1-hour per-visitor deduplication. These are usage events, not invoices or verified ad-network earnings.
- Public /advertise page, footer navigation, sitemap, robots metadata.
- Added targeted card/strip placements to the exam **catalog** and study resources, never the timed CBT test itself. Home, accommodation, courses, community and guide slots remain supported.
- Reserved large homepage sponsor is **off by default** to prevent accidental overloading.

## Database migration
`supabase/migrations/20261118000006_ad_studio_v3.sql`
- Additive `ads.advertiser_kind`, `advertiser_name`, `slot_key`, `booked_amount_ngn`.
- New restricted tables `ad_placements`, `ad_network_settings`, `ad_events`, `ad_analytics_daily`, `ad_inquiries`.
- No destructive DDL. RLS is enabled; all Data API public grants revoked. Inherited legacy campaigns default to house and retain current active state. No billing or payment collection logic.

## Release order
1. Review the schema and permissions, apply on **isolated staging** first. Back up the production ads data before applying to production.
2. Run `pnpm run build` and a preview of the **exact final head** commit. Confirm admin authentication, page loading, campaign list, creative upload and editing.
3. Smoke-test an active house pop-up at homepage/catalog, immediate close, continue at 3s and auto-close at 6s; confirm no pop-up on exam-taking pages, checkout, support, private pages.
4. Verify all visible placements at 320, 360, 375, 390, 768 and desktop widths, with dark/light themes. Test absent/broken ad images and empty inventory.
5. Verify no pop-up cap is consumed if inventory is empty or query fails. Verify rotation among eligible campaigns.
6. Test direct sponsor creation, pause, targeting, dates, event reporting and ad image upload to R2/B2.
7. Confirm AdSense remains DISABLED by default; only turn on with an approved publisher account and unit IDs. Verify external provider content against its placement policies.
8. Test sponsor enquiry form (required fields, no auto-charge), admin enquiry permissions, spam limit, email contact link.
9. Apply additive migration to production only once QA is ready, then deploy the tested build. Observe errors before expanding placements.

## Current blocker
A preview of the early implementation failed because a literal `\\n` was inserted into a Study Resources import. This has been fixed in a later commit. Vercel then returned **HTTP 402** (`api-deployments-free-per-day`) on attempts to build the final branch. **Latest head has not passed a full build.** Do not merge/deploy until the build is green.

## Not yet included
- Automatic AdSense earnings sync or advertiser billing/checkout (must not invent revenue).
- Adsterra, ExoClick, or arbitrary JavaScript tag ingestion (requires separate provider-specific approval and security review).
- Background automated ad optimization, A/B experiments or impression-based billing.
