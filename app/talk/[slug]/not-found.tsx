import Link from "next/link"
import type { Metadata } from "next"
import { ArrowLeft, MessageCircle, Search } from "lucide-react"

// Branded 404 specifically for /talk/[slug] threads that don't exist.
// Surfaces a soft landing instead of the default Vercel 404 — this is
// what users see when they hit an old / mistyped / unpublished slug
// (e.g. the `cheapest-accommodation-near-fuoye-2026` URL that
// triggered the 500 incident before we hardened the slug page).
//
// SEO note: noindex + follow so Google drops the bad URL from its
// index but still crawls onward links to discover real threads.
export const metadata: Metadata = {
  title: "Thread not found | Talk to Tobix",
  description:
    "This Talk to Tobix thread doesn't exist or has been unpublished. Browse all FUOYE student questions and answers on the Talk to Tobix community board.",
  robots: { index: false, follow: true },
}

export default function TalkSlugNotFound() {
  return (
    <main className="min-h-screen bg-[#080d17] text-white pt-20">
      <div className="max-w-2xl mx-auto px-4 md:px-6 py-16 md:py-24 text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-cyan-400/10 border border-cyan-400/20 mb-6">
          <MessageCircle className="h-7 w-7 text-cyan-400" />
        </div>

        <p className="text-cyan-400 text-xs font-bold uppercase tracking-[0.2em] mb-3">
          404 — Thread not found
        </p>

        <h1 className="text-3xl md:text-4xl font-bold leading-tight text-balance mb-4">
          {"This thread isn't here anymore."}
        </h1>

        <p className="text-gray-400 text-base leading-relaxed mb-8 text-pretty">
          {
            "The thread you're looking for may have been unpublished, renamed, or the link is mistyped. Either way — every other Talk to Tobix question is one click away."
          }
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/talk"
            className="inline-flex items-center justify-center gap-1.5 bg-cyan-400 hover:bg-cyan-300 text-[#080d17] text-sm font-bold px-5 py-2.5 rounded-lg transition-colors"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Talk to Tobix
          </Link>
          <Link
            href="/faq"
            className="inline-flex items-center justify-center gap-1.5 bg-white/5 hover:bg-white/10 border border-white/10 text-white text-sm font-medium px-5 py-2.5 rounded-lg transition-colors"
          >
            <Search className="h-4 w-4" /> Browse FAQ instead
          </Link>
        </div>

        <div className="mt-12 pt-8 border-t border-white/5">
          <p className="text-gray-500 text-xs uppercase tracking-wider font-semibold mb-4">
            Popular Talk-to-Tobix categories
          </p>
          <div className="flex flex-wrap gap-2 justify-center">
            <Link
              href="/talk/category/admission"
              className="text-xs font-medium px-3 py-1.5 rounded-full bg-sky-400/10 border border-sky-400/20 text-sky-400 hover:brightness-125 transition-all"
            >
              Admission
            </Link>
            <Link
              href="/talk/category/accommodation"
              className="text-xs font-medium px-3 py-1.5 rounded-full bg-cyan-400/10 border border-cyan-400/20 text-cyan-400 hover:brightness-125 transition-all"
            >
              Accommodation
            </Link>
            <Link
              href="/talk/category/jamb"
              className="text-xs font-medium px-3 py-1.5 rounded-full bg-teal-400/10 border border-teal-400/20 text-teal-400 hover:brightness-125 transition-all"
            >
              JAMB
            </Link>
            <Link
              href="/talk/category/courses"
              className="text-xs font-medium px-3 py-1.5 rounded-full bg-amber-400/10 border border-amber-400/20 text-amber-400 hover:brightness-125 transition-all"
            >
              Courses
            </Link>
            <Link
              href="/talk/category/student-life"
              className="text-xs font-medium px-3 py-1.5 rounded-full bg-green-400/10 border border-green-400/20 text-green-400 hover:brightness-125 transition-all"
            >
              Student Life
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}
