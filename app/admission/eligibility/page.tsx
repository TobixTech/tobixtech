import type { Metadata } from "next"
import Link from "next/link"
import Script from "next/script"
import { getAdmissionConfig } from "@/lib/site-config"
import { EligibilityChecker } from "./checker"
import { BreadcrumbLd } from "@/components/seo/json-ld"
import { ArrowLeft, ShieldCheck } from "lucide-react"

const BASE_URL = "https://tobixfuoye.com.ng"
const PAGE_URL = `${BASE_URL}/admission/eligibility`

export const metadata: Metadata = {
  title: "FUOYE Admission Eligibility Checker 2026/2027 — Will My JAMB Score Get Me In?",
  description:
    "Enter your JAMB/UTME score and instantly see which FUOYE departments you qualify for in 2026/2027. Live cut-off marks for every faculty at Federal University Oye-Ekiti.",
  keywords: [
    "FUOYE eligibility checker",
    "will my JAMB score get me into FUOYE",
    "FUOYE departments for my score",
    "FUOYE cut off checker 2026",
    "what can I study at FUOYE with my JAMB score",
    "FUOYE admission checker 2026 2027",
  ],
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: "FUOYE Admission Eligibility Checker 2026/2027",
    description:
      "Type your UTME score and see every FUOYE department you qualify for, ranked by your chances.",
    url: PAGE_URL,
    type: "website",
  },
  robots: { index: true, follow: true },
}

export default async function EligibilityPage() {
  const cfg = await getAdmissionConfig()

  return (
    <>
      <BreadcrumbLd
        items={[
          { name: "Home", url: BASE_URL },
          { name: "FUOYE Guide", url: `${BASE_URL}/admission` },
          { name: "Eligibility Checker", url: PAGE_URL },
        ]}
      />
      <Script
        id="schema-eligibility"
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebApplication",
            name: "FUOYE Admission Eligibility Checker",
            applicationCategory: "EducationApplication",
            operatingSystem: "Web",
            url: PAGE_URL,
            offers: { "@type": "Offer", price: "0", priceCurrency: "NGN" },
            description:
              "Check which Federal University Oye-Ekiti departments you qualify for based on your UTME score.",
          }),
        }}
      />

      <div className="min-h-screen bg-[#080d17] text-white pt-20">
        <section className="relative px-4 md:px-12 lg:px-24 py-12 md:py-14 border-b border-white/5 overflow-hidden">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-cyan-500/5 rounded-full blur-[120px] pointer-events-none" />
          <div className="max-w-2xl mx-auto relative">
            <Link
              href="/admission"
              className="inline-flex items-center gap-1.5 text-slate-400 hover:text-cyan-400 text-xs font-medium mb-5 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to FUOYE Guide
            </Link>
            <div className="flex items-center gap-3 mb-4">
              <div className="h-px w-10 bg-cyan-400" />
              <span className="text-cyan-400 text-xs font-semibold tracking-widest uppercase">
                Eligibility Checker · {cfg.academicYear}
              </span>
            </div>
            <h1 className="text-3xl md:text-4xl font-bold leading-tight tracking-tight text-pretty mb-4">
              Which FUOYE course can your{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-sky-400">
                JAMB score
              </span>{" "}
              get you?
            </h1>
            <p className="text-gray-400 text-sm md:text-base leading-relaxed">
              Enter your UTME score and we&apos;ll check it against the live cut-off mark of every
              FUOYE department, ranked by your chances.
            </p>
          </div>
        </section>

        <section className="px-4 md:px-12 lg:px-24 py-10">
          <div className="max-w-2xl mx-auto">
            <EligibilityChecker minUtme={cfg.minUtmeScore} />
          </div>
        </section>

        <section className="px-4 md:px-12 lg:px-24 pb-14">
          <div className="max-w-2xl mx-auto bg-[#0f1929] border border-white/10 rounded-2xl p-5 flex items-start gap-3">
            <ShieldCheck className="h-5 w-5 text-cyan-400 shrink-0 mt-0.5" />
            <p className="text-slate-400 text-xs leading-relaxed">
              Cut-off marks are the published minimums and can change year to year. Meeting a
              department&apos;s minimum makes you eligible to compete — final admission depends on
              your full screening aggregate and the number of available slots. Always confirm on{" "}
              <a
                href="https://fuoye.edu.ng"
                target="_blank"
                rel="noopener noreferrer"
                className="text-cyan-400 hover:underline"
              >
                fuoye.edu.ng
              </a>
              .
            </p>
          </div>
        </section>
      </div>
    </>
  )
}
