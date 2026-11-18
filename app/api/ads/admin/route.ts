import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { hasTrustedAdminRole } from "@/lib/admin-role"

export const dynamic = "force-dynamic"

/** Full ad inventory is accessible only to a verified site administrator. */
export async function GET() {
  const auth = await createClient()
  const { data: { user }, error } = await auth.auth.getUser()
  if (error || !hasTrustedAdminRole(user)) return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  const db = createServiceClient()
  const { data, error: dbError } = await db.from("ads").select("*").order("priority", { ascending: false })
  if (dbError) {
    console.error("[ads/admin] inventory failed", dbError.code)
    return NextResponse.json({ error: "Unable to load ads" }, { status: 500 })
  }
  return NextResponse.json({ ads: data ?? [] }, { headers: { "Cache-Control": "no-store" } })
}
