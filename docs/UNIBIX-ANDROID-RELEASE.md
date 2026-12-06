# UniBix Android releases
Paths in this source overlay are relative to the website repository. Apply patches/site-navigation.patch against its current homepage/admin shell rather than overwriting those large files. The /admin/unibix page also imports the separately prepared push-panel.tsx.

## Configure
- Existing production R2 environment must support read/write at unibix/staging/ and unibix/official/.
- Configure production-only UNIBIX_RELEASE_MANAGEMENT=1 and UNIBIX_RELEASE_TICKET_SECRET as a random secret of at least 32 characters. The test package keeps its own feed and is untouched.
- Merge an R2 bucket CORS rule for https://tobixfuoye.com.ng, method PUT, with allowed request headers Content-Type and If-None-Match. Do not replace existing media rules. Keep the bucket private. Consider a lifecycle expiration for unibix/staging/ only; never expire published APKs or the current pointer.
- Vercel Function timeout for verify+publish is 180s (Fluid Compute). Storage read/seal round trips and UI should be tested with the actual 43 MB release, not only a tiny fixture. Upload and download bypass Vercel's 4.5 MB body limit.

## Publish
1. Build the official package com.tobixtech.unibix, monotonically increasing Android version code. Use the existing official release key. Verify with apksigner verify --verbose --print-certs and check the signer’s recorded fingerprint, package/version with aapt dump badging, and SHA-256. Do not publish a debug/test APK or attach credentials.
2. Open /admin/unibix with the existing trusted admin account. Stage the signed APK, version, build, and notes. Leave the optional days field empty unless there’s a reason to force updates. The earliest required update is three days after publication.
3. Staged upload targets a private one-file R2 key. It expires in five minutes, can only create that key once, and binds MIME and byte length. Confirm the signing attestation and publish. The server independently checks the bytes and SHA-256 before copying to an immutable content-addressed key and replacing the live pointer with an ETag precondition. Server does not prove Android signing; the step 1 check is mandatory.
4. Verify the published /unibix page, canonical /unibix/download/official/<filename> download, SHA-256 of a full downloaded copy, and /api/unibix/releases/com.tobixtech.unibix. The canonical URL redirects to a freshly signed 15-minute R2 GET, and the first-party HEAD confirms size. An unavailable object is hidden from both the update feed and the public landing page. Ordinary authenticated users must get 403 on the release API.
5. Pause and resume public downloads/update prompts in the same dashboard. Already-issued R2 links expire within 15 minutes. Students who already installed the app aren't affected by a paused download, except update prompts are no longer offered.

## CLI for release automation if browser CORS cannot yet be updated
Use an already authorized trusted admin session. POST the same JSON payloads from the authorized web application, do not export the user's browser cookies. The staged PUT URL is a restricted bearer capability. CLI can upload only that exact APK using Content-Type: application/vnd.android.package-archive and If-None-Match: * with a fixed Content-Length. Keep the capability private. Publish from the same trusted admin session. No storage credentials leave the server.
