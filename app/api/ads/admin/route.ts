import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

// GET /api/ads/admin — returns ALL ads (active + paused) for the admin dashboard
// Requires a valid Supabase Auth session
export async function GET() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { data, error } = await supabase
    .from("ads")
    .select("*")
    .order("priority", { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ads: data ?? [] })
}
