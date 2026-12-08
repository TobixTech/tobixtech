import "server-only"
import { createClient } from "@/lib/supabase/server"

export const BOOKING_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export async function verifiedBookingUser() {
  const auth = await createClient()
  const { data: { user }, error } = await auth.auth.getUser()
  return !error && user?.email_confirmed_at && user.email ? { id: user.id, email: user.email.toLowerCase() } : null
}
