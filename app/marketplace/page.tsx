import { launchEnabled } from "@/lib/unibix/launch-controls"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { hasTrustedAdminRole } from "@/lib/admin-role"
import { createClient } from "@/lib/supabase/server"
import { MarketplaceClient } from "./marketplace-client"

export const dynamic="force-dynamic"
export const metadata:Metadata={
  title:"FUOYE Used-item Marketplace | Tobix Fuoye",
  robots:{index:false,follow:false},
}

export default async function MarketplacePage(){
  if(process.env.UNIBIX_MARKETPLACE_ENABLED!=="1")notFound()
  if (!await launchEnabled("marketplace").catch(() => false)) notFound()
  const auth=await createClient()
  const {data:{user},error}=await auth.auth.getUser()
  const signedIn=!error&&!!user&&!user.is_anonymous&&!!user.email_confirmed_at
  return <main className="mx-auto max-w-4xl px-4 pb-20 pt-8">
    <h1 className="text-3xl font-bold">FUOYE Used-item Marketplace</h1>
    <p className="my-4 text-muted-foreground">Find used textbooks, room essentials and electronics on your campus. Arrange pickup in a public place. Tobix Fuoye does not take payments for these listings.</p>
    {signedIn?<MarketplaceClient admin={hasTrustedAdminRole(user)}/>:<p className="rounded-lg border p-4">Sign in with your Tobix Fuoye student account, then come back here to browse or sell.</p>}
  </main>
}
