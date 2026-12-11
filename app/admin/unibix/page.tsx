import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { hasTrustedAdminRole } from "@/lib/admin-role"
import AnalyticsPanel from "./analytics-panel"
import ReleasePanel from "./release-panel"
import { UnibixPushPanel } from "./push-panel"
import { UrgentCampusNoticePanel } from "./urgent-campus-notice-panel"
import { AccommodationBookingsPanel } from "./accommodation-bookings-panel"
import HostelReportsPanel from "./hostel-reports-panel"
import { RoomReviewsModeration } from "./room-reviews-panel"
import { AppSupportPanel } from "./app-support-panel"

export const dynamic="force-dynamic"
export default async function UniBixAdmin(){
 const client=await createClient()
 const {data:{user},error}=await client.auth.getUser()
 if(error||!user||user.is_anonymous||!user.email_confirmed_at||!hasTrustedAdminRole(user))redirect("/admin")
 return (
  <main className="min-h-screen bg-[#080f18] px-4 py-6 text-slate-100 sm:px-7 sm:py-10">
   <div className="mx-auto max-w-[76rem] space-y-7">
    <nav aria-label="Admin breadcrumb" className="flex flex-wrap items-center gap-2 text-sm">
     <a className="rounded px-1 py-2 font-semibold text-cyan-200 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-cyan-300" href="/admin">TobixFuoye Admin</a>
     <span aria-hidden="true" className="text-slate-400">›</span><span aria-current="page" className="text-slate-300">UniBix</span>
    </nav>
    <header className="rounded-[1.75rem] border border-cyan-800/60 bg-[#0c202b] p-5 sm:p-8">
     <div className="flex flex-wrap items-end justify-between gap-5">
      <div>
       <p className="font-mono text-[11px] font-semibold uppercase tracking-[.19em] text-cyan-200">App management · FUOYE</p>
       <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">UniBix Admin</h1>
       <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">Send campus announcements, publish signed Android updates, and manage student support from one place.</p>
      </div>
      <a href="/unibix" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-cyan-700 bg-[#0a1721] px-4 text-sm font-semibold text-cyan-100 transition hover:bg-[#14303d] focus-visible:outline-2 focus-visible:outline-cyan-300">View public app page <span aria-hidden="true">↗</span></a>
     </div>
    </header>

    <nav aria-label="UniBix admin sections" className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
     {[
      ...(process.env.UNIBIX_WEEKLY_CBT_ENABLED === "1" ? [{ href:"/admin/unibix/weekly-cbt", title:"Weekly CBT", detail:"Review and release standings" }] : []),
      ...(process.env.UNIBIX_ANONYMOUS_TALK_ENABLED === "1" ? [{ href:"/admin/unibix/anonymous-talk", title:"Anonymous Talk", detail:"Review submissions and reports" }] : []),
      ...(process.env.UNIBIX_MARKETPLACE_ENABLED === "1" ? [{ href:"/admin/unibix/marketplace", title:"Marketplace", detail:"Review listings and reports" }] : []),
      { href:"#analytics", title:"Analytics", detail:"Downloads & usage" },
      { href:"#notifications", title:"Notifications", detail:"Compose and track" },
      { href:"#android-releases", title:"Android releases", detail:"Upload and publish" },
      { href:"#student-support", title:"Reviews & support", detail:"Open private inbox" },
      { href:"#housing", title:"Housing", detail:"Requests and reports" },
     ].map((item)=><a key={item.href} href={item.href} className="min-h-16 rounded-2xl border border-slate-700 bg-[#111c29] px-3.5 py-3 transition hover:border-cyan-500/70 hover:bg-[#102532] focus-visible:outline-2 focus-visible:outline-cyan-300">
      <span className="block text-sm font-semibold text-slate-50">{item.title}</span><span className="mt-0.5 block text-xs text-slate-300">{item.detail}</span>
     </a>)}
    </nav>

    <AnalyticsPanel/>

    <section id="notifications" aria-labelledby="uni-admin-announcements" className="scroll-mt-5 space-y-3">
     <div className="flex flex-wrap items-end justify-between gap-2">
      <div><p className="font-mono text-[11px] uppercase tracking-wider text-cyan-200">01 · Communications</p><h2 id="uni-admin-announcements" className="mt-1 text-xl font-bold tracking-tight">Campus announcements</h2></div>
      <p className="text-sm text-slate-300">Manual sends go only to eligible devices.</p>
     </div>
     <UnibixPushPanel />
     <UrgentCampusNoticePanel />
    </section>

    <section id="android-releases" aria-labelledby="uni-admin-android" className="scroll-mt-5 space-y-3">
     <div><p className="font-mono text-[11px] uppercase tracking-wider text-cyan-200">02 · Distribution</p><h2 id="uni-admin-android" className="mt-1 text-xl font-bold tracking-tight">Android app releases</h2></div>
     <ReleasePanel/>
    </section>

    <section id="student-support" aria-labelledby="uni-admin-support" className="scroll-mt-5 space-y-3">
     <div><p className="font-mono text-[11px] uppercase tracking-wider text-cyan-200">03 · Student care</p><h2 id="uni-admin-support" className="mt-1 text-xl font-bold tracking-tight">Reviews and support</h2></div>
     <AppSupportPanel/>
    </section>

    <section id="housing" aria-labelledby="uni-admin-housing" className="scroll-mt-5 space-y-3">
     <div><p className="font-mono text-[11px] uppercase tracking-wider text-cyan-200">04 · Housing operations</p><h2 id="uni-admin-housing" className="mt-1 text-xl font-bold tracking-tight">Bookings, safety and reviews</h2></div>
     {process.env.UNIBIX_SHARED_BOOKING_INTAKE_ENABLED === "1" && (
      <a className="inline-flex min-h-11 items-center rounded-xl border border-cyan-700 px-4 font-semibold text-cyan-100" href="/admin/unibix/shared-bookings">Review shared room bookings</a>
     )}
     <AccommodationBookingsPanel/>
     <div className="grid min-w-0 items-start gap-4 lg:grid-cols-2">
      <div className="min-w-0"><HostelReportsPanel/></div>
      <div className="min-w-0"><RoomReviewsModeration/></div>
     </div>
    </section>
   </div>
  </main>
 )
}
