import { hasTrustedAdminRole } from "@/lib/admin-role"
import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"

/**
 * DELETE /api/talk/comments/[id]
 *
 * Allows a user to delete their own comment. Admins (is_admin meta) can
 * delete any comment for moderation. We rely on the service client so
 * the comment_count trigger can decrement on talk_posts.
 */
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 })

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 })

  const svc = createServiceClient()
  const { data: row } = await svc
    .from("talk_comments")
    .select("user_id")
    .eq("id", id)
    .maybeSingle()
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const isAdmin = hasTrustedAdminRole(user)
  if (row.user_id !== user.id && !isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { error } = await svc.from("talk_comments").delete().eq("id", id)
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
