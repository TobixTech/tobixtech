# CBT catalogue ad layout and integrity fix

The legacy CBT catalogue inserted an AdSlot after every two exam cards, alternating the Adsterra Native and 300x250 slots, but those same exact network unit keys were requested repeatedly. The Adsterra renderer has an explicit per-route/per-unit deduplication guard, causing later placements to vanish. The same external script may not reliably produce a creative on every request.

New layout:
- Insert a sponsored card after roughly every three exam cards.
- At the first suitable break, use the approved Native unit if network delivery is enabled.
- At the third break, use the approved 300x250 unit if enabled.
- Other breaks request **internal or direct sponsor only**, using the existing campaign inventory. No additional same-unit external tag injection or artificial refresh.
- Internal catalogue sponsor cards get a larger image, content area and CTA, roughly matching exam cards.
- The existing public footer ad (responsive 320x50 / 728x90) is unchanged.
- Source preference is only restrictive: `source=internal` prevents network selection; it never forces network delivery when disabled by admin.
- Campaign impression limits and admin enabled/disabled settings still apply; an empty slot is omitted when internal inventory is exhausted.

Testing: verify external/native and 300x250 appear at most once in catalogue, house slots remain visible, desktop/mobile wrapping, network disabled fallback, campaign frequency/session caps, no ads during active timed test, no changes to exam question ordering or scoring. Network ad fill and real Adsterra revenue require external browser/provider confirmation. We do not force iframe reloads or promise network ad creative at every slot.
