# Site Availability feature

Implemented on branch `feat/admin-site-maintenance-controls`, pending preview QA and deployment.

- In `/admin`, open **Page Availability** to manage a global public-site maintenance mode or individual paths (including optional subpages).
- Configure any message and heading; save. All nine initial records are **disabled**, so no page is intentionally offline.
- Authorized writes are restricted to Supabase trusted `app_metadata` admins. Anonymous users can read *only public notice fields* under RLS, not update them.
- Next middleware reads enabled settings using the public read-only anon token with a 1.5s deadline and 10s in-memory TTL. Enabled paths rewrite to `/maintenance` with HTTP 503, `Retry-After` and `noindex`.
- `/admin`, `/auth`, `/api`, `/maintenance`, static assets and robots/sitemap routes are not affected. Note: protected admin login uses the existing routing.
- Specific path rules match exactly. Turning on "include subpages" makes a path prefix match; the longest matching rule determines the notice. Global `*` overrides all public routes unless a more specific enabled rule is present.
- Existing content, Supabase exam rows, publications and ads are never modified by toggling a notice.
- Potential downside: maintenance for a parent route with child pages could intercept a sensitive child page. Verify the chosen route before enabling.
- The separate ad inventory PR #198 was updated to suppress ads on `/maintenance`.

## Test matrix required before merging
1. Global enabled, visit `/`, `/about`, and nested `/exam-practice/...`: notice with HTTP 503. Admin route and admin API continue working.
2. Global disabled, enable `/about` only: `/about` intercepted, `/exam-practice` and `/` available.
3. Enable `/courses` with include children: `/courses/...` intercepted, exact sibling not.
4. Confirm inactive defaults and toggle changes refresh within 10 seconds; visit on mobile.
5. Confirm unauthenticated request to `/api/admin/site-maintenance` cannot write.
6. Confirm notice is not indexed; no public ad or interstitial appears on maintenance screen after both PRs merge.
7. Confirm existing supabase authentication, course-PIN middleware, and webhook paths remain unchanged.
8. Run a complete Next.js typecheck, production build and preview route QA before merging.

**No changes were deployed to the live website.**
