import { NextResponse } from "next/server"
import { getIndexNowKey } from "@/lib/indexnow"

/**
 * IndexNow ownership-verification key file.
 *
 * IndexNow needs to confirm we own the host before accepting our
 * URL submissions. The protocol expects a plain-text file containing
 * just the key. By default it's expected at /{key}.txt at the root,
 * but the spec also supports `keyLocation` in the API request body —
 * which is what our `pingIndexNow` helper uses, pointing here.
 *
 * Cache aggressively — the key never changes within a deployment.
 */
export async function GET() {
  return new NextResponse(getIndexNowKey(), {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400, immutable",
    },
  })
}
