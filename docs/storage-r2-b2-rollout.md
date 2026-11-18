# TobixFuoye: R2 + B2 resilient storage rollout

**Status:** draft PR only. Not deployed. No live bucket or credential is created by this change.

## Existing problem
On 2026-11-18, Vercel Blob had only 330 MB stored, but its 10 GB data-transfer allowance was exceeded. The new system therefore avoids direct Vercel Blob uploads and routes file delivery through R2/B2 presigned objects. The existing Blob content is **not migrated by this PR** and can remain unavailable until Vercel resumes access.

## Architecture
```text
Next.js on Vercel (app)
   | -> /api/media/prepare -> server checks identity, mime, size, rate limit, records pending
   | <- 5-minute signed PUT URLs for R2 + B2
Browser PUTs file directly to R2 and B2; large files never pass through Vercel
   | -> /api/media/complete -> server HEAD-verifies each object and finalizes inventory
   | <- permanent https://tobixfuoye.com.ng/api/media/<UUID> URL
Browser GETs /api/media/<UUID> -> server verifies R2 or backup exists
   | <- 307 to short-lived signed GET URL on functioning provider
Supabase media_assets stores provider flags, ownership and private access token hash.
```

For private verification photos and bank receipts, use unguessable capability links with high-entropy tokens. The capability is a bearer secret and MUST NOT be posted publicly. A future phase should replace persistent capabilities with authorization checked by booking/payment role and short-lived viewer sessions; do not treat URL secrecy as full user authentication.

## What the account owner needs to do

### A. Cloudflare R2 (primary)
1. Create a Cloudflare account or sign in at https://dash.cloudflare.com/.
2. Open **R2 Object Storage**. Enable R2 billing if requested.
3. Create a bucket named e.g. `tobixfuoye-media` (choose Standard).
4. Open R2 **Manage API Tokens**, create a scoped token with **Object Read & Write** permission for only this bucket.
5. Save the **Account ID**, **Access Key ID**, **Secret Access Key**, and actual bucket name somewhere secure.
6. Set bucket CORS for the exact public origins `https://tobixfuoye.com.ng` and `https://www.tobixfuoye.com.ng`, allowing `PUT`, `GET`, `HEAD`, and `Content-Type`; add any separate staging origin used for testing.
7. **Do not change DNS nameservers or email records.** S3 API uploads and signed downloads use your account-specific R2 endpoint directly.

### B. Backblaze B2 (backup)
1. Create or sign in at https://www.backblaze.com/cloud-storage.
2. Create a **private bucket** with a unique name, e.g. `tobixfuoye-media-backup`.
3. Create a restricted **Application Key** with read/write access to this bucket.
4. Copy the **Key ID**, **Application Key**, **S3 Endpoint** (format `https://s3.REGION.backblazeb2.com`) and region (e.g. `us-west-004`). The account's actual region must match the endpoint.
5. Configure the bucket's **S3-compatible CORS** rules to permit `PUT` with `Content-Type` from your website and preview origin; do not allow every origin unnecessarily.

### C. Vercel project configuration
Open Vercel > `v0-tobix-tech-website` > Settings > Environment Variables. Copy variable **names**, not example secrets, from `.env.storage.example`. Restrict credentials to server-only variables. Do **not** send tokens or secret keys in chat, GitHub, browser JavaScript or screenshots.

Generate a strong `MEDIA_TOKEN_SECRET` locally: `openssl rand -hex 32`.

Add the settings to Preview first (ideally with isolated test buckets). Production only after QA. The old `BLOB_READ_WRITE_TOKEN` is not needed for the new upload flows, but leave it untouched until recovery of old files is completed.

### D. Database migration / release order
1. Provision credentials and buckets.
2. Apply migration `supabase/migrations/20261118000004_r2_b2_media_assets.sql` to a staging Supabase project first. RLS denies direct public data access; API routes use trusted service-role access.
3. Verify the table exists and its RLS policies, and ensure both browser CORS policies are effective.
4. Deploy a **preview build** for this PR. Test PDF, profile photo, hostel image and large hostel video.
5. Confirm each media row is marked `status=ready`, and both `r2_ready` and `b2_ready` are true.
6. Disable test-provider access temporarily and verify fallback retrieval works for already replicated objects.
7. Confirm private receipt and verification links are not publicly browsable without their secret access token.
8. Merge and deploy only after this passes; apply the migration to production **before** deploying the new code.
9. Keep original Vercel Blob links in DB until files are copied and validated. Do not delete or overwrite them based solely on string replacement.

## Media supported
- Hostel/partner images and videos (video max 100 MB)
- Admin hostel gallery photos, videos, and file uploads
- Student roommate profile images (max 3 MB)
- Student study materials, PDFs (max 35 MB) and associated images
- Advertising creatives
- Private payment receipts (up to 4 MB) and accommodation verification images (up to 4 MB) via existing multipart handlers; larger uploads require a separately authorized direct-upload flow.

## Important limitations / future hardening
- Each new browser file is uploaded to both providers directly. If one upload fails, the asset may be marked `backupPending`. A background retry/replication worker is a future hardening step; do not claim every asset has a backup unless both provider flags are true.
- Both providers have quotas and prices. Set usage alerts and budget limits. Cloudflare R2 egress is generally free but storage/operations may be billed. Backblaze B2 bandwidth and storage may be billed per current plan.
- Media URLs are stable at `/api/media/<id>`. Current GET does a short HEAD check before redirecting to a functioning provider; monitor per-request overhead and optimize with a CDN after load testing.
- The presigned URL generator should be integration-tested with the exact Cloudflare/B2 credentials; no provider can be smoke-tested without accounts. The Vercel build must pass before rollout.
- Some older brand imagery is hardcoded to Vercel Blob URLs in templates. It is NOT recoverable until the original Blob store is accessible or re-uploaded.
- Consider content scanning, image compression, file deletion/reconciliation and a signed private-viewer authorization service in subsequent work.
- Vercel Hobby plan/deployment restrictions remain separate from media hosting. This change cannot override Vercel account restrictions.

## Recovery of existing Blob objects
Once the Vercel Blob store reopens (the screenshot shows November 28, 2026), inventory all Blob URLs in Supabase and the repository. Retrieve every original file, verify byte size/hash, copy to R2+B2, verify backups, then update references to durable TobixFuoye media URLs. Keep a reversible URL mapping/manifest and preserve originals until all changed pages are tested.

Official references:
- https://developers.cloudflare.com/r2/api/s3/presigned-urls/
- https://developers.cloudflare.com/r2/buckets/cors/
- https://www.backblaze.com/docs/cloud-storage-s3-compatible-app-keys
- https://www.backblaze.com/docs/cloud-storage-enable-cors-with-the-s3-compatible-api
