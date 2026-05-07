import { NextResponse } from "next/server"
import { createServiceClient } from "@/lib/supabase/service"

/**
 * GET /api/screening/departments
 * ───────────────────────────────
 * Returns the live FUOYE department list joined with their parent
 * faculty so the screening calculator can:
 *   1. Show a searchable dept picker
 *   2. Use each dept's `post_utme` (FUOYE's screening point) to
 *      compute a real, dept-specific verdict
 *   3. Suggest cheaper alternative depts in the same faculty
 *      when a candidate falls short of their target
 *
 * The legacy column is named `post_utme` for historical reasons —
 * we surface it as `screening_point` in the API response so the
 * client never has to think about FUOYE's old terminology.
 *
 * Cached at the edge for 10 minutes (the dept table changes rarely,
 * a 10-minute window is well within how fresh the data needs to be
 * for an aspirant deciding their course).
 */
export const revalidate = 600

type Row = {
  id: string
  name: string
  jamb_cutoff: number
  post_utme: number
  duration: string | null
  careers: string | null
  faculty: { id: string; name: string } | null
}

export async function GET() {
  try {
    const supabase = createServiceClient()

    const { data, error } = await supabase
      .from("departments")
      .select(
        // Pull the dept fields plus the parent faculty inline so we
        // don't need a second round trip.
        "id, name, jamb_cutoff, post_utme, duration, careers, faculty:faculties(id, name)",
      )
      .order("name", { ascending: true })

    if (error) {
      console.error("[v0] /api/screening/departments — supabase error:", error)
      return NextResponse.json({ error: "Failed to load departments" }, { status: 500 })
    }

    const rows = (data ?? []) as unknown as Row[]
    const departments = rows.map((d) => ({
      id: d.id,
      name: d.name,
      jamb_cutoff: d.jamb_cutoff,
      // Surface the legacy `post_utme` column under its accurate
      // FUOYE-correct name. FUOYE doesn't run a Post-UTME exam —
      // this number is the dept's screening point (out of 100).
      screening_point: d.post_utme,
      duration: d.duration,
      careers: d.careers,
      faculty_id: d.faculty?.id ?? null,
      faculty_name: d.faculty?.name ?? null,
    }))

    return NextResponse.json(
      { departments },
      {
        headers: {
          // Browser cache 1 minute, CDN 10 minutes, allow stale serving
          // while we refetch in the background.
          "Cache-Control":
            "public, max-age=60, s-maxage=600, stale-while-revalidate=3600",
        },
      },
    )
  } catch (err) {
    console.error("[v0] /api/screening/departments — unexpected error:", err)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
