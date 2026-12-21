import Revenue from "../revenue"
import CampusRequests from "../campus-requests"
import { DailyWordEditor } from "../daily-word-editor"
import { FeatureControls } from "../feature-controls"
import Link from "next/link"
import { notFound } from "next/navigation"
import { requireUniBixAdmin } from "../admin-access"
import { adminSections } from "../sections"
import AnalyticsPanel from "../analytics-panel"
import ReleasePanel from "../release-panel"
import { UnibixPushPanel } from "../push-panel"
import { UrgentCampusNoticePanel } from "../urgent-campus-notice-panel"
import { AppSupportPanel } from "../app-support-panel"
import { AccommodationBookingsPanel } from "../accommodation-bookings-panel"
import HostelReportsPanel from "../hostel-reports-panel"
import { RoomReviewsModeration } from "../room-reviews-panel"
import { OfflinePracticePanel } from "../offline-practice-panel"

export default async function UniBixSection({ params,searchParams }: { searchParams:Promise<Record<string,string|string[]|undefined>>; params: Promise<{ section: string }> }) {
  await requireUniBixAdmin()
  const { section } = await params
  const item = adminSections.find(entry => entry.id === section)
  if (!item) notFound()
  let panel: React.ReactNode
  switch (section) {
    case "features": panel = <FeatureControls/>; break
    case "analytics": panel = <AnalyticsPanel/>; break
    case "activation": case "pricing": case "student-access":
      panel=<Revenue query={Promise.resolve({...await searchParams,tab:section==="activation"?"Activation":section==="pricing"?"Access":"Students"})}/>; break
    case "revenue": panel = <Revenue query={searchParams}/>; break
    case "android-releases": panel = <ReleasePanel/>; break
    case "notifications": panel = <><UnibixPushPanel/><UrgentCampusNoticePanel/></>; break
    case "student-support": panel = <AppSupportPanel/>; break
    case "campus-requests": panel = <CampusRequests query={searchParams}/>; break
    case "word-of-the-day": panel = <DailyWordEditor/>; break
    case "offline-practice": panel = <OfflinePracticePanel/>; break
    case "housing": panel = <>
      {process.env.UNIBIX_SHARED_BOOKING_INTAKE_ENABLED === "1" && <Link
        className="inline-flex min-h-11 items-center rounded-xl border border-cyan-500/40 bg-cyan-200/10 px-4 text-sm font-semibold text-cyan-100 hover:bg-cyan-200/20"
        href="/admin/unibix/shared-bookings">Review shared room bookings</Link>}
      <AccommodationBookingsPanel/>
      <div className="grid min-w-0 items-start gap-4 xl:grid-cols-2">
        <div className="min-w-0"><HostelReportsPanel/></div>
        <div className="min-w-0"><RoomReviewsModeration/></div>
      </div>
    </>; break
    default: notFound()
  }
  return <main className="space-y-4">
    <header className="rounded-2xl border border-slate-700/75 bg-slate-900 p-5 sm:p-6">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{item.title}</h1>
      <p className="mt-1.5 text-sm text-slate-300">{item.description}</p>
    </header>
    {panel}
  </main>
}
