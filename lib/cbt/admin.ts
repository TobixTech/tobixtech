import "server-only"
import { createClient } from "@/lib/supabase/server"

/**
 * Only immutable server-managed app metadata may grant CBT admin access.
 * Set app_metadata.role = "admin" in a trusted admin operation, never in a browser.
 */
export async function requireCbtAdmin() {
  const db = await createClient()
  const { data: { user }, error } = await db.auth.getUser()
  if (error || !user || user.app_metadata?.role !== "admin") return null
  return { id: user.id, email: user.email }
}
