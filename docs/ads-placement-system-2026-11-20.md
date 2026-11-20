# TobixFuoye advertising system: phase one (20 November 2026)

## Model
Two kinds of campaigns: house promotions and paid direct sponsors, shown in existing AdCreative formats; optional external network units use the current adapter. All ads must be visibly labeled. No video interstitials.

## New placements
- `sitewide_footer`: one compact promotion above footer on eligible public pages.
- `sitewide_inline`: one editorial-page promotion when the page has no dedicated ad slots.
- `exam_catalog_secondary`: alternating card with `exam_catalog`, inserted after each two published exam cards.
- `exam_intro`: native unit before a timed CBT starts.
- `exam_review`: unit visible only after the final score.
- Pre-existing home/accommodation/talk/course/admission placements retained; current campaign data not deleted.

## Safety
- No ads in admin, auth/account, checkout/payment/booking, contact, privacy or terms areas via sitewide fallback.
- No sitewide ad in a live timed exam; no pop-up on live exam or result routes.
- Welcome pop-up is an in-site house/direct-promotion modal, **not** a Google ad or externally injected popunder.
- Always immediately dismissible; automatic close duration 10–15 sec (default 12), configurable via trusted-admin Ad Studio; session cap and cooldown remain.
- External network inventory remains off until approved publisher IDs/codes are supplied; do not paste arbitrary tags into content forms.
- New placement keys and runtime settings were added directly in Supabase; code-side slot registry matches them.
- The global fallback avoids adding two bonus slots where bespoke placements already exist.

## External network evaluation
Adsterra is a candidate for native banners / standard banners (site-specific codes required, after approval). Monetag is a secondary candidate. AdSense is optional, not enabled. Do not claim guaranteed CPM/RPM for any location. **Adsterra's April 2026 official list of supported Hyperwallet local-bank countries does not include Nigeria**, so Nigerian payout availability and precise payment method must be checked with the publisher dashboard before committing.

## Remaining QA / deployment
- Test responsive catalog with 2, 4, 10, and 50 exams and screen readers.
- Test runtime setting changes from admin and verify 10, 12, 15 sec automatic closing.
- Check session cap, immediate Close, background-tab visibility and close on navigation.
- Check ad campaigns with no eligible creative do not reserve blank spaces.
- Test every eligible route, including frozen exam detail pages, and ensure no ads on protected paths.
- Build/typecheck preview deployment before merge.
- Integrate Adsterra only after getting verified per-site JavaScript ad code and selecting nonintrusive formats.
- Do not automatically merge or deploy until QA.

## Supabase schema patch (already executed, repeat-safe)
```sql
create table if not exists public.ad_runtime_settings (
 id smallint primary key default 1 check (id=1),
 interstitial_enabled boolean not null default true,
 interstitial_auto_close_seconds integer not null default 12 check (interstitial_auto_close_seconds between 10 and 15),
 updated_at timestamptz not null default now()
);
alter table public.ad_runtime_settings enable row level security;
revoke all on public.ad_runtime_settings from anon, authenticated;
insert into public.ad_runtime_settings(id,interstitial_enabled,interstitial_auto_close_seconds)
values (1,true,12) on conflict(id) do nothing;
insert into public.ad_placements(slot_key,label,page_target,variant,active,delivery_mode,network_enabled,sort_order)
values
 ('sitewide_footer','Public pages footer','all','short',true,'internal_first',false,140),
 ('sitewide_inline','Public pages inline','all','card',true,'internal_first',false,141),
 ('exam_catalog_secondary','Exam catalog secondary','study','card',true,'internal_first',false,70),
 ('exam_intro','CBT before starting','study','short',true,'internal_first',false,71),
 ('exam_review','CBT results and review','study','short',true,'internal_first',false,72)
on conflict(slot_key) do nothing;
```
