# Adsterra invisible-creative bug fix

## Confirmed by source audit
The current network renderer set `iframe.style.opacity = filled ? 1 : 0`. A custom injected MutationObserver script alone set `filled` by posting `tbx-ad-creative-ready` to the parent. This detection is heuristic and can miss an actual advertisement, so a valid publisher creative would remain entirely invisible even when loaded. The overlay text "Sponsored content loading…" was displayed independently of the vendor and caused the apparent indefinite load.

## Fix
- Always render the approved, sandboxed publisher iframe visibly, without an opacity gate.
- Remove the loading text which incorrectly implied the browser was waiting for network inventory.
- Retain the internal-only fallback when the heuristic sees no creative within 10 seconds in-view or 18 seconds from activation. This fallback is still heuristic and may replace valid creatives it cannot detect, so production browser verification is required.
- Do not inject duplicate publisher units or repeatedly refresh tags.
- Preserve the CBT 3-external : 1-internal preference introduced by PR #207. PR #207 was merged into main but not yet serving on production when checked.

## Provider integration concern
The existing sandboxed `srcDoc` publisher-tag technique may not be supported by Adsterra and may have its own network-origin or browser limitations. This fix removes **a definite site-side invisibility bug**, but does not guarantee actual publisher fill. Request a supported async or iframe-friendly integration from Adsterra support if codes remain blank.

## Verification
Test the latest-head preview on desktop and mobile with blockers disabled, using browser developer tools Network/Console and the publisher's impression dashboard. Check network-enabled versus disabled, no-fill internal fallback, network code requests, no unexpected redirects or overlays, and that active timed CBT attempts stay ad-free.
