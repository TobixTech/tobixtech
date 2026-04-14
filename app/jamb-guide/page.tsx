import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { CheckCircle, ExternalLink, AlertCircle, ArrowRight } from "lucide-react"
import Link from "next/link"

const steps = [
  {
    num: "01",
    title: "Register for JAMB (UTME)",
    desc: "Create a profile on the JAMB portal at jamb.gov.ng. Buy a JAMB profile charge card (available at banks and CBT centres), then register online or at an accredited CBT centre.",
    tips: ["Use a valid and active email address", "Keep your profile code safe — you will need it throughout admission", "Register early to avoid portal congestion"],
    link: { label: "Visit JAMB Portal", href: "https://jamb.gov.ng" },
  },
  {
    num: "02",
    title: "Select FUOYE as Your Choice University",
    desc: "During UTME registration, select Federal University Oye-Ekiti (FUOYE) as your first or second institution choice. Choose your preferred course — check our cut-off marks page for requirements.",
    tips: ["FUOYE general cut-off is 140 but some courses require 180–200", "Select a related second choice in case of post-UTME screening", "Double-check your course code before submitting"],
    link: { label: "Check FUOYE Cut-off Marks", href: "/admission" },
  },
  {
    num: "03",
    title: "Sit for JAMB UTME Examination",
    desc: "Write your Computer-Based Test (CBT) at an accredited centre. Score at or above the FUOYE cut-off mark for your chosen course. Check results on the JAMB portal within 24–48 hours.",
    tips: ["Practice with past JAMB questions — especially English and your subject combinations", "Arrive at your CBT centre at least 1 hour early", "Carry your original exam slip and valid ID"],
    link: null,
  },
  {
    num: "04",
    title: "Check FUOYE Admission List",
    desc: "Monitor the FUOYE admissions portal (fuoye.edu.ng) for your name on the first, second, or supplementary admission list. You can also check via JAMB CAPS (Central Admissions Processing System).",
    tips: ["Check both JAMB CAPS and the FUOYE portal", "Provisionally accept your admission on JAMB CAPS immediately when you see your name", "Print your admission letter as proof"],
    link: { label: "FUOYE Official Portal", href: "https://fuoye.edu.ng" },
  },
  {
    num: "05",
    title: "Complete Post-UTME / Screening",
    desc: "FUOYE typically conducts a post-UTME screening or direct entry screening. Monitor the official FUOYE website and university social media pages for the screening date and requirements.",
    tips: ["Post-UTME results are combined with JAMB scores to determine final admission", "Bring all original documents: WAEC/NECO result, birth certificate, LGA identification", "Dress decently — it reflects on your first impression at FUOYE"],
    link: null,
  },
  {
    num: "06",
    title: "Pay Acceptance Fee & Do Clearance",
    desc: "After admission is confirmed, pay the FUOYE acceptance fee on the student portal. Then proceed to FUOYE campus for physical clearance with all your original documents.",
    tips: ["Come with photocopies of every document — you will be asked for multiple copies", "Arrive early for clearance day — queues get very long after 9am", "Find accommodation before clearance if possible to reduce stress"],
    link: { label: "Find Accommodation", href: "/accommodation" },
  },
]

const documents = [
  "Original JAMB UTME result slip",
  "WAEC, NECO or NABTEB result (original)",
  "JAMB admission letter",
  "Birth certificate or sworn declaration of age",
  "Local Government Area (LGA) identification letter",
  "Passport photographs (at least 10 copies)",
  "Evidence of payment of acceptance fee",
  "Medical fitness certificate (from a government hospital)",
  "National ID, driver's licence or voter's card",
]

export default function JAMBGuidePage() {
  return (
    <main className="min-h-screen bg-white dark:bg-slate-950">
      {/* Hero */}
      <section className="relative py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-cyan-950 via-slate-900 to-teal-950">
        <div className="relative max-w-4xl mx-auto text-center space-y-6">
          <Badge className="bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">Free Guide</Badge>
          <h1 className="text-4xl sm:text-5xl font-bold text-white text-balance">
            JAMB to{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-teal-400">
              FUOYE
            </span>{" "}
            — Step by Step
          </h1>
          <p className="text-slate-400 max-w-xl mx-auto text-lg">
            A complete, plain-English guide to getting admitted into Federal University Oye-Ekiti (FUOYE) — from JAMB
            registration to clearance day.
          </p>
        </div>
      </section>

      {/* Steps */}
      <section className="py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto space-y-8">
          {steps.map((step, i) => (
            <Card
              key={step.num}
              className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-cyan-400 dark:hover:border-cyan-500 transition-colors"
            >
              <CardContent className="p-6 sm:p-8">
                <div className="flex gap-5">
                  <div className="text-5xl font-black text-cyan-500/20 dark:text-cyan-500/30 leading-none flex-shrink-0 w-14">
                    {step.num}
                  </div>
                  <div className="flex-1 space-y-4">
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white">{step.title}</h2>
                    <p className="text-slate-500 dark:text-slate-400 leading-relaxed text-sm">{step.desc}</p>
                    <div className="space-y-2">
                      {step.tips.map((tip) => (
                        <div key={tip} className="flex items-start gap-2">
                          <CheckCircle className="h-4 w-4 text-cyan-500 flex-shrink-0 mt-0.5" />
                          <span className="text-slate-600 dark:text-slate-300 text-sm">{tip}</span>
                        </div>
                      ))}
                    </div>
                    {step.link && (
                      <Button
                        asChild
                        size="sm"
                        variant="outline"
                        className="border-cyan-500/50 text-cyan-600 dark:text-cyan-400 hover:bg-cyan-50 dark:hover:bg-cyan-900/20 bg-transparent"
                      >
                        <Link
                          href={step.link.href}
                          target={step.link.href.startsWith("http") ? "_blank" : undefined}
                          rel={step.link.href.startsWith("http") ? "noopener noreferrer" : undefined}
                        >
                          {step.link.label}
                          {step.link.href.startsWith("http") ? (
                            <ExternalLink className="ml-2 h-3.5 w-3.5" />
                          ) : (
                            <ArrowRight className="ml-2 h-3.5 w-3.5" />
                          )}
                        </Link>
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Documents checklist */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-slate-50 dark:bg-slate-900">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-3 mb-8">
            <AlertCircle className="h-6 w-6 text-cyan-500" />
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Clearance Documents Checklist</h2>
          </div>
          <p className="text-slate-500 dark:text-slate-400 mb-6 text-sm">
            Bring all of these on clearance day — missing even one can delay your admission.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {documents.map((doc) => (
              <div
                key={doc}
                className="flex items-center gap-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3"
              >
                <CheckCircle className="h-4 w-4 text-teal-500 flex-shrink-0" />
                <span className="text-slate-700 dark:text-slate-300 text-sm">{doc}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-cyan-950 to-slate-900">
        <div className="max-w-2xl mx-auto text-center space-y-6">
          <h2 className="text-3xl font-bold text-white">Ready to find your accommodation?</h2>
          <p className="text-slate-400">
            Once your admission is confirmed, use our AI-powered accommodation finder to negotiate the best price for
            your hostel near FUOYE.
          </p>
          <Button
            asChild
            size="lg"
            className="bg-gradient-to-r from-cyan-500 to-teal-500 hover:from-cyan-600 hover:to-teal-600 text-white border-0"
          >
            <Link href="/accommodation">
              Find Accommodation <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>
    </main>
  )
}
