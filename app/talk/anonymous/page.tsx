import { launchEnabled } from "@/lib/unibix/launch-controls"
import { notFound } from "next/navigation"
import { AnonymousTalkWeb } from "@/lib/unibix/anonymous-talk-web"

export const dynamic = "force-dynamic"
export const metadata = { title: "Anonymous Tobix Talk", robots: { index: false, follow: false } }

export default async function Page() {
  if (process.env.UNIBIX_ANONYMOUS_TALK_ENABLED !== "1") notFound()
  if (!await launchEnabled("anonymousTalk").catch(() => false)) notFound()
  return <main className="mx-auto max-w-3xl space-y-6 px-4 py-10">
    <header className="space-y-2">
      <p className="font-medium text-muted-foreground">FUOYE Campus · Tobix Talk</p>
      <h1 className="text-3xl font-bold">Anonymous Tobix Talk</h1>
      <p>Ask a campus question or talk things through without putting your name on the discussion.</p>
    </header>
    <AnonymousTalkWeb/>
  </main>
}
