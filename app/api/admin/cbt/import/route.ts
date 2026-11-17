import { NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"
import { requireCbtAdmin } from "@/lib/cbt/admin"
import { validateCsv } from "@/lib/cbt/csv"

export const runtime = "nodejs"
const MAX_BYTES = 2 * 1024 * 1024
const MAX_QUESTIONS = 500

async function readBody(request: Request): Promise<{ exam_set_id: string; csv: string; preview: boolean }> {
  const size = Number(request.headers.get("content-length") || 0)
  if (size > MAX_BYTES) throw new Error("File exceeds 2 MB")
  const raw = await request.text()
  if (new TextEncoder().encode(raw).length > MAX_BYTES) throw new Error("File exceeds 2 MB")
  const body = JSON.parse(raw) as Record<string, unknown>
  return {
    exam_set_id: typeof body.exam_set_id === "string" ? body.exam_set_id : "",
    csv: typeof body.csv === "string" ? body.csv : "",
    preview: body.preview === true,
  }
}

export async function POST(request: Request) {
  if (!(await requireCbtAdmin())) return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  let body: Awaited<ReturnType<typeof readBody>>
  try { body = await readBody(request) }
  catch { return NextResponse.json({ error: "Invalid JSON or file too large (max 2 MB)" }, { status: 400 }) }

  if (body.csv.length === 0) return NextResponse.json({ error: "CSV is required" }, { status: 400 })
  let parsed: ReturnType<typeof validateCsv>
  try { parsed = validateCsv(body.csv) }
  catch (e) { return NextResponse.json({ error: e instanceof Error ? e.message : "Invalid CSV" }, { status: 400 }) }
  if (parsed.questions.length > MAX_QUESTIONS) {
    return NextResponse.json({ error: "Limit imports to 500 questions at a time" }, { status: 400 })
  }
  if (body.preview) return NextResponse.json({
    valid_rows: parsed.questions.length, errors: parsed.errors,
    preview: parsed.questions.slice(0, 10),
  })
  if (parsed.errors.length) return NextResponse.json({ error: "Fix CSV errors before importing", errors: parsed.errors }, { status: 422 })
  if (!parsed.questions.length) return NextResponse.json({ error: "No valid questions" }, { status: 400 })
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(body.exam_set_id)) {
    return NextResponse.json({ error: "Valid exam_set_id is required" }, { status: 400 })
  }
  const db = createServiceClient()
  const { data: set, error: setError } = await db.from("cbt_exam_sets")
    .select("id,publish_status").eq("id", body.exam_set_id).maybeSingle()
  if (setError) return NextResponse.json({ error: "Unable to load exam set" }, { status: 500 })
  if (!set) return NextResponse.json({ error: "Exam set not found" }, { status: 404 })
  if (set.publish_status !== "draft") return NextResponse.json({ error: "Only draft sets can be imported" }, { status: 409 })

  // A database-side transaction imports the questions and options together.
  // No partial question rows are left behind if a batch fails.
  const { data, error } = await db.rpc("cbt_admin_import_questions", {
    p_exam_set_id: body.exam_set_id,
    p_rows: parsed.questions,
  })
  if (error) {
    console.error("[cbt/admin/import] transaction failed", error)
    return NextResponse.json({ error: "Import failed. No questions were saved." }, { status: 500 })
  }
  return NextResponse.json({ imported: data, status: "draft" }, { status: 201 })
}
