import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { pingIndexNow } from "@/lib/indexnow"

/**
 * POST /api/admin/talk/indexnow
 *
 * Triggered client-side from the admin Talk tab right after a new post
 * is inserted (or updated), so search engines learn about the new
 * /talk/[slug] URL within seconds. Authenticated only — same gate the
 * rest of the admin dashboard uses.
 *
 * Body: { slug: string } — the slug of the talk_posts row that changed.
 */
export async function POST(req: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 })
  }

  let payload: { slug?: string; slugs?: string[] }
  try {
    payload = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  const slugs = [
    ...(payload.slug ? [payload.slug] : []),
    ...(Array.isArray(payload.slugs) ? payload.slugs : []),
  ]
    .map((s) => s.toString().trim())
    .filter(Boolean)
    .slice(0, 50)

  if (slugs.length === 0) {
    return NextResponse.json({ error: "No slugs provided" }, { status: 400 })
  }

  // Always include the index page too — its post list just changed.
  const urls = ["/talk", ...slugs.map((s) => `/talk/${s}`)]
  void pingIndexNow(urls)

  return NextResponse.json({ ok: true, pinged: urls.length })
}
