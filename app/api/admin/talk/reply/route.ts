import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"

/**
 * POST /api/admin/talk/reply
 *
 * Posts a reply on behalf of Tobix (always badged with `is_tobix_reply = true`).
 * Any authenticated user reaching this endpoint is treated as admin —
 * matches the existing /admin tabs pattern in this app where every
 * authenticated session has full RLS write access to admin tables.
 *
 * Body: { post_id, parent_comment_id, body }
 */
export async function POST(req: Request) {
  let payload: { post_id?: string; parent_comment_id?: string; body?: string }
  try {
    payload = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  const post_id = payload.post_id?.toString().trim()
  const parent_comment_id = payload.parent_comment_id?.toString().trim() || null
  const body = payload.body?.toString().trim().slice(0, 2000)

  if (!post_id || !body) {
    return NextResponse.json({ error: "post_id and body are required" }, { status: 400 })
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 })

  const svc = createServiceClient()
  const { data: inserted, error } = await svc
    .from("talk_comments")
    .insert({
      post_id,
      parent_comment_id,
      user_id: user.id,
      display_name: "Ikeh Dominion",
      body,
      is_tobix_reply: true,
    })
    .select(
      "id, post_id, parent_comment_id, user_id, display_name, body, is_tobix_reply, like_count, created_at",
    )
    .single()

  if (error || !inserted) {
    return NextResponse.json({ error: error?.message ?? "Insert failed" }, { status: 500 })
  }
  return NextResponse.json({ comment: inserted })
}
