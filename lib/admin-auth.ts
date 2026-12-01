import { hasTrustedAdminRole } from "@/lib/admin-role"
import { createClient } from "@/lib/supabase/server"

/**
 * Verifies a Supabase session and checks server-managed administrator metadata.
 * Returns { valid: true, user } if authenticated, { valid: false } otherwise.
 */
export async function verifyAdminSession(): Promise<
  { valid: true; user: { id: string; email?: string } } | { valid: false }
> {
  try {
    const db = await createClient()
    const {
      data: { user },
      error,
    } = await db.auth.getUser()

    if (error || !user || !hasTrustedAdminRole(user)) {
      return { valid: false }
    }

    return { valid: true, user: { id: user.id, email: user.email } }
  } catch {
    return { valid: false }
  }
}
