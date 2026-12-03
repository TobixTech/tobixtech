import { NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"
import { recordProfileCommunityActivity } from "@/lib/profile-community-activity"

/**
 * POST /api/talk/likes
 *
 * Body: { post_id?: string, comment_id?: string, visitor_id: string }
 *
 * Anonymous likes using a visitor_id (fingerprint/localStorage ID).
 * No auth required - anyone can like posts and comments.
 *
 * Toggle behaviour: if the visitor already liked the target, the row is
 * deleted; otherwise it's inserted. The DB trigger keeps the
 * post.like_count / comment.like_count counters in sync.
 */
export async function POST(req: Request) {
  let payload: { post_id?: string; comment_id?: string; visitor_id?: string }
  try {
    payload = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  const post_id = payload.post_id?.toString().trim() || null
  const comment_id = payload.comment_id?.toString().trim() || null
  const visitor_id = payload.visitor_id?.toString().trim()

  if ((!post_id && !comment_id) || (post_id && comment_id)) {
    return NextResponse.json(
      { error: "Provide exactly one of post_id or comment_id" },
      { status: 400 },
    )
  }

  if (!visitor_id) {
    return NextResponse.json({ error: "visitor_id is required" }, { status: 400 })
  }

  const svc = createServiceClient()

  // Look up existing like by visitor_id
  const lookup = svc.from("talk_likes").select("id").eq("visitor_id", visitor_id)
  const { data: existing } = post_id
    ? await lookup.eq("post_id", post_id).maybeSingle()
    : await lookup.eq("comment_id", comment_id!).maybeSingle()

  if (existing) {
    const { error } = await svc.from("talk_likes").delete().eq("id", existing.id)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    await recordProfileCommunityActivity(post_id ? "post_unlike" : "comment_unlike")
    return NextResponse.json({ liked: false })
  }

  const { error } = await svc.from("talk_likes").insert({
    visitor_id,
    post_id,
    comment_id,
  })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  await recordProfileCommunityActivity(post_id ? "post_like" : "comment_like")
  return NextResponse.json({ liked: true })
}
