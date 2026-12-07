import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { recordProfileCommunityActivity } from "@/lib/profile-community-activity"
import { pingIndexNow } from "@/lib/indexnow"

/**
 * POST /api/talk/comments
 *
 * Body: { post_id, parent_comment_id?, display_name, body, visitor_id }
 *
 * Anonymous comments - no auth required. Anyone can comment with a
 * display name and visitor_id for tracking.
 */
export async function POST(req: Request) {
  let payload: {
    post_id?: string
    parent_comment_id?: string | null
    display_name?: string
    body?: string
    visitor_id?: string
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
  const visitor_id = payload.visitor_id?.toString().trim()

  if (!post_id || !display_name || !body) {
    return NextResponse.json(
      { error: "post_id, display_name, and body are required" },
      { status: 400 },
    )
  }

  if (!visitor_id) {
    return NextResponse.json({ error: "visitor_id is required" }, { status: 400 })
  }

  const svc = createServiceClient()

  // Verify the post exists & is published before inserting (prevents
  // orphan comments against deleted/hidden posts). We also grab the
  // slug so we can ping IndexNow with the canonical URL after insert.
  const { data: post } = await svc
    .from("talk_posts")
    .select("id, slug")
    .eq("id", post_id)
    .eq("is_published", true)
    .maybeSingle()
  if (!post) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 })
  }

  if (parent_comment_id) {
    const { data: parent, error: parentError } = await svc.from("talk_comments").select("id")
      .eq("id", parent_comment_id).eq("post_id", post_id).eq("is_hidden", false).maybeSingle()
    if (parentError) return NextResponse.json({ error: "Could not verify the reply target" }, { status: 503 })
    if (!parent) return NextResponse.json({ error: "That comment is no longer available on this post" }, { status: 404 })
  }

  const { data: inserted, error } = await svc
    .from("talk_comments")
    .insert({
      post_id,
      parent_comment_id,
      visitor_id,
      display_name,
      body,
      is_tobix_reply: false, // Only admin can set this via admin panel
    })
    .select(
      "id, post_id, parent_comment_id, visitor_id, display_name, body, is_tobix_reply, like_count, created_at",
    )
    .single()

  if (error || !inserted) {
    console.error("[talk/comments] insert error:", error)
    return NextResponse.json({ error: error?.message ?? "Insert failed" }, { status: 500 })
  }

  // Fire-and-forget: tell IndexNow the thread changed so search engines
  // recrawl quickly (new comments = new long-tail content).
  void pingIndexNow(`/talk/${post.slug}`)

  await recordProfileCommunityActivity("comment_posted")
  return NextResponse.json({ comment: inserted })
}

/** Public-only quick discussion reader. Never include account or visitor IDs. */
export async function GET(req: Request) {
  const slug = new URL(req.url).searchParams.get("slug")
  if (!slug || slug.length > 240) {
    return NextResponse.json({ error: "A post slug is required" }, { status: 400 })
  }

  const supabase = await createClient()
  const { data: post, error: postError } = await supabase
    .from("talk_posts")
    .select("id")
    .eq("slug", slug)
    .eq("is_published", true)
    .maybeSingle()
  if (postError) return NextResponse.json({ error: "Comments unavailable" }, { status: 503 })
  if (!post) return NextResponse.json({ error: "Post not found" }, { status: 404 })

  const { data, error } = await supabase
    .from("talk_comments")
    .select("id, post_id, parent_comment_id, display_name, body, is_tobix_reply, like_count, created_at")
    .eq("post_id", post.id)
    .eq("is_hidden", false)
    .order("created_at", { ascending: true })
    .order("id", { ascending: true })
    .limit(500)

  if (error) return NextResponse.json({ error: "Comments unavailable" }, { status: 503 })
  return NextResponse.json({ comments: data ?? [] }, { headers: { "Cache-Control": "private, no-store" } })
}
