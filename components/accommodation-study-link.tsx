import Link from "next/link"
import { ArrowRight, BookOpenCheck } from "lucide-react"

export function AccommodationStudyLink({ secured = false }: { secured?: boolean }) {
  return (
    <Link href="/exam-practice#cbt-pathways" className="my-5 flex items-center gap-3 rounded-2xl border border-cyan-500/30 bg-cyan-500/10 p-4 text-left hover:border-cyan-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-500">
      <BookOpenCheck aria-hidden="true" className="h-5 w-5 shrink-0 text-cyan-500" />
      <span className="flex-1 text-sm font-semibold">
        {secured ? "Secured your room? Start preparing with free FUOYE 100L CBT practice." : "Get ready for your exams with free FUOYE 100L CBT practice."}
      </span>
      <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0 text-cyan-500" />
    </Link>
  )
}
