# How TobixFUOYE goes live

[TobixTech/tobixtech main](https://github.com/TobixTech/tobixtech/tree/main) is the source for the website and mobile API at [tobixfuoye.com.ng](https://tobixfuoye.com.ng). The same private repository holds [UniBix mobile](../../mobile/README.md). The separate UniBix marketing site uses its own repository.

## Make a change

1. For a direct website edit, save it as a **commit to main** on GitHub. From a laptop, commit locally and push to main. To review first, use a branch and a pull request. The production build starts after the merge.
2. On GitHub, open the commit and check **Workers Builds: tobixfuoye-cloudflare**. Cloudflare fetches the exact Git commit, installs website dependencies, runs pnpm run cf:checked and deploys on success. The public site continues to serve the previous version during the build.
3. Open [the current live revision](https://tobixfuoye.com.ng/api/site-version). Its 12 characters should match the start of the GitHub commit ID. A queued build may take several minutes. In Cloudflare, open Workers & Pages → tobixfuoye-cloudflare → Builds for logs and Deployments for the traffic history.
4. Confirm the affected website journey. [Feature switches](https://tobixfuoye.com.ng/api/unibix/features) and the [Android release](https://tobixfuoye.com.ng/api/unibix/releases/com.tobixtech.unibix) are independent of the website revision.

## Production configuration

- Cloudflare Workers Builds watches main in the repository root. The old recovery branch is historical. Avoid a second deploy job or uploading a separate checkout manually.
- The build command is `pnpm run cf:checked`. It runs source checks, booking authorization tests, Next.js with TypeScript, OpenNext and output checks. Cloudflare runs these checks itself. GitHub Actions status is separate.
- The deploy command is `pnpm exec opennextjs-cloudflare deploy --keep-vars --message=main-$WORKERS_CI_COMMIT_SHA`. Keep the label as a single argument when OpenNext calls Wrangler. It records the source SHA on the Worker version. Use the existing Worker and bindings.
- The app still reads Supabase at runtime. Publishing does not copy student records into Git, apply SQL, start a new scheduled Worker, change rollout switches or publish phone binaries. Review migrations separately and keep deployed clients compatible.
- Keep service credentials, provider keys, build tokens and signing files out of Git. Supply only the publishable client key and public project URL for the website client. The Worker holds the server secrets.
- Limit main push and merge access to trusted maintainers. Everyone with that access can change production code. Use a reviewed branch for authentication, payments or schema-dependent changes.

## If something goes wrong

Check the failing stage in Cloudflare. Fix a failed build on a branch or revert the offending commit on GitHub. If a live release must be undone quickly, restore the last known good compatible version under Cloudflare Deployments, then revert the offending Git change so the next push cannot bring it back. Verify the website, CBT catalogue, sign-in, mobile API and feature settings. Never roll back student data or payments to undo a code change.
