# TobixFuoye event logos

The visible header and footer share the regular FUOYE wordmark and event schedule. The favicon and share image do not change with events. Every date uses Africa/Lagos time.

- **Christmas:** December 1–31 each year.
- **Easter:** Gregorian Easter Sunday and Easter Monday each year.
- **Eid al-Fitr / Eid al-Adha:** an Eid image is ready. Add locally confirmed start and end dates to `CONFIRMED_EID_DATES` in `lib/brand-event-logos.ts`. Leave unconfirmed dates blank.
- **Other events:** Add an image under `public/brand-events/` and a dated entry to `CAMPUS_EVENTS`. Use YYYY-MM-DD for the inclusive dates (example: `{name: "Matriculation", start: "2027-02-08", end: "2027-02-08", src: "/brand-events/matriculation.webp"}`). Deploy the configuration once; the logo activates and expires on schedule without another release.

Precedence: campus events (first listed wins), confirmed Eid windows, Easter, Christmas, then the normal logo. If an event image cannot load, the regular FUOYE logo is used. The legacy mark is the last fallback.
