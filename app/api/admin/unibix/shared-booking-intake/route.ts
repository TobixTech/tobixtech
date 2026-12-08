import { createClient } from "@/lib/supabase/server"
import { createServiceClient } from "@/lib/supabase/service"
import { hasTrustedAdminRole } from "@/lib/admin-role"

const reply = (body: object, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } })

export async function GET() {
  const auth = await createClient()
  const { data: { user }, error: authError } = await auth.auth.getUser()
  if (authError || !user?.email_confirmed_at || user.is_anonymous || !hasTrustedAdminRole(user)) {
    return reply({ error: "Forbidden." }, 403)
  }
  if (process.env.UNIBIX_SHARED_BOOKING_INTAKE_ENABLED !== "1") return reply({ items: [], intakeEnabled: false, issuanceEnabled: false })
  const { data, error } = await createServiceClient().rpc("list_verified_shared_booking_intake")
  return error ? reply({ error: "Could not load shared booking intake." }, 503) :
    reply({ items: Array.isArray(data) ? data : [], intakeEnabled: true, issuanceEnabled: false })
}
