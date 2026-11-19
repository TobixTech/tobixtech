import type { Metadata } from "next"
import { HeartHandshake, MessageCircleHeart } from "lucide-react"
import { ReviewSupportForm } from "@/components/review-support-form"
import { PublishedReviews } from "@/components/published-reviews"

export const metadata: Metadata = {
  title: "Review & Support | TobixFuoye",
  description: "Rate TobixFuoye, report issues, suggest changes or contribute to the FUOYE student community.",
  alternates: { canonical: "https://tobixfuoye.com.ng/review-support" },
}

export default function ReviewSupportPage() {
  return <main className="min-h-screen bg-[#07121e] px-3 pb-24 pt-24 text-white sm:px-6 sm:pt-28">
    <div className="mx-auto max-w-xl sm:max-w-2xl">
      <header className="mb-4 overflow-hidden rounded-2xl border border-cyan-300/15 bg-gradient-to-br from-[#0d3040] to-[#0c1929] px-4 py-5 sm:mb-6 sm:px-7 sm:py-7">
        <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[.18em] text-cyan-300"><MessageCircleHeart size={17} /> Built with your feedback</span>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">Review & Support</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">Help shape TobixFuoye. Whether it's accommodation, exam practice, student tools, or campus updates, your ideas and reports reach our team.</p>
      </header>
      <section aria-label="Submit review or request support" className="rounded-2xl border border-white/10 bg-[#0c1c2b] p-4 shadow-xl shadow-black/10 sm:p-6">
        <ReviewSupportForm />
      </section>
      <section className="mt-7"><div className="flex items-center gap-2"><HeartHandshake size={19} className="text-cyan-300"/><h2 className="text-lg font-bold">Community reviews</h2></div><p className="mt-2 text-sm text-slate-400">Only approved reviews are shown publicly. Other messages stay private.</p><PublishedReviews /></section>
    </div>
  </main>
}
