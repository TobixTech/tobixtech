import type { Metadata } from "next"
import Link from "next/link"
import Script from "next/script"
import { getAdmissionConfig } from "@/lib/site-config"
import { FeesCalculator } from "./calculator"
import { BreadcrumbLd } from "@/components/seo/json-ld"
import { ArrowLeft, Info } from "lucide-react"

const BASE_URL = "https://tobixfuoye.com.ng"
const PAGE_URL = `${BASE_URL}/admission/fees`

export const metadata: Metadata = {
  title: "FUOYE Fees Calculator 2026/2027 — Estimate Your First-Year Cost",
  description:
    "Estimate the full cost of studying at FUOYE: acceptance fee, school fees, accommodation, feeding, transport and more. Free first-year budget calculator for Federal University Oye-Ekiti students.",
  keywords: [
    "FUOYE fees calculator",
    "FUOYE school fees 2026 2027",
    "how much to study at FUOYE",
    "FUOYE acceptance fee",
    "cost of living FUOYE Oye-Ekiti",
    "FUOYE first year budget",
  ],
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: "FUOYE Fees Calculator 2026/2027",
    description:
      "Build a realistic first-year budget for FUOYE — fees, accommodation, feeding and more.",
    url: PAGE_URL,
    type: "website",
  },
  robots: { index: true, follow: true },
}

export default async function FeesPage() {
  const cfg = await getAdmissionConfig()

  return (
    <>
      <BreadcrumbLd
        items={[
          { name: "Home", url: BASE_URL },
          { name: "FUOYE Guide", url: `${BASE_URL}/admission` },
          { name: "Fees Calculator", url: PAGE_URL },
        ]}
      />
      <Script
        id="schema-fees"
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebApplication",
            name: "FUOYE Fees Calculator",
            applicationCategory: "FinanceApplication",
            operatingSystem: "Web",
            url: PAGE_URL,
            offers: { "@type": "Offer", price: "0", priceCurrency: "NGN" },
            description:
              "Estimate the full first-year cost of studying at Federal University Oye-Ekiti.",
          }),
        }}
      />

      <div className="min-h-screen bg-[#080d17] text-white pt-20">
        <section className="relative px-4 md:px-12 lg:px-24 py-12 md:py-14 border-b border-white/5 overflow-hidden">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-cyan-500/5 rounded-full blur-[120px] pointer-events-none" />
          <div className="max-w-4xl mx-auto relative">
            <Link
              href="/admission"
              className="inline-flex items-center gap-1.5 text-slate-400 hover:text-cyan-400 text-xs font-medium mb-5 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to FUOYE Guide
            </Link>
            <div className="flex items-center gap-3 mb-4">
              <div className="h-px w-10 bg-cyan-400" />
              <span className="text-cyan-400 text-xs font-semibold tracking-widest uppercase">
                Fees Calculator · {cfg.academicYear}
              </span>
            </div>
            <h1 className="text-3xl md:text-4xl font-bold leading-tight tracking-tight text-pretty mb-4">
              Plan your{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-sky-400">
                first year
              </span>{" "}
              at FUOYE
            </h1>
            <p className="text-gray-400 text-sm md:text-base leading-relaxed max-w-2xl">
              Get a realistic estimate of everything you&apos;ll spend — fees, accommodation,
              feeding and daily living — so there are no surprises when you resume.
            </p>
          </div>
        </section>

        <section className="px-4 md:px-12 lg:px-24 py-10">
          <div className="max-w-4xl mx-auto">
            <FeesCalculator
              schoolFeeNew={cfg.schoolFeeNew}
              schoolFeeReturning={cfg.schoolFeeReturning}
              acceptanceFee={cfg.acceptanceFee}
            />
          </div>
        </section>

        <section className="px-4 md:px-12 lg:px-24 pb-14">
          <div className="max-w-4xl mx-auto bg-[#0f1929] border border-white/10 rounded-2xl p-5 flex items-start gap-3">
            <Info className="h-5 w-5 text-cyan-400 shrink-0 mt-0.5" />
            <p className="text-slate-400 text-xs leading-relaxed">
              These are planning estimates based on typical Oye-Ekiti student costs and the current
              published fees. Your official school fee invoice on the FUOYE portal is the final
              authority and may differ by faculty or programme. Need a room? Browse{" "}
              <Link href="/accommodation" className="text-cyan-400 hover:underline">
                AI-verified hostels
              </Link>{" "}
              and negotiate the price with Tobix.
            </p>
          </div>
        </section>
      </div>
    </>
  )
}
