import "server-only"
import { cache } from "react"
import { redirect } from "next/navigation"
import { hasTrustedAdminRole } from "@/lib/admin-role"
import { createClient } from "@/lib/supabase/server"

export const requireUniBixAdmin = cache(async () => {
  const auth = await createClient()
  const { data: { user }, error } = await auth.auth.getUser()
  if (error || !user || user.is_anonymous || !user.email_confirmed_at || !hasTrustedAdminRole(user)) redirect("/admin")
  return user
})
