# External ad networks removed from TobixFuoye
Owner explicitly rejected intrusive betting/promotional overlays and requested full removal of Adsterra and Monetag.

- Monetag PR #210 closed unmerged. Neither its In-Page Push nor Vignette script was published from that PR. Monetag verification meta removed from root layout.
- Adsterra provider and all `ad_placements.network_enabled` values disabled immediately in Supabase. Placements switched to `internal_first`, preserving their active status and campaigns.
- Publisher network selection removed from ad delivery API; only active, eligible owned/direct sponsor campaigns can render even if stale network flags are submitted.
- Adsterra iframe component, Google AdSense component, and approved network tag registry are removed from runtime and source.
- Ad Studio stays available for business campaigns, rotation, analytics, enquiries and placement toggles; it cannot re-enable legacy external networks.
- Reassess any future ad network independently with ad-quality controls, no popunders or betting promotions, and confirmation that active CBT attempts remain uninterrupted.
- No exam question, student or campaign rows were deleted.

Release test: external domains `bicea.org`, `quge5.com`, `nap5k.com`, `n6wxm.com` absent from served page and runtime requests, owned promotion still appears where eligible, no overlays on admission/home/CBT, admin manages campaigns normally.
