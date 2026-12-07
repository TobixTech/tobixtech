import { hasTrustedAdminRole } from "@/lib/admin-role"
import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { pingIndexNow } from "@/lib/indexnow"

/**
 * POST /api/admin/talk/reply
 *
 * Posts a reply on behalf of Tobix (always badged with `is_tobix_reply = true`).
 * Only an explicitly trusted admin can post a verified Tobix reply.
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

  if (user.is_anonymous || !hasTrustedAdminRole(user)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const svc = createServiceClient()
  if (parent_comment_id) {
    const { data: parent, error: parentError } = await svc.from("talk_comments").select("id")
      .eq("id", parent_comment_id).eq("post_id", post_id).eq("is_hidden", false).maybeSingle()
    if (parentError || !parent) return NextResponse.json({ error: "Reply target unavailable" }, { status: 404 })
  }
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

  // ── Notifications ──
  // Find every other student who has commented on this thread and drop
  // an unread notification into their inbox so the bell on /talk lights
  // up next time they visit. Excludes Tobix's own comments to avoid
  // self-notifications.
  const { data: priorCommenters } = await svc
    .from("talk_comments")
    .select("user_id")
    .eq("post_id", post_id)
    .eq("is_tobix_reply", false)
    .neq("user_id", user.id)

  const uniqueUserIds = Array.from(
    new Set((priorCommenters ?? []).map((c) => c.user_id).filter(Boolean)),
  )

  if (uniqueUserIds.length > 0) {
    await svc.from("talk_notifications").insert(
      uniqueUserIds.map((uid) => ({
        user_id: uid,
        post_id,
        comment_id: inserted.id,
        reason: "tobix_reply",
      })),
    )
  }

  // ── IndexNow ──
  // Look up the slug so we can ping the canonical URL. New Tobix replies
  // are the highest-value crawl signal — students searching for that
  // exact question land here.
  const { data: postRow } = await svc
    .from("talk_posts")
    .select("slug")
    .eq("id", post_id)
    .maybeSingle()
  if (postRow?.slug) {
    void pingIndexNow(`/talk/${postRow.slug}`)
  }

  return NextResponse.json({ comment: inserted, notified: uniqueUserIds.length })
}

