import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"

/**
 * GET /api/talk/notifications
 *   Returns the current user's unread Talk-to-Tobix notifications.
 *   Used by <TalkNotificationsBell /> to render a red dot count.
 *
 * PATCH /api/talk/notifications
 *   Body: { ids?: string[], post_id?: string, all?: boolean }
 *   Marks the listed notifications (or every notif tied to that post,
 *   or every unread notif) as read. Called when the user opens the
 *   thread page so the bell count drops to zero on the next refresh.
 */

export async function GET() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    // Not signed in → empty list (the bell renders nothing).
    return NextResponse.json({ notifications: [], unread_count: 0 })
  }

  const { data, error } = await supabase
    .from("talk_notifications")
    .select(
      `
      id, post_id, comment_id, reason, is_read, created_at,
      post:post_id ( title, slug ),
      comment:comment_id ( body, display_name, is_tobix_reply, created_at )
      `,
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(20)

  if (error) {
    console.error("[talk/notifications] select error:", error.message)
    return NextResponse.json({ error: "Could not load notifications" }, { status: 500 })
  }

  const notifications = data ?? []
  const unread_count = notifications.filter((n) => !n.is_read).length
  return NextResponse.json({ notifications, unread_count })
}

export async function PATCH(req: Request) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 })

  let payload: { ids?: string[]; post_id?: string; all?: boolean }
  try {
    payload = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 })
  }

  const svc = createServiceClient()
  let q = svc
    .from("talk_notifications")
    .update({ is_read: true })
    .eq("user_id", user.id)
    .eq("is_read", false)

  if (Array.isArray(payload.ids) && payload.ids.length > 0) {
    q = q.in("id", payload.ids.slice(0, 100))
  } else if (typeof payload.post_id === "string" && payload.post_id) {
    q = q.eq("post_id", payload.post_id)
  } else if (!payload.all) {
    return NextResponse.json({ error: "Specify ids, post_id, or all" }, { status: 400 })
  }

  const { error } = await q
  if (error) {
    console.error("[talk/notifications] update error:", error.message)
    return NextResponse.json({ error: "Could not mark read" }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
