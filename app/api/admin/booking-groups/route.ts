import { NextResponse } from "next/server"
import { createClient as createServerSupabase } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"

export const runtime = "nodejs"

export async function GET() {
  const sessionDb = await createServerSupabase()
  const { data: { user } } = await sessionDb.auth.getUser()
  if (!user) return NextResponse.json({ ok: false, error: "forbidden" }, { status: 403 })

  const db = createServiceClient()
  const [{ data: groups, error: groupsError }, { data: slots, error: slotsError }] = await Promise.all([
    db.from("booking_group_summary").select("*").order("created_at", { ascending: false }),
    db.from("agreement_codes").select("id, code, group_id, slot_number, share_amount, payment_status, occupant_name, occupant_whatsapp, verified_by_name, paid_at, created_at").not("group_id", "is", null).order("slot_number", { ascending: true }),
  ])
  if (groupsError || slotsError) {
    console.error("[v0] Admin booking groups load failed", groupsError ?? slotsError)
    return NextResponse.json({ ok: false, error: "booking_groups_unavailable" }, { status: 500 })
  }
  return NextResponse.json({ ok: true, groups: groups ?? [], slots: slots ?? [] })
}
