import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { pingIndexNow } from "@/lib/indexnow"

/**
 * POST /api/talk/comments
 *
 * Body: { post_id, parent_comment_id?, display_name, body }
 *
 * Auth: requires a logged-in Supabase auth user. RLS would normally
 * enforce this, but we double-check server-side and also auto-flag the
 * comment as a Tobix reply when the user has the `is_admin` metadata
 * flag set (set in the Supabase dashboard / via the admin signup).
 */
export async function POST(req: Request) {
  let payload: {
    post_id?: string
    parent_comment_id?: string | null
    display_name?: string
    body?: string
  }
  try {
    payload = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  const post_id = payload.post_id?.toString().trim()
  const parent_comment_id = payload.parent_comment_id?.toString().trim() || null
  const display_name = payload.display_name?.toString().trim().slice(0, 60)
  const body = payload.body?.toString().trim().slice(0, 2000)

  if (!post_id || !display_name || !body) {
    return NextResponse.json(
      { error: "post_id, display_name, and body are required" },
      { status: 400 },
    )
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: "Sign in to comment" }, { status: 401 })
  }

  // Verify the post exists & is published before inserting (prevents
  // orphan comments against deleted/hidden posts). We also grab the
  // slug so we can ping IndexNow with the canonical URL after insert.
  const { data: post } = await supabase
    .from("talk_posts")
    .select("id, slug")
    .eq("id", post_id)
    .eq("is_published", true)
    .maybeSingle()
  if (!post) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 })
  }

  const isAdmin = Boolean(user.user_metadata?.is_admin)

  // Use service client so the comment_count trigger can bump even if the
  // anon user wouldn't normally have UPDATE rights on talk_posts.
  const svc = createServiceClient()
  const { data: inserted, error } = await svc
    .from("talk_comments")
    .insert({
      post_id,
      parent_comment_id,
      user_id: user.id,
      display_name,
      body,
      is_tobix_reply: isAdmin,
    })
    .select(
      "id, post_id, parent_comment_id, user_id, display_name, body, is_tobix_reply, like_count, created_at",
    )
    .single()

  if (error || !inserted) {
    console.error("[talk/comments] insert error:", error)
    return NextResponse.json({ error: error?.message ?? "Insert failed" }, { status: 500 })
  }

  // Fire-and-forget: tell IndexNow the thread changed so search engines
  // recrawl quickly (new comments = new long-tail content).
  void pingIndexNow(`/talk/${post.slug}`)

  return NextResponse.json({ comment: inserted })
}
