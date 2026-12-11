import { notFound } from "next/navigation"
import { MarketplaceClient } from "@/app/marketplace/marketplace-client"
import { hasTrustedAdminRole } from "@/lib/admin-role"
import { createClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"
export const metadata = { title: "Marketplace moderation", robots: { index: false, follow: false } }

export default async function MarketplaceModerationPage() {
  if (process.env.UNIBIX_MARKETPLACE_ENABLED !== "1") notFound()
  const auth = await createClient()
  const { data: { user }, error } = await auth.auth.getUser()
  if (error || !user || user.is_anonymous || !user.email_confirmed_at || !hasTrustedAdminRole(user)) notFound()

  return <main className="mx-auto max-w-4xl space-y-5 px-4 py-8">
    <a href="/admin/unibix" className="underline">Back to UniBix admin</a>
    <header className="rounded-2xl border bg-card p-5">
      <h1 className="text-2xl font-bold">Marketplace moderation</h1>
      <p className="mt-2 text-muted-foreground">Review pending listings and reports from students.</p>
    </header>
    <MarketplaceClient admin staffOnly/>
  </main>
}
