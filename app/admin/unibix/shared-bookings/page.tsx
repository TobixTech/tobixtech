import { notFound } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { hasTrustedAdminRole } from "@/lib/admin-role"
import SharedBookingQueue from "./queue"

export const dynamic = "force-dynamic"
export const metadata = { title: "Shared room identity review", robots: { index: false, follow: false } }
export default async function SharedBookingAdminPage() {
  const supabase = await createClient()
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error || !user?.email_confirmed_at || user.is_anonymous || !hasTrustedAdminRole(user)) notFound()
  if (process.env.UNIBIX_SHARED_BOOKING_INTAKE_ENABLED !== "1") notFound()
  return <SharedBookingQueue issuanceEnabled={process.env.UNIBIX_SHARED_BOOKING_ISSUANCE_ENABLED === "1"} />
}
