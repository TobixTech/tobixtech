import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeft, MessageCircle, Sparkles, ShieldCheck } from "lucide-react"
import RequestForm from "./request-form"

export const metadata: Metadata = {
  title: "Request a Room | Tobix Tech",
  description:
    "Can't find what you need on Tobix? Tell us your budget, preferred area, and roommate preferences. We'll match you with the right hostel near FUOYE.",
}

export default function AccommodationRequestPage() {
  return (
    <main className="min-h-screen bg-background">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {/* Top bar */}
        <Link
          href="/accommodation"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to listings
        </Link>

        {/* Hero */}
        <header className="mb-8 sm:mb-10">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/5 px-3 py-1 mb-4">
            <Sparkles className="w-3 h-3 text-primary" />
            <span className="text-[11px] font-medium text-primary uppercase tracking-wide">
              Tell us what you need
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-foreground text-balance leading-tight mb-3">
            Didn&apos;t find your perfect room?
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed text-pretty max-w-2xl">
            Drop your budget, area, and roommate preferences below. As soon as a hostel that
            matches comes through Tobix, you&apos;ll be the first to know on WhatsApp.
          </p>
        </header>

        {/* Trust strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-8">
          <div className="flex items-start gap-2 rounded-xl border border-border bg-card p-3">
            <ShieldCheck className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-xs font-semibold text-foreground">Private</p>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Your number stays with Tobix.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2 rounded-xl border border-border bg-card p-3">
            <MessageCircle className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-xs font-semibold text-foreground">Direct</p>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                We reach out only when there&apos;s a real match.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2 rounded-xl border border-border bg-card p-3">
            <Sparkles className="w-4 h-4 text-primary mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-xs font-semibold text-foreground">Smart</p>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Tobix uses your preferences to negotiate for you.
              </p>
            </div>
          </div>
        </div>

        <RequestForm />
      </div>
    </main>
  )
}
