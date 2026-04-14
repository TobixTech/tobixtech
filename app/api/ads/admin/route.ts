import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"
import { cookies } from "next/headers"

function getServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  )
}

async function isAdmin(): Promise<boolean> {
  const cookieStore = await cookies()
  return cookieStore.get("admin-access")?.value === "granted"
}

// GET /api/ads/admin — returns ALL ads (active + paused) for the admin dashboard
export async function GET(_req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const supabase = getServiceClient()
  const { data, error } = await supabase
    .from("ads")
    .select("*")
    .order("priority", { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ads: data })
}
