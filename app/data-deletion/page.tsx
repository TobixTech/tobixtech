import type { Metadata } from "next"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Trash2, Mail, MessageCircle, ShieldCheck } from "lucide-react"

const PAGE_URL = "https://tobixfuoye.com.ng/data-deletion"

export const metadata: Metadata = {
  title: "Data Deletion Instructions — Tobix Technology",
  description:
    "How to request deletion of your personal data from Tobix Technology — website account, WhatsApp bot conversations, accommodation bookings, and course progress. NDPR- and GDPR-compliant process.",
  alternates: { canonical: PAGE_URL },
  openGraph: {
    type: "website",
    url: PAGE_URL,
    title: "Data Deletion Instructions — Tobix Technology",
    description: "Request deletion of your data from Tobix Technology services.",
    siteName: "Tobix Technology",
  },
  robots: { index: true, follow: true },
}

export default function DataDeletionPage() {
  return (
    <main className="min-h-screen bg-[#060b14]">
      {/* Hero */}
      <div className="border-b border-white/8 bg-gradient-to-b from-cyan-500/5 to-transparent">
        <div className="max-w-4xl mx-auto px-4 md:px-8 py-16 md:py-20">
          <div className="flex items-center gap-2 text-xs text-cyan-400 font-medium uppercase tracking-widest mb-4">
            <Trash2 className="h-3.5 w-3.5" />
            Your Rights
          </div>
          <h1 className="text-3xl md:text-5xl font-bold text-white tracking-tight text-balance">
            Data Deletion Instructions
          </h1>
          <p className="mt-4 text-gray-400 text-base md:text-lg leading-relaxed max-w-2xl text-pretty">
            You have the right to request that Tobix Technology delete any personal data we hold about you.
            Here&apos;s exactly how to do it — usually processed within 14 days.
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 md:px-8 py-12 md:py-16 space-y-10">
        {/* What gets deleted */}
        <Card className="bg-white/[0.02] border-white/8">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-cyan-400/10 border border-cyan-400/20">
                <ShieldCheck className="h-5 w-5 text-cyan-400" />
              </div>
              <CardTitle className="text-white text-lg">What gets deleted</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="text-sm text-gray-400 leading-relaxed space-y-2">
            <p>When you submit a deletion request, we permanently remove:</p>
            <ul className="list-disc pl-5 space-y-1 text-gray-500">
              <li>Your account, email, phone number, and password hash</li>
              <li>Accommodation preferences and roommate-matching data</li>
              <li>WhatsApp bot conversation history tied to your phone number</li>
              <li>Course progress, quiz answers, and certificates (certificates can be re-issued on request before deletion)</li>
              <li>Any uploaded files (hostel photos, ID documents, etc.)</li>
            </ul>
            <p className="mt-3 text-xs text-gray-600">
              Note: completed financial transactions are kept for 7 years to comply with Nigerian tax law
              (section 28 of the Federal Inland Revenue Service Establishment Act). We anonymise your identity
              in those records so only the transaction details remain.
            </p>
          </CardContent>
        </Card>

        {/* Method 1 — Email */}
        <div>
          <div className="flex items-center gap-3 mb-5">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-cyan-400/10 border border-cyan-400/20">
              <Mail className="h-5 w-5 text-cyan-400" />
            </div>
            <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">
              Method 1 — Email (recommended)
            </h2>
          </div>
          <div className="pl-1 text-sm md:text-[15px] text-gray-400 leading-relaxed space-y-3">
            <p>Send an email to our data protection contact:</p>
            <div className="bg-white/[0.02] border border-white/8 rounded-xl p-4 font-mono text-sm text-cyan-400">
              support@tobixfuoye.com.ng
            </div>
            <p>Include in the email:</p>
            <ol className="list-decimal pl-5 space-y-1.5">
              <li>Subject line: <span className="font-mono text-gray-300">Data Deletion Request</span></li>
              <li>The email address you used to register with Tobix</li>
              <li>The WhatsApp phone number you used (if you chatted with our bot)</li>
              <li>A short confirmation like: &ldquo;I confirm I want my Tobix data permanently deleted.&rdquo;</li>
            </ol>
            <p className="pt-2">
              We&apos;ll reply within 48 hours to confirm receipt, verify your identity, and process the
              deletion. Full removal completes within 14 days.
            </p>
            <Button asChild className="mt-3 bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-semibold">
              <Link href="mailto:support@tobixfuoye.com.ng?subject=Data%20Deletion%20Request&body=I%20confirm%20I%20want%20my%20Tobix%20data%20permanently%20deleted.%0A%0AEmail%20on%20file%3A%20%0AWhatsApp%20number%20on%20file%3A%20">
                <Mail className="h-4 w-4 mr-2" />
                Send Deletion Email
              </Link>
            </Button>
          </div>
        </div>

        {/* Method 2 — WhatsApp */}
        <div>
          <div className="flex items-center gap-3 mb-5">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-cyan-400/10 border border-cyan-400/20">
              <MessageCircle className="h-5 w-5 text-cyan-400" />
            </div>
            <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">
              Method 2 — WhatsApp bot
            </h2>
          </div>
          <div className="pl-1 text-sm md:text-[15px] text-gray-400 leading-relaxed space-y-3">
            <p>
              If you only interacted with us via the WhatsApp bot and never created a website account, you can
              message the bot directly:
            </p>
            <ol className="list-decimal pl-5 space-y-1.5">
              <li>Open WhatsApp and send <span className="font-mono text-cyan-400">DELETE MY DATA</span> to our official Tobix number</li>
              <li>The bot will ask you to confirm by replying <span className="font-mono text-cyan-400">YES DELETE</span></li>
              <li>Your conversation history and any linked booking data will be purged within 14 days</li>
              <li>You can also simply reply <span className="font-mono text-cyan-400">STOP</span> to prevent all future messages (this does not delete existing data — use DELETE MY DATA for full removal)</li>
            </ol>
          </div>
        </div>

        {/* Method 3 — In-app */}
        <div>
          <div className="flex items-center gap-3 mb-5">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-cyan-400/10 border border-cyan-400/20">
              <Trash2 className="h-5 w-5 text-cyan-400" />
            </div>
            <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">
              Method 3 — Delete from your account (if logged in)
            </h2>
          </div>
          <div className="pl-1 text-sm md:text-[15px] text-gray-400 leading-relaxed space-y-3">
            <p>
              If you have a Tobix account, you can delete it yourself: log in, go to your profile settings,
              scroll to the bottom, and click <span className="text-gray-200">Delete my account</span>. You will
              need to confirm by typing <span className="font-mono text-cyan-400">DELETE</span>.
            </p>
            <p className="text-xs text-gray-600">
              This feature is rolling out progressively. If you don&apos;t see the option yet, please use Method 1.
            </p>
          </div>
        </div>

        {/* Meta / Facebook specific */}
        <Card className="bg-cyan-400/5 border-cyan-400/20">
          <CardHeader>
            <CardTitle className="text-white text-base">
              Deleting data tied to Facebook or WhatsApp login
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-gray-400 leading-relaxed space-y-2">
            <p>
              Tobix uses the WhatsApp Business Platform from Meta. If you want to remove data that was shared
              with us through WhatsApp:
            </p>
            <ol className="list-decimal pl-5 space-y-1.5">
              <li>Follow <span className="text-gray-200">Method 1</span> (email) above with your WhatsApp number</li>
              <li>Or follow <span className="text-gray-200">Method 2</span> directly inside WhatsApp</li>
              <li>We will confirm deletion within 14 days and send a written confirmation</li>
            </ol>
            <p className="pt-2 text-xs text-gray-500">
              For questions about data Meta holds on their side, see{" "}
              <Link
                href="https://www.whatsapp.com/legal/privacy-policy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-cyan-400 hover:underline"
              >
                WhatsApp&apos;s Privacy Policy
              </Link>
              .
            </p>
          </CardContent>
        </Card>

        {/* Footer links */}
        <div className="pt-8 border-t border-white/8 flex flex-wrap gap-4 text-sm">
          <Link href="/privacy" className="text-cyan-400 hover:underline">
            Full Privacy Policy
          </Link>
          <span className="text-gray-700">·</span>
          <Link href="/contact" className="text-gray-500 hover:text-cyan-400 transition-colors">
            Contact
          </Link>
          <span className="text-gray-700">·</span>
          <Link href="/sitemap" className="text-gray-500 hover:text-cyan-400 transition-colors">
            Site Map
          </Link>
        </div>
      </div>
    </main>
  )
}
