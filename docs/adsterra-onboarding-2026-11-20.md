# Adsterra chosen as TobixFuoye external network (20 Nov 2026)

## Received publisher codes and integration status (20 Nov 2026)
User-supplied snippets have been integrated into the ad renderer on this branch:
- **Native Banner**: `https://bicea.org/21/be3acc47f2b62b703d6870757fe93135`, container `container-be3acc47f2b62b703d6870757fe93135`
- **300×250 iframe banner**: `https://bicea.org/22/9a1d29d56eed0ac4f6ff93832245db8f`
- **320×50 iframe banner**: `https://bicea.org/22/d7ab6b03d24f7263cac544832732d64f`
- **728×90 iframe banner**: `https://bicea.org/22/83a42dce4841248396098ea6b41bd047`
- The original snippets **#2 and #3 were identical**. A separate 320×50 unit was subsequently supplied and added.
- The supplied domain `bicea.org` also appears in contemporary Adsterra delivery examples, but only the exact user-supplied URLs are allowed.
- Units are rendered in sandboxed iframes, labelled Advertisement. Display is suppressed when banner width exceeds mobile viewport. One active instance per ad key per route is used to avoid duplicate injection.
- Server delivery requires **global Adsterra enabled AND per-placement network enabled**. The former is an admin-only control; both are currently disabled by default. AdSense may remain off.
- Exact native/banner rendering, attribution and CPM need browser/Adsterra dashboard testing; a code commit alone cannot confirm ad impressions or earnings.
- **Do not enable before test:** verify scripts display under iframe isolation, are non-disruptive on mobile, create no unexpected redirects and report impressions correctly.
- If the sandbox prevents Adsterra delivery, evaluate a separately audited first-party DOM integration, not arbitrary script injection, before enabling.
- Adsterra's own material allows native banners in the page body and provides configuration choices for mobile layouts. External tag behaviour can change.

## Current status
The publisher chose Adsterra. This is a **selection and onboarding step**, not live Adsterra monetization. Only the publisher-supplied ad code is integrated; no network URLs were fabricated.

- Supabase `ad_network_settings` now permits `provider='adsterra'` and has a disabled Adsterra row.
- Existing AdSense configuration remains disabled and its legacy adapter is not used unless explicitly configured.
- Ad Studio displays Adsterra as the primary network with step-by-step instructions.
- Native Banner and standard Banner are the intended external formats. No popunder, Social Bar, VAST or interstitial video.
- Existing TobixFuoye house promotions and direct sponsors still work. PR #198 contains the extra slots.

## Publisher action required
1. Visit Adsterra Publisher dashboard, register `tobixfuoye.com.ng`, select educational/general category and request Native Banner and standard Banner units.
2. After approval, use **Get code** for the approved units.
3. Provide the **complete exact code snippets**, specifying which is Native Banner and which is standard Banner, and whether it is JSAsync or iFrame Sync. Do not share account password, payout credentials or API tokens.
4. Review the code and script domains, add a restricted adapter for the obtained format, validate on preview, then enable selected slots from Ad Studio.
5. Verify a payout method usable in Nigeria with Adsterra before expecting withdrawals.

## Official Adsterra documentation
- https://adsterra.com/blog/turn-a-profit-with-native-banners/
- https://adsterra.com/blog/how-to-add-ads-to-wix-website-with-ad-codes/

Native banners are JSAsync by default according to Adsterra. Do not reuse one JSAsync banner unit repeatedly on the same page until Adsterra confirms it works in that configuration; Adsterra cautions that JSAsync banners should be added only once on a given page. Request distinct units or use alternate internal sponsor inventory for high-frequency catalogue cards.

## Database adaptation (already applied)
```sql
BEGIN;
ALTER TABLE public.ad_network_settings DROP CONSTRAINT ad_network_settings_provider_check;
ALTER TABLE public.ad_network_settings ADD CONSTRAINT ad_network_settings_provider_check CHECK (provider IN ('adsense','adsterra'));
ALTER TABLE public.ad_network_settings DROP CONSTRAINT ad_network_settings_publisher_id_check;
ALTER TABLE public.ad_network_settings ADD CONSTRAINT ad_network_settings_publisher_id_check CHECK (
 publisher_id IS NULL OR (provider='adsense' AND publisher_id ~ '^ca-pub-[0-9]{16}$')
);
INSERT INTO public.ad_network_settings(provider,publisher_id,enabled)
 VALUES('adsterra',NULL,false) ON CONFLICT(provider) DO NOTHING;
COMMIT;
```

The four approved user-supplied codes are whitelisted in the renderer, but external delivery remains off until QA and explicit dashboard enablement.
