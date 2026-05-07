/**
 * GET /api/screening/departments
 *
 * Public, read-only endpoint that returns every FUOYE department
 * paired with its screening points and JAMB cut-off. The Screening
 * Calculator (client component) consumes this so it can let aspirants
 * pick a *target* department and see whether their aggregate clears
 * that specific bar — not just the generic 50/60/70 verdict bands.
 *
 * Why this exists as its own route:
 *   • The departments table is RLS-public read, but pulling it from
 *     the client would require a Supabase JS client + anon-key wiring
 *     in every page that uses the calculator. A single API endpoint
 *     keeps that detail in one place.
 *   • Edge-cached for 10 minutes (s-maxage=600) with a long
 *     stale-while-revalidate window — admissions data changes maybe
 *     once a session, so caching aggressively is fine.
 *
 * The DB column is historically named `post_utme` (FUOYE used to call
 * the score that until they switched to the formal screening formula).
 * We expose it as `screening_points` in the response payload so the
 * client never has to reason about the legacy name.
 */

import { createClient } from "@/lib/supabase/server"

// Cookies-based Supabase client → forces dynamic. That's fine; the
// HTTP cache header below makes the CDN do the heavy lifting.
export const dynamic = "force-dynamic"

type FacultyRel = { id: string; name: string } | { id: string; name: string }[] | null

export async function GET() {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from("departments")
    .select(
      `
        id,
        name,
        jamb_cutoff,
        post_utme,
        faculty:faculties (
          id,
          name
        )
      `,
    )
    .order("post_utme", { ascending: false, nullsFirst: false })

  if (error) {
    console.log("[v0] /api/screening/departments error:", error.message)
    return Response.json({ error: error.message, departments: [] }, { status: 500 })
  }

  // Normalise the payload: PostgREST sometimes returns the joined
  // relation as an array (especially in newer client versions), so
  // we flatten it down to a single faculty name for the UI.
  const departments = (data ?? [])
    .map((row) => {
      const fac = row.faculty as FacultyRel
      const facultyName = Array.isArray(fac) ? fac[0]?.name ?? null : fac?.name ?? null
      return {
        id: row.id as string,
        name: row.name as string,
        faculty: facultyName,
        jamb_cutoff: (row.jamb_cutoff ?? null) as number | null,
        screening_points: (row.post_utme ?? null) as number | null,
      }
    })
    // Drop departments with no screening point set — they'd be
    // useless as a calculator target.
    .filter((d) => d.screening_points != null)

  return Response.json(
    { departments },
    {
      headers: {
        "Cache-Control": "public, s-maxage=600, stale-while-revalidate=86400",
      },
    },
  )
}
