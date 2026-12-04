import type { Metadata } from "next"
import { Gift } from "lucide-react"
import { DropsInbox } from "@/components/drop-notification"

export const metadata: Metadata = {
  title: "Drops",
  description: "Your private TobixFuoye Drops inbox.",
  robots: { index: false, follow: false },
}

const awardIdPattern = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i

export default async function DropsPage({ searchParams }: { searchParams: Promise<{ award?: string | string[] }> }) {
  const { award } = await searchParams
  const awardId = typeof award === "string" && awardIdPattern.test(award) ? award.toLowerCase() : null
  return (
    <main className="mx-auto min-h-[60vh] w-full max-w-2xl px-4 pb-24 pt-8 sm:px-6 sm:pb-12">
      <header className="mb-6 flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-cyan-500/25 bg-cyan-400/10 text-cyan-700 dark:text-cyan-300"><Gift aria-hidden="true" className="size-5" /></span>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">My Drops</h1>
          <p className="mt-1 text-sm text-muted-foreground">Your private inbox for TobixFuoye awards.</p>
        </div>
      </header>
      <DropsInbox key={awardId ?? (award === undefined ? "inbox" : "invalid-link")} awardId={awardId} invalidLink={award !== undefined && !awardId} />
    </main>
  )
}
