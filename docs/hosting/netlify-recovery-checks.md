# TobixFuoye recovery deployment

Build the isolated recovery branch on Netlify with pnpm and Node 22. Keep unrelated previews and agent runs free of production service credentials. The Supabase service role is strictly server-only. When transferring a variable from a dashboard, enter only its value, never a dotenv assignment, and never record it in source or logs.

Before a domain change:

- Verify the homepage, public admission catalogue, CBT catalogue, and a published study guide against the existing Supabase project.
- Verify authorized sign-in and an isolated practice attempt without exposing marking keys or changing existing student data.
- Separately verify UniBix’s release feed and the unchanged signed APK via the existing private R2 storage. Test links and redirects under both intended hostnames.
- Keep payment flows, mass push and scheduled sends inactive until their provider integrations and duplicate-delivery safeguards are verified on the new host.
- Record prior DNS values and verify HTTPS. Change only the relevant web records and preserve mail and verification records.

## Read-only R2 recovery

The Netlify production deployment uses a dedicated object-read-only credential scoped to the existing TobixFuoye media bucket. Preview and development do not receive that credential. The download routes reuse the current immutable signed Android artifact; do not add release-ticket write credentials, upload a replacement, or enable push or payment dispatch as part of this recovery. Verify the public release feed and the existing download after deployment.
