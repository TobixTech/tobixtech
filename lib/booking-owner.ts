import "server-only"
import { createClient } from "@/lib/supabase/server"
import type { createServiceClient } from "@/lib/supabase/service"

export const BOOKING_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export async function verifiedBookingUser() {
  const auth = await createClient()
  const { data: { user }, error } = await auth.auth.getUser()
  return !error && user?.email_confirmed_at && user.email ? { id: user.id, email: user.email.toLowerCase() } : null
}

export async function ownsPaidBookingSlot(db: ReturnType<typeof createServiceClient>, userId: string, groupId: string) {
  const { data, error } = await db.from("agreement_codes").select("id")
    .eq("auth_user_id", userId).eq("group_id", groupId).eq("payment_status", "paid")
    .limit(1).maybeSingle()
  if (error) throw error
  return data !== null
}
