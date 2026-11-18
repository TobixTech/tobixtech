import type { Metadata } from "next"
import { HeartHandshake, MessageCircleHeart, Sparkles } from "lucide-react"
import { ReviewSupportForm } from "@/components/review-support-form"
import { PublishedReviews } from "@/components/published-reviews"

export const metadata: Metadata = {
  title: "Review & Support | TobixFuoye",
  description: "Rate TobixFuoye, report issues, suggest changes or contribute to the FUOYE student community.",
  alternates: { canonical: "https://tobixfuoye.com.ng/review-support" },
}

export default function ReviewSupportPage() {
  return <main className="min-h-screen bg-[#07121e] px-4 pb-24 pt-28 text-white sm:px-6">
    <div className="mx-auto max-w-4xl">
      <header className="mb-7 overflow-hidden rounded-[1.75rem] border border-cyan-300/15 bg-gradient-to-br from-[#0d3040] via-[#102336] to-[#0c1929] px-6 py-7 sm:px-9">
        <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[.18em] text-cyan-300"><MessageCircleHeart size={17} /> Built with your feedback</span>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">Review & Support</h1>
        <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-300">Help shape TobixFuoye. Whether it's accommodation, exam practice, student tools, or campus updates, your ideas and reports reach our team.</p>
        <div className="mt-5 flex flex-wrap gap-2 text-[11px] font-semibold text-cyan-100"><span className="rounded-full border border-cyan-300/15 bg-cyan-400/10 px-3 py-1.5">Rate your experience</span><span className="rounded-full border border-cyan-300/15 bg-cyan-400/10 px-3 py-1.5">Report a problem</span><span className="rounded-full border border-cyan-300/15 bg-cyan-400/10 px-3 py-1.5">Suggest or contribute</span></div>
      </header>
      <section aria-label="Submit review or request support" className="rounded-[1.75rem] border border-white/10 bg-[#0c1c2b] p-5 shadow-xl shadow-black/10 sm:p-8">
        <ReviewSupportForm />
      </section>
      <section className="mt-10"><div className="flex items-center gap-2"><HeartHandshake size={19} className="text-cyan-300"/><h2 className="text-lg font-bold">Community reviews</h2></div><p className="mt-2 text-sm text-slate-400">Only reviews approved for publication appear here. Reports and private contact details stay confidential.</p><PublishedReviews /></section>
    </div>
  </main>
}
