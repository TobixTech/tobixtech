# TobixFuoye

FUOYE student platform by Tobix Tech: CBT practice, course materials, admission assistance, accommodation and roommate matching, community Q&A, and personalized guidance.

**Live site:** https://tobixfuoye.com.ng

## What goes live

Every push or merge to **main** triggers Cloudflare Workers Builds. The website and mobile API deploy after Cloudflare checks pass. Compare [the live revision](https://tobixfuoye.com.ng/api/site-version) with the latest main commit. See [deployment and rollback](docs/operations/github-to-cloudflare.md).

The [mobile folder](mobile/README.md) holds UniBix Android and iOS. Phone releases still use Expo, signing and separate publication. Supabase retains the live data.

## Where to start

- [Platform architecture & route map](docs/architecture/PLATFORM_MAP.md): which features exist, what should be merged, and what is legacy.
- [Security and Email Studio v2 PR](https://github.com/TobixTech/tobixtech/pull/212): current in-progress modernization. Do not merge until authentication, RLS, cron and payment flows are validated.
- [Supabase Cron activation runbook](docs/operations/supabase-cron-activation.sql): staged scheduling after the app is deployed.
- [Email verification template](supabase/email-templates/student-email-otp.html): must be installed in the Supabase Auth dashboard.
- [Operational guides](WEBSITE_MANAGEMENT_GUIDE.md) and [editing guide](EDITING_GUIDE.md).

## Stack

Next.js App Router, React/TypeScript, Tailwind CSS, Supabase Auth + Postgres/RLS, Resend emails, Cloudflare Workers hosting through OpenNext. Payment and AI integrations live behind server route handlers.

## Local development

```bash
pnpm install
pnpm dev
```

Open http://localhost:3000. Supply required environment variables through a local `.env.local` file; never commit credentials.

```bash
pnpm exec tsc --noEmit
node scripts/security-regressions.mjs
pnpm build
```

## Code conventions

- `app/`: URL routes, layouts, API handlers. Keep business logic outside route handlers where possible.
- `components/`: reusable UI, with feature-specific subdirectories.
- `lib/`: server services, domain logic, auth and external integrations.
- `supabase/migrations/`: version-controlled SQL changes. Audit RLS before promoting.
- `docs/`: architecture, release notes and runbooks.
- Use one canonical path per student feature; preserve redirects for externally shared links.
- Student identity means a verified Auth session, never posted email/name/device ID.
- Admin authorization must be checked on every privileged API.
- Keep transactional and marketing email preferences separate.

## Release workflow

1. Make small, reviewed changes on a feature branch.
2. Validate TypeScript, build, security checks and representative student journeys in preview.
3. Apply compatible migrations and confirm backups/rollback plans.
4. Merge to main, verify the Cloudflare build and live revision, and retest the affected journeys.

See the platform map for current known migration blockers and planned modules.
