import { type NextRequest, NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"

/**
 * GET /api/admin/cutoff-marks
 * Get all cutoff marks
 *
 * POST /api/admin/cutoff-marks
 * Create or update cutoff marks
 * 
 * Body:
 * - departmentId: string (UUID)
 * - departmentName: string
 * - jambCutoff: number
 * - postUtme?: number
 * - academicYear?: string (default: 2026/2027)
 * - notes?: string
 * - updatedBy?: string (email/name)
 */

export async function GET(req: NextRequest) {
  const db = createServiceClient()
  const academicYear = req.nextUrl.searchParams.get("academicYear") || "2026/2027"

  const { data: marks } = await db
    .from("cutoff_marks")
    .select("*")
    .eq("academic_year", academicYear)
    .order("department_name")

  return NextResponse.json({ ok: true, marks, academicYear })
}

export async function POST(req: NextRequest) {
  // Admin auth via header
  const adminPassword = req.headers.get("x-admin-password")
  const expectedPassword = process.env.ADMIN_PASSWORD || "tobix2026"
  if (adminPassword !== expectedPassword) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const body = await req.json().catch(() => ({}))
  const { departmentId, departmentName, jambCutoff, postUtme, academicYear, notes, updatedBy } = body as {
    departmentId: string
    departmentName: string
    jambCutoff: number
    postUtme?: number
    academicYear?: string
    notes?: string
    updatedBy?: string
  }

  if (!departmentId || !departmentName || jambCutoff === undefined) {
    return NextResponse.json(
      { error: "departmentId, departmentName, and jambCutoff required" },
      { status: 400 }
    )
  }

  const db = createServiceClient()
  const year = academicYear || "2026/2027"

  // Check if exists for this academic year
  const { data: existing } = await db
    .from("cutoff_marks")
    .select("id")
    .eq("department_id", departmentId)
    .eq("academic_year", year)
    .maybeSingle()

  if (existing) {
    // Update
    const { data, error } = await db
      .from("cutoff_marks")
      .update({
        jamb_cutoff: jambCutoff,
        post_utme: postUtme ?? null,
        notes,
        updated_by: updatedBy,
        updated_at: new Date().toISOString(),
      })
      .eq("id", existing.id)
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    return NextResponse.json({ ok: true, action: "updated", mark: data })
  } else {
    // Create
    const { data, error } = await db
      .from("cutoff_marks")
      .insert({
        department_id: departmentId,
        department_name: departmentName,
        jamb_cutoff: jambCutoff,
        post_utme: postUtme ?? null,
        academic_year: year,
        notes,
        updated_by: updatedBy,
      })
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    return NextResponse.json({ ok: true, action: "created", mark: data }, { status: 201 })
  }
}

/**
 * DELETE /api/admin/cutoff-marks?departmentId=xxx&academicYear=2026/2027
 */
export async function DELETE(req: NextRequest) {
  // Admin auth
  const adminPassword = req.headers.get("x-admin-password")
  const expectedPassword = process.env.ADMIN_PASSWORD || "tobix2026"
  if (adminPassword !== expectedPassword) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const departmentId = req.nextUrl.searchParams.get("departmentId")
  const academicYear = req.nextUrl.searchParams.get("academicYear") || "2026/2027"

  if (!departmentId) {
    return NextResponse.json({ error: "departmentId required" }, { status: 400 })
  }

  const db = createServiceClient()
  const { error } = await db
    .from("cutoff_marks")
    .delete()
    .eq("department_id", departmentId)
    .eq("academic_year", academicYear)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 })
  }

  return NextResponse.json({ ok: true, action: "deleted" })
}
