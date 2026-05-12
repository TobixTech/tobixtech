import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { verifyAdminSession } from "@/lib/admin-auth"

export async function POST(req: NextRequest) {
  const session = await verifyAdminSession()
  if (!session.valid) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { commentId, featured } = await req.json()
  if (!commentId) {
    return NextResponse.json({ error: "Comment ID required" }, { status: 400 })
  }

  const supabase = await createClient()

  const { error } = await supabase
    .from("talk_comments")
    .update({
      is_featured: featured ?? true,
      featured_at: featured ? new Date().toISOString() : null,
    })
    .eq("id", commentId)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ success: true, featured })
}
