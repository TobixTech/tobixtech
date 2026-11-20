# Added approved CBT ad units
Publisher-supplied Adsterra code, supplied 2026-11-20:
- Banner 160×300: `8f0ac6e1cf51c8fea6e3a3fbd6a97a20`, `https://bicea.org/22/8f0ac6e1cf51c8fea6e3a3fbd6a97a20`.
- Banner 468×60: `47d7ea86b833bb83286e6bd0f83218bc`, `https://bicea.org/22/47d7ea86b833bb83286e6bd0f83218bc`.

The approved codes are whitelisted in `lib/ads/studio.ts`; code uses the existing safe sandboxed `AdsterraUnit`.
Two server-side, admin-toggleable placements `exam_catalog_vertical` and `exam_catalog_wide` are added. They appear at separated breaks after 12 and 18 exam cards where enough exams exist, along with existing Native and 300×250 breaks. Other breaks retain internal promotions. The 468×60 slot spans the grid on desktop, with an internal card substituted on narrow viewports.

Database `ad_placements` records need inserting for the two new slot keys. External ad content is never guaranteed (provider availability and browser blockers may prevent fill); do not reload scripts repeatedly. Ad unit selection remains subject to admin network enablement. Neither placement should interrupt an active timed CBT attempt.

**Release test:** verify preview build, desktop/mobile placement flow, approved frame scripts, own-ad fallback, no duplicate publisher unit, provider impression reporting. Do not merge without validation.
