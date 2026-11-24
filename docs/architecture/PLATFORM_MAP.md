# TobixFuoye platform map and codebase audit
Updated 24 November 2026. Source: `security-email-v2` branch; statuses reflect code review, not all verified in the live browser.

## One-sentence explanation for a new developer
TobixFuoye is a Next.js student hub for FUOYE, combining CBT practice, study resources, admission guidance, accommodation/roommate services, a student community, and TobixAI. Supabase provides authentication/data, Resend delivers outbound email, and Vercel hosts the web app.

## Student-facing information architecture

| Primary area | Entry | Student tasks | Supporting/legacy routes |
|---|---|---|---|
| Student Hub | `/student-tools` | Find all working tools in one place | Previously an empty Coming Soon shell; replaced in this branch |
| Study & CBT | `/exam-practice` | Browse exams, take CBT, review scores, see attempt history and bookmarks | `/exam-practice/[id]` (classic) and `/exam-practice/exams/[id]` / `/exam-practice/test/[attemptId]` (newer); both paths are active candidates, do NOT delete until migrated |
| Study resources | `/study-resources` | Find course resources and revision | `/study-resources/revision`; `/exam-practice/revision` is a redirect to the canonical page |
| Admission | `/admission` | Cutoffs, eligibility, fees, departments | `/jamb-guide`, `/admission/eligibility`, `/admission/fees`, `/admission/department/[slug]` |
| Accommodation | `/accommodation` | Search housing, negotiate, book and pay | `/accommodation/roommate`, `/accommodation/request`, `/booking/[code]`, `/payment/bank/[id]`, `/list-hostel`, `/partner/dashboard` |
| Community | `/talk` | Posts, Q&A, replies, notifications | `/talk/[slug]`, `/talk/category/[category]`, `/talk/community-questions`, `/community` (separate thematic landing page) |
| Personal support | `/tobix-ai`, `/review-support` | Ask questions, rate product, report faults | `/faq`, `/contact`, `/exam-practice/support` |
| Account settings | `/notification-preferences` | Opt into/out of optional email channels | Student identity lives in modal and Supabase auth; no separate student login page |
| Developer/brand | `/projects`, `/skills`, `/about` | Learn about Tobix Tech founder/services | `/about-authority`, `/projects/frixtalk`, `/projects/mobix-tv`, `/courses`; should be visually secondary to student journeys |

Do not delete routes without checking Google Search Console, incoming links, database references, and usage analytics. Preserve working booking codes, exam links, bookmarks and search indexing.

## Distinctive technical concepts
- **Student profile**: `auth.users.id` is the canonical authenticated owner, linked to `user_profiles.auth_user_id` when verified. A posted email, first name, device fingerprint, or browser localStorage value is NOT authorization.
- **CBT**: two generations coexist: classic `exam_attempts` + `practice_exams` and the newer CBT exam-set flows. Consolidate into one shared identity/history service before redirecting legacy routes.
- **Room booking**: `agreement_codes` and `booking_groups` represent different parts of the payment and roommate journey. Booking codes are identifiers, not payment confirmation.
- **Email**: `email_preferences` represents distinct optional consents. `notification_outbox` queues deduplicated events, the worker dispatches via Resend; Supabase `pg_cron` should schedule protected requests after launch.
- **Admin**: `/admin` currently contains multiple features in a single very large client component; server routes must validate trusted admin identity independently.

## Current code layout
```text
app/
  page.tsx                   home and discovery
  student-tools/             unified Student Hub
  exam-practice/             classic and new CBT interfaces
  study-resources/           learning resources and revision
  admission/ + jamb-guide/   eligibility, cutoffs and guidance
  accommodation/ + booking/  housing, negotiation, bookings, payments
  talk/ + community/         community questions
  admin/                     admin management UI
  api/                       authenticated route handlers
components/
  navigation.tsx             shared top navigation and mobile dock
  email-gate-modal.tsx       verified student onboarding
  ads/                       internal/AdSense ad slots
  talk/                      community presentation
  ui/                        shared UI primitives
lib/
  supabase/                  browser, server and privileged clients
  student-identity.ts        verified student profile lookup
  notifications/             templates, queue, cron authorization
  cbt/                       CBT utilities and catalog
  security/                  shared secret hashing
  email.ts                   provider adapter and legacy templates
supabase/migrations/         tracked schema changes
supabase/email-templates/    email template assets for manual auth configuration
docs/architecture/           this map and developer decisions
docs/operations/             cron activation and rollback steps
scripts/                     validations and operational scripts
```

## Concrete complexity findings
- `app/admin/page.tsx`: ~4,194 lines, covering several management domains. **Highest priority to decompose** into modules by feature and a shared admin shell; do not rewrite all at once.
- `app/accommodation/client.tsx`: ~2,126 lines, mixing property browsing, AI chat, booking and roommate state. Extract independently testable client modules in stages.
- `app/api/accommodation/negotiate/route.ts`: ~1,021 lines, containing AI streaming, data access, chat and booking updates. Move business rules to `lib/accommodation` and keep HTTP route thin.
- `app/exam-practice/[id]` and `app/exam-practice/exams/[id]`: two CBT journeys; consolidate later with redirects that preserve IDs.
- `/community` and `/talk`: overlapping community concepts. Keep `/talk` the interaction surface and fold informational community content into it or the Student Hub.
- `/about-authority`, `/skills`, and `/projects`: mostly founder/portfolio content. Preserve SEO links but move out of the primary FUOYE navigation.
- `/student-tools` was a placeholder despite existing tools. This branch replaces it with functional links.
- `/exam-practice/revision` already redirects to `/study-resources/revision`. Do not duplicate the revision engine.

## Proposed long-term feature modules (migration targets)
```text
features/
  auth/           modal, verification, auth-aware hooks
  student/        profile, dashboard, preferences
  study/          CBT, exam history, bookmarks, revision, resources
  admission/      screening, cutoffs, fees, official guide
  accommodation/  catalog, booking, roommate, messages, payments
  community/      posts, comments, reactions, reports
  communications/ email templates, queues, preferences
  admin/          sidebar, dashboard, each feature tab
lib/
  integrations/   Supabase, Resend, payments, WhatsApp
  security/       guards, rate limits, audit logs
```
Adopt this gradually. Avoid bulk moves that invalidate imports, route patterns or data connections.

## Highest-priority next migrations
1. **RLS**: protect chat history and agreements from unrestricted client reads/writes; migrate the two affected booking UI components to scoped server handlers first.
2. **Auth email**: in Supabase Authentication email template, use `{{ .Token }}` instead of `{{ .ConfirmationURL }}`. Configure the production site URL and redirect allow list. HTML is in `supabase/email-templates/student-email-otp.html`. This must be applied via the Supabase Auth dashboard.
3. **Cron**: remove `vercel.json` schedule in favor of `pg_cron` + `pg_net`. Apply `docs/operations/supabase-cron-activation.sql` only after new cron routes are deployed and secret stored in Vault.
4. **Emails**: test one verified email, preference changes, unsubscribe, CBT completion, queue/retry and admin preview.
5. **CBT migration**: unify classic/new attempts and result history; protect all account endpoints.
6. **UI**: audit mobile device states, empty states, keyboard navigation, site-wide search and consistency.

## Security and operational invariants
- Never ship service-role keys to the browser, log secrets, or put secrets in Git.
- Every admin API must require trusted Auth role; do not accept `x-admin-password` from browser localStorage.
- A payment status changes only from trusted processor events or audited admin reconciliation, never by entering a booking code.
- Email marketing requires separate explicit opt-in; a user registering for CBT or booking is not an automatic subscriber.
- `CRON_SECRET` is a credential and is **not** a premium Vercel feature. Keep it protected even when Supabase schedules the calls.
- Do not merge untested changes into production; review PR and run end-to-end tests first.
