import { notFound } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { hasTrustedAdminRole } from "@/lib/admin-role"
import { WeeklyStandingsAdmin } from "./standings"
import { WeeklyDraftEditor } from "./draft-editor"

export const dynamic = "force-dynamic"
export default async function Page(){
  const auth=await createClient()
  const {data:{user},error}=await auth.auth.getUser()
  if(error||!user||user.is_anonymous||!user.email_confirmed_at||!hasTrustedAdminRole(user))notFound()
  return <main className="mx-auto max-w-3xl space-y-5 px-4 py-8">
    <a href="/admin/unibix" className="underline">Back to UniBix admin</a>
    <WeeklyDraftEditor/>
    {process.env.UNIBIX_WEEKLY_CBT_ENABLED === "1" && <WeeklyStandingsAdmin/>}
  </main>
}
