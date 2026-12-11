import { notFound } from "next/navigation"
import { hasTrustedAdminRole } from "@/lib/admin-role"
import { createClient } from "@/lib/supabase/server"
import { AnonymousTalkModeration } from "@/lib/unibix/anonymous-talk-web"

export const dynamic = "force-dynamic"
export const metadata = { title: "Anonymous Talk Moderation", robots: { index: false, follow: false } }

export default async function Page() {
  if (process.env.UNIBIX_ANONYMOUS_TALK_ENABLED !== "1") notFound()
  const auth = await createClient()
  const { data: { user }, error } = await auth.auth.getUser()
  if (error || !user || user.is_anonymous || !user.email_confirmed_at || !hasTrustedAdminRole(user)) notFound()
  return <main className="space-y-5">
    <header className="space-y-2 rounded-2xl border border-slate-700/75 bg-slate-900 p-5 sm:p-6">
      <h1 className="text-3xl font-bold">Anonymous Talk moderation</h1>
      <p>Review submissions before they appear and handle reports on approved posts.</p>
    </header>
    <AnonymousTalkModeration/>
  </main>
}
