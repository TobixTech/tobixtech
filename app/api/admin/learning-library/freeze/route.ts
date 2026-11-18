import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"

async function requireAdmin() {
  const session = await createClient()
  const { data: { user }, error } = await session.auth.getUser()
  // User metadata is writable by the user. Only trusted app_metadata can authorize this mutation.
  return !error && (user?.app_metadata?.role === "admin" || user?.app_metadata?.is_admin === true) ? user : null
}

export async function POST(request: Request) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  let body: { semester?: unknown; examId?: unknown; frozen?: unknown }
  try { body = await request.json() }
  catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }) }
  if (typeof body.frozen !== "boolean") return NextResponse.json({ error: "Invalid freeze state" }, { status: 400 })
  const db = createServiceClient()
  if (body.examId !== undefined) {
    if (typeof body.examId !== "string" || !/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(body.examId))
      return NextResponse.json({ error: "Invalid exam ID" }, { status: 400 })
    const { data, error } = await db.rpc("admin_toggle_exam_freeze", { p_exam_id: body.examId, p_frozen: body.frozen })
    if (error) return NextResponse.json({ error: "Unable to update exam freeze state" }, { status: 500 })
    if (!data) return NextResponse.json({ error: "Exam not found" }, { status: 404 })
    return NextResponse.json({ frozen: body.frozen, examId: body.examId })
  }
  if (body.semester !== "first" && body.semester !== "second")
    return NextResponse.json({ error: "Invalid semester" }, { status: 400 })
  const { data, error } = await db.rpc("admin_toggle_semester_freeze", { p_semester: body.semester, p_frozen: body.frozen })
  if (error) return NextResponse.json({ error: "Unable to update semester freeze state" }, { status: 500 })
  return NextResponse.json({ frozen: body.frozen, semester: body.semester, affected: data })
}
