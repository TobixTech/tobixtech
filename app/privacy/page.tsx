import type { Metadata } from "next"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Shield, Database, MessageCircle, CreditCard, UserCheck, Mail } from "lucide-react"

const PAGE_URL = "https://tobixfuoye.com.ng/privacy"
const LAST_UPDATED = "November 27, 2026"

export const metadata: Metadata = {
  title: "Privacy Policy — Tobix Technology",
  description:
    "How Tobix Technology collects, uses, and protects your data across tobixfuoye.com.ng, our FUOYE accommodation finder, WhatsApp bot, paid courses, and Paystack-powered escrow system. Full GDPR- and NDPR-aligned disclosure.",
  alternates: { canonical: PAGE_URL },
  openGraph: {
    type: "website",
    url: PAGE_URL,
    title: "Privacy Policy — Tobix Technology",
    description:
      "How we handle your data on Tobix Technology's platforms: website, WhatsApp bot, accommodation system, and paid courses.",
    siteName: "Tobix Technology",
  },
  robots: { index: true, follow: true },
}

function Section({
  id,
  icon: Icon,
  title,
  children,
}: {
  id: string
  icon: React.ComponentType<{ className?: string }>
  title: string
  children: React.ReactNode
}) {
  return (
    <section id={id} className="scroll-mt-24">
      <div className="flex items-center gap-3 mb-4">
        <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-cyan-400/10 border border-cyan-400/20">
          <Icon className="h-5 w-5 text-cyan-400" />
        </div>
        <h2 className="text-xl md:text-2xl font-bold text-white tracking-tight">{title}</h2>
      </div>
      <div className="pl-1 space-y-3 text-sm md:text-[15px] text-gray-400 leading-relaxed">{children}</div>
    </section>
  )
}

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-[#060b14]">
      {/* Hero */}
      <div className="border-b border-white/8 bg-gradient-to-b from-cyan-500/5 to-transparent">
        <div className="max-w-4xl mx-auto px-4 md:px-8 py-16 md:py-20">
          <div className="flex items-center gap-2 text-xs text-cyan-400 font-medium uppercase tracking-widest mb-4">
            <Shield className="h-3.5 w-3.5" />
            Legal
          </div>
          <h1 className="text-3xl md:text-5xl font-bold text-white tracking-tight text-balance">
            Privacy Policy
          </h1>
          <p className="mt-4 text-gray-400 text-base md:text-lg leading-relaxed max-w-2xl text-pretty">
            How Tobix Technology collects, uses, and protects your data. We&apos;re a Nigerian student-founded
            company and we take your privacy seriously.
          </p>
          <p className="mt-6 text-xs text-gray-600">
            Last updated: <span className="text-gray-400">{LAST_UPDATED}</span>
          </p>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 md:px-8 py-12 md:py-16">
        {/* Quick intro card */}
        <Card className="bg-white/[0.02] border-white/8 mb-12">
          <CardHeader className="pb-3">
            <CardTitle className="text-white text-base">Who this applies to</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-gray-400 leading-relaxed space-y-2">
            <p>
              This policy covers all services operated by <span className="text-cyan-400">Tobix Technology</span>,
              founded by Ikeh Dominion, including:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-gray-500">
              <li>The website at <span className="text-gray-300">tobixfuoye.com.ng</span></li>
              <li>The FUOYE Accommodation Finder and its landlord/roommate matching system</li>
              <li>The Tobix WhatsApp bot for hostel listings and escrow payments</li>
              <li>Paid courses on Google Ads, Meta Ads, TikTok Ads, React/Next.js, and related topics</li>
              <li>Sister projects FrixTalk and Mobix TV (which have their own privacy notices where applicable)</li>
            </ul>
          </CardContent>
        </Card>

        <div className="space-y-14">
          <Section id="data-we-collect" icon={Database} title="1. Data we collect">
            <p>We only collect the minimum data needed to provide our services. Specifically:</p>
            <p>
              <strong className="text-gray-200">Account data:</strong> name, email, phone number (for WhatsApp
              login), and a password hash — used to create your Tobix account via Supabase Auth.
            </p>
            <p>
              <strong className="text-gray-200">Accommodation data:</strong> your preferred hostel location,
              budget, room type, roommate preferences, and move-in date — stored only so we can match you with
              landlords and roommates. Optional: department, level, and gender (for same-gender hostel matching).
            </p>
            <p>
              <strong className="text-gray-200">Landlord data:</strong> business name, CAC number (if provided),
              hostel photos, price, and location — used to list your property.
            </p>
            <p>
              <strong className="text-gray-200">Payment data:</strong> We never store full card numbers or bank
              PINs. All payments are processed by <Link href="https://paystack.com" target="_blank" rel="noopener noreferrer" className="text-cyan-400 hover:underline">Paystack</Link>,
              a PCI-DSS Level 1 certified provider. We only store the transaction reference, amount, status, and
              payer identity.
            </p>
            <p>
              <strong className="text-gray-200">WhatsApp conversation data:</strong> when you chat with our bot,
              we store the conversation state (which step of the flow you&apos;re on) and the messages exchanged,
              so we can continue the conversation and for dispute resolution in the escrow process.
            </p>
            <p>
              <strong className="text-gray-200">Technical data:</strong> IP address, browser type, device type,
              and pages visited — collected automatically via standard server logs and anonymous analytics.
            </p>
          </Section>

          <Section id="how-we-use" icon={UserCheck} title="2. How we use your data">
            <p>Your data is used only to:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Create and maintain your account</li>
              <li>Match you with suitable hostels, landlords, or roommates near FUOYE</li>
              <li>Process payments and manage the escrow system (hold rent safely until you confirm move-in)</li>
              <li>Send you transactional WhatsApp messages (booking confirmations, agreement codes, payment receipts)</li>
              <li>Deliver courses you have purchased and issue certificates</li>
              <li>Respond to your support messages</li>
              <li>Improve the service, detect fraud, and prevent abuse</li>
            </ul>
            <p>
              We <strong className="text-gray-200">never</strong> sell your data to third parties. We do not run
              ad-retargeting on our users through our own advertising tools. See the advertising disclosure below for third-party advertising.
            </p>
          </Section>

          <Section id="whatsapp" icon={MessageCircle} title="3. WhatsApp Business Platform & Meta">
            <p>
              Our WhatsApp bot is built on the{" "}
              <Link
                href="https://developers.facebook.com/docs/whatsapp"
                target="_blank"
                rel="noopener noreferrer"
                className="text-cyan-400 hover:underline"
              >
                WhatsApp Business Platform
              </Link>{" "}
              provided by Meta Platforms, Inc. When you message our bot:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Meta receives and routes your message to our server at <span className="text-gray-300">tobixfuoye.com.ng/api/whatsapp/webhook</span>.</li>
              <li>Meta&apos;s handling of your message is governed by{" "}
                <Link href="https://www.whatsapp.com/legal/privacy-policy" target="_blank" rel="noopener noreferrer" className="text-cyan-400 hover:underline">WhatsApp&apos;s Privacy Policy</Link>.
              </li>
              <li>We store the message contents and your WhatsApp phone number in our Supabase database only for the duration needed to complete your booking or escrow flow.</li>
              <li>We do not share WhatsApp conversation data with advertisers or unrelated third parties.</li>
            </ul>
            <p>
              If you want to stop the bot from messaging you, reply with <span className="font-mono text-cyan-400">STOP</span> at
              any time. You can also block our WhatsApp number from within the WhatsApp app.
            </p>
          </Section>

          <Section id="payments" icon={CreditCard} title="4. Payments & escrow">
            <p>
              Hostel rent payments flow through <span className="text-gray-200">Paystack</span>, a fully licensed
              Nigerian payment processor. Funds are held in a Tobix-controlled escrow sub-account until:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>You confirm move-in by sending your unique agreement code to the bot, or</li>
              <li>72 hours pass after your verified move-in date with no dispute</li>
            </ul>
            <p>
              If a dispute is raised, an escrow staff member reviews chat logs, payment proof, and landlord
              evidence before releasing or refunding the funds. You can read more about our escrow model on the{" "}
              <Link href="/accommodation" className="text-cyan-400 hover:underline">accommodation page</Link>.
            </p>
          </Section>

          <Section id="third-parties" icon={Database} title="5. Third parties we use">
            <p>We rely on a small set of trusted providers to run Tobix:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong className="text-gray-200">Supabase</strong> — database hosting, authentication, and row-level security</li>
              <li><strong className="text-gray-200">Vercel</strong> — website hosting and serverless functions</li>
              <li><strong className="text-gray-200">Paystack</strong> — card and bank payments</li>
              <li><strong className="text-gray-200">Meta / WhatsApp Business Platform</strong> — WhatsApp messaging</li>
              <li><strong className="text-gray-200">Groq & Vercel AI Gateway</strong> — AI assistant responses (Tobix AI)</li>
              <li><strong className="text-gray-200">Google Search Console & Bing Webmaster Tools</strong> — search indexing and analytics</li>
            </ul>
            <p>Each of these providers has its own privacy policy and security standards that we review before integrating.</p>
          </Section>

          <Section id="advertising" icon={Database} title="Advertising, cookies and local storage">
            <p>We use cookies and browser storage for essential account functions, preferences and internal promotion frequency controls. Internal promotion events may include impressions, clicks and dismissals. We are applying for Google AdSense; Google ad serving is disabled pending review and consent configuration.</p>
            <p>If Google advertising is enabled, Google and its partners may use cookies, web beacons, IP addresses and other identifiers to serve and measure ads, including based on prior visits where permitted and with consent where required. See <a className="text-cyan-400 underline" href="https://policies.google.com/technologies/partner-sites">how Google uses information from sites or apps that use its services</a> and <a className="text-cyan-400 underline" href="https://myadcenter.google.com/">Google My Ad Center</a>. Browser settings can also restrict cookies. We will configure applicable consent controls before enabling Google ad serving.</p>
          </Section>

          <Section id="retention" icon={Shield} title="6. Data retention">
            <p>
              We keep your data only as long as needed. Concretely: active account data is kept while your
              account is open. Completed bookings and payment records are retained for 7 years to comply with
              Nigerian tax and financial record laws. Abandoned bot conversations (where you stop replying) are
              deleted after 90 days. Course progress is kept while you have access to the course you purchased.
            </p>
            <p>
              You can request earlier deletion at any time — see <Link href="/data-deletion" className="text-cyan-400 hover:underline">Data Deletion</Link>.
            </p>
          </Section>

          <Section id="your-rights" icon={UserCheck} title="7. Your rights">
            <p>
              Under Nigeria&apos;s NDPR and the EU GDPR (for EU visitors), you have the right to:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Access the data we hold about you</li>
              <li>Correct inaccurate data</li>
              <li>Request deletion of your data (see <Link href="/data-deletion" className="text-cyan-400 hover:underline">Data Deletion</Link>)</li>
              <li>Export your data in a portable format</li>
              <li>Withdraw consent for WhatsApp messaging (reply STOP)</li>
              <li>Lodge a complaint with the Nigeria Data Protection Commission (NDPC)</li>
            </ul>
            <p>
              To exercise any right, email{" "}
              <Link href="mailto:support@tobixfuoye.com.ng" className="text-cyan-400 hover:underline">
                support@tobixfuoye.com.ng
              </Link>{" "}
              with the subject line <span className="font-mono text-gray-300">Privacy Request</span>.
            </p>
          </Section>

          <Section id="security" icon={Shield} title="8. Security">
            <p>
              We use industry-standard protections: HTTPS/TLS for all traffic, bcrypt password hashing, Supabase
              Row-Level Security (RLS) policies so users can only read their own data, HMAC signature
              verification on Paystack and WhatsApp webhooks, and restricted access to production databases.
            </p>
            <p>
              If a data breach affecting your personal data occurs, we will notify you and the NDPC within 72
              hours as required by law.
            </p>
          </Section>

          <Section id="children" icon={UserCheck} title="9. Children's privacy">
            <p>
              Tobix services are intended for users 16 years and older. We do not knowingly collect data from
              children under 16. If you believe a child has submitted data to us, contact us at{" "}
              <Link href="mailto:support@tobixfuoye.com.ng" className="text-cyan-400 hover:underline">
                support@tobixfuoye.com.ng
              </Link>{" "}
              and we will delete it promptly.
            </p>
          </Section>

          <Section id="changes" icon={Shield} title="10. Changes to this policy">
            <p>
              We may update this policy from time to time. The &ldquo;Last updated&rdquo; date at the top of this
              page reflects the latest revision. Significant changes will be announced on our website and, where
              appropriate, via email.
            </p>
          </Section>

          <Section id="contact" icon={Mail} title="11. Contact">
            <p>
              Tobix Technology is operated by <strong className="text-gray-200">Ikeh Dominion</strong>, a Software
              Engineering student at Federal University Oye-Ekiti (FUOYE), Ekiti State, Nigeria.
            </p>
            <p>
              For any privacy-related question, write to:{" "}
              <Link href="mailto:support@tobixfuoye.com.ng" className="text-cyan-400 hover:underline">
                support@tobixfuoye.com.ng
              </Link>
            </p>
            <p>
              For general contact, visit our{" "}
              <Link href="/contact" className="text-cyan-400 hover:underline">contact page</Link>.
            </p>
          </Section>
        </div>

        {/* Footer links card */}
        <div className="mt-16 pt-8 border-t border-white/8 flex flex-wrap gap-4 text-sm">
          <Link href="/data-deletion" className="text-cyan-400 hover:underline">
            Data Deletion Instructions
          </Link>
          <span className="text-gray-700">·</span>
          <Link href="/about" className="text-gray-500 hover:text-cyan-400 transition-colors">
            About Tobix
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
