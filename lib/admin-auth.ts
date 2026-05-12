import { createClient } from "@/lib/supabase/server"

/**
 * Verifies admin session by checking Supabase auth.
 * Returns { valid: true, user } if authenticated, { valid: false } otherwise.
 */
export async function verifyAdminSession(): Promise<
  { valid: true; user: { id: string; email?: string } } | { valid: false }
> {
  try {
    const db = await createClient()
    const {
      data: { user },
    } = await db.auth.getUser()

    if (!user) {
      return { valid: false }
    }

    return { valid: true, user: { id: user.id, email: user.email } }
  } catch {
    return { valid: false }
  }
}
