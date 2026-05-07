import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"

/**
 * POST /api/talk/likes
 *
 * Body: { post_id?: string, comment_id?: string }  — exactly ONE of them.
 *
 * Toggle behaviour: if the user already liked the target, the row is
 * deleted; otherwise it's inserted. The DB trigger keeps the
 * post.like_count / comment.like_count counters in sync.
 */
export async function POST(req: Request) {
  let payload: { post_id?: string; comment_id?: string }
  try {
    payload = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  const post_id = payload.post_id?.toString().trim() || null
  const comment_id = payload.comment_id?.toString().trim() || null

  if ((!post_id && !comment_id) || (post_id && comment_id)) {
    return NextResponse.json(
      { error: "Provide exactly one of post_id or comment_id" },
      { status: 400 },
    )
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Sign in to like" }, { status: 401 })

  const svc = createServiceClient()

  // Look up existing like
  const lookup = svc.from("talk_likes").select("id").eq("user_id", user.id)
  const { data: existing } = post_id
    ? await lookup.eq("post_id", post_id).maybeSingle()
    : await lookup.eq("comment_id", comment_id!).maybeSingle()

  if (existing) {
    const { error } = await svc.from("talk_likes").delete().eq("id", existing.id)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ liked: false })
  }

  const { error } = await svc.from("talk_likes").insert({
    user_id: user.id,
    post_id,
    comment_id,
  })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ liked: true })
}
