import Link from "next/link"
import { Search, Home } from "lucide-react"

export default function BookingNotFound() {
  return (
    <main className="min-h-screen bg-background flex items-center justify-center px-6">
      <div className="max-w-md w-full text-center">
        <div className="mx-auto w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mb-6">
          <Search className="w-7 h-7 text-muted-foreground" />
        </div>
        <h1 className="text-2xl font-bold text-foreground mb-3 text-balance">
          We couldn&apos;t find that booking code
        </h1>
        <p className="text-muted-foreground leading-relaxed mb-8">
          The code you entered doesn&apos;t match any active booking. Double-check
          the code with TobixAI in the chat, or head back home to start a new
          accommodation search.
        </p>
        <div className="flex items-center justify-center gap-3">
          <Link
            href="/accommodation"
            className="inline-flex items-center gap-2 bg-foreground text-background px-5 py-2.5 rounded-xl font-medium hover:opacity-90 transition-opacity"
          >
            <Home className="w-4 h-4" />
            Find accommodation
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-2 bg-muted text-foreground px-5 py-2.5 rounded-xl font-medium hover:bg-muted/70 transition-colors"
          >
            Go home
          </Link>
        </div>
      </div>
    </main>
  )
}
