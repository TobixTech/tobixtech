import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { hasTrustedAdminRole } from "@/lib/admin-role"
import ReleasePanel from "./release-panel"
import { UnibixPushPanel } from "./push-panel"
import { AccommodationBookingsPanel } from "./accommodation-bookings-panel"
import HostelReportsPanel from "./hostel-reports-panel"
import { RoomReviewsModeration } from "./room-reviews-panel"
import { AppSupportPanel } from "./app-support-panel"

export const dynamic="force-dynamic"
export default async function UniBixAdmin(){
 const client=await createClient()
 const {data:{user},error}=await client.auth.getUser()
 if(error||!user||user.is_anonymous||!user.email_confirmed_at||!hasTrustedAdminRole(user))redirect("/admin")
 return <main className="min-h-screen bg-[#080d17] px-5 py-10 text-slate-100">
  <div className="mx-auto max-w-4xl space-y-6">
   <a className="text-sm font-semibold text-cyan-300" href="/admin">← Admin dashboard</a>
   <h1 className="text-3xl font-bold">Manage UniBix</h1>
   <p className="text-slate-300">Publish verified Android builds, manage campus push, and review accommodation requests.</p>
   <ReleasePanel/>
   <UnibixPushPanel/>
   <AccommodationBookingsPanel/>
   <HostelReportsPanel/>
   <RoomReviewsModeration/>
   <AppSupportPanel/>
  </div>
 </main>
}
