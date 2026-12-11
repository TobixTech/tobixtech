import { notFound } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { hasTrustedAdminRole } from "@/lib/admin-role"
import { WeeklyStandingsAdmin } from "./standings"

export const dynamic = "force-dynamic"
export default async function Page(){
  if(process.env.UNIBIX_WEEKLY_CBT_ENABLED!=="1")notFound()
  const auth=await createClient()
  const {data:{user},error}=await auth.auth.getUser()
  if(error||!user||user.is_anonymous||!user.email_confirmed_at||!hasTrustedAdminRole(user))notFound()
  return <main className="space-y-5">
    <WeeklyStandingsAdmin/>
  </main>
}
