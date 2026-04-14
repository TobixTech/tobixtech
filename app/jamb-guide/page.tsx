import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  CheckCircle,
  AlertCircle,
  ExternalLink,
  ArrowRight,
  BookOpen,
  Clock,
  FileText,
  Users,
} from "lucide-react"
import Link from "next/link"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Complete JAMB Guide for FUOYE Admission 2025/2026 | Tobix Tech",
  description:
    "Step-by-step JAMB registration and FUOYE admission guide. Know the cut-off marks, post-UTME process, clearance requirements and common mistakes to avoid.",
}

const steps = [
  {
    phase: "Phase 1",
    title: "JAMB Registration",
    icon: FileText,
    color: "text-cyan-400",
    bg: "bg-cyan-400/10",
    border: "border-cyan-400/20",
    items: [
      "Obtain JAMB scratch card from any accredited bank or vendor",
      "Create a profile on JAMB's e-Facility portal at jamb.gov.ng",
      "Register your NIN (National Identification Number) - required",
      "Upload a recent passport photograph (white background, formal dress)",
      "Fill in your personal details and select FUOYE as first choice",
      "Choose your course of study carefully - changing it later is difficult",
      "Select your subjects (must match your intended course requirements)",
      "Book your exam date and CBT centre closest to you",
      "Pay the JAMB exam fee (approximately ₦5,500–₦7,000)",
    ],
  },
  {
    phase: "Phase 2",
    title: "JAMB Exam & Results",
    icon: BookOpen,
    color: "text-sky-400",
    bg: "bg-sky-400/10",
    border: "border-sky-400/20",
    items: [
      "Print your JAMB exam slip and verify your CBT centre address",
      "Arrive at the exam centre at least 1 hour before your scheduled time",
      "Bring your exam slip and a valid ID card to the exam hall",
      "Take the CBT exam — 4 subjects including Use of English",
      "Check your JAMB result via the JAMB portal within 1–2 days",
      "A score of 160+ is the general FUOYE cut-off; competitive courses need 200+",
      "Print your JAMB result and keep multiple copies safe",
    ],
  },
  {
    phase: "Phase 3",
    title: "FUOYE Post-UTME & Screening",
    icon: CheckCircle,
    color: "text-teal-400",
    bg: "bg-teal-400/10",
    border: "border-teal-400/20",
    items: [
      "Monitor the FUOYE official website (fuoye.edu.ng) for Post-UTME announcements",
      "Register for FUOYE Post-UTME when applications open (usually June–August)",
      "Pay the Post-UTME screening fee and fill in the application form online",
      "Take the Post-UTME screening exam on the scheduled date on campus",
      "Check your combined aggregate score on the FUOYE admission portal",
      "Check admission status on CAPS (JAMB's Central Admission Processing System)",
      "Accept your admission on the JAMB CAPS portal when offered",
    ],
  },
  {
    phase: "Phase 4",
    title: "FUOYE Clearance & Registration",
    icon: Users,
    color: "text-cyan-300",
    bg: "bg-cyan-300/10",
    border: "border-cyan-300/20",
    items: [
      "Visit FUOYE campus for physical clearance — bring all original documents",
      "Pay your acceptance fee on the FUOYE portal before clearance",
      "Documents needed: JAMB result slip, WAEC/NECO certificate and scratch card, JAMB admission letter, birth certificate, state of origin certificate, passport photos",
      "Collect your student ID card after successful clearance",
      "Register for your courses on the departmental level and online portal",
      "Find accommodation near campus (use our AI finder above!)",
      "Attend orientation week — it is compulsory for fresh students",
    ],
  },
]

const mistakes = [
  "Not checking FUOYE's specific course requirements before selecting subjects",
  "Missing Post-UTME registration deadlines — FUOYE lists close fast",
  "Forgetting to accept admission on the JAMB CAPS portal",
  "Coming for clearance without original documents — photocopies alone won't work",
  "Not bringing enough passport photographs (bring at least 10)",
  "Arriving on campus without pre-arranged accommodation",
  "Ignoring departmental registration after the general clearance",
  "Missing orientation week — some departments take attendance seriously",
]

const timeline = [
  { month: "Feb–Mar", event: "JAMB registration opens" },
  { month: "Apr–May", event: "JAMB CBT exam period" },
  { month: "May–Jun", event: "JAMB results released" },
  { month: "Jun–Aug", event: "FUOYE Post-UTME registration & exam" },
  { month: "Aug–Sep", event: "Admission offers on JAMB CAPS" },
  { month: "Sep–Oct", event: "FUOYE clearance and registration" },
  { month: "Oct", event: "Orientation week for fresh students" },
  { month: "Oct–Nov", event: "Lectures begin" },
]

export default function JambGuidePage() {
  return (
    <div className="min-h-screen bg-[#080d17] text-white pt-20">
      {/* Header */}
      <section className="py-16 px-4 md:px-12 lg:px-24 bg-[#0c1220]">
        <div className="max-w-7xl mx-auto space-y-5">
          <div className="flex items-center gap-3">
            <div className="h-px w-8 bg-cyan-400" />
            <span className="text-cyan-400 text-xs font-semibold tracking-widest uppercase">
              Admission Guide
            </span>
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-pretty">
            Complete JAMB Guide for{" "}
            <span className="text-cyan-400">FUOYE Admission</span>
          </h1>
          <p className="text-gray-400 text-sm max-w-2xl leading-relaxed">
            Everything you need to know from JAMB registration to your first day at Federal University Oye-Ekiti.
            This guide is written by a FUOYE student who has been through the process.
          </p>
          <div className="flex flex-wrap gap-3">
            <Badge className="bg-cyan-400/10 text-cyan-400 border border-cyan-400/30 text-xs">2025/2026 Session</Badge>
            <Badge className="bg-green-400/10 text-green-400 border border-green-400/20 text-xs">Free Guide</Badge>
            <Badge className="bg-white/5 text-gray-400 border border-white/10 text-xs">Updated Regularly</Badge>
          </div>
        </div>
      </section>

      {/* Admission Timeline */}
      <section className="py-12 px-4 md:px-12 lg:px-24 bg-[#080d17]">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
            <Clock className="h-5 w-5 text-cyan-400" />
            Admission Timeline
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
            {timeline.map((t, i) => (
              <div key={i} className="bg-[#0f1929] border border-white/8 rounded-xl p-3 text-center">
                <div className="text-xs font-bold text-cyan-400 mb-1">{t.month}</div>
                <div className="text-xs text-gray-400 leading-tight">{t.event}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Steps */}
      <section className="py-12 px-4 md:px-12 lg:px-24 bg-[#0c1220]">
        <div className="max-w-7xl mx-auto space-y-6">
          <h2 className="text-xl font-bold">Step-by-Step Process</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {steps.map((step) => {
              const Icon = step.icon
              return (
                <Card
                  key={step.phase}
                  className={`bg-[#0f1929] border ${step.border} transition-all`}
                >
                  <CardContent className="p-6 space-y-4">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-xl ${step.bg} flex items-center justify-center`}>
                        <Icon className={`h-5 w-5 ${step.color}`} />
                      </div>
                      <div>
                        <Badge className="bg-white/5 text-gray-500 border-white/10 border text-xs mb-1">
                          {step.phase}
                        </Badge>
                        <div className={`font-bold text-white text-base`}>{step.title}</div>
                      </div>
                    </div>
                    <div className="space-y-2">
                      {step.items.map((item, i) => (
                        <div key={i} className="flex items-start gap-2.5 text-xs text-gray-400">
                          <CheckCircle className={`h-3.5 w-3.5 ${step.color} mt-0.5 shrink-0`} />
                          <span className="leading-relaxed">{item}</span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </div>
      </section>

      {/* Common Mistakes */}
      <section className="py-12 px-4 md:px-12 lg:px-24 bg-[#080d17]">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-amber-400" />
            Common Mistakes to Avoid
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {mistakes.map((mistake, i) => (
              <div
                key={i}
                className="flex items-start gap-3 bg-amber-400/5 border border-amber-400/15 rounded-xl p-4 text-xs text-gray-300"
              >
                <AlertCircle className="h-4 w-4 text-amber-400 mt-0.5 shrink-0" />
                <span className="leading-relaxed">{mistake}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Important links */}
      <section className="py-12 px-4 md:px-12 lg:px-24 bg-[#0c1220]">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-xl font-bold mb-6">Important Links</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              {
                title: "JAMB Official Portal",
                desc: "Register, check results, and accept admission",
                url: "https://jamb.gov.ng",
                color: "text-cyan-400",
                border: "border-cyan-400/20",
              },
              {
                title: "FUOYE Official Website",
                desc: "Post-UTME registration and admission updates",
                url: "https://fuoye.edu.ng",
                color: "text-sky-400",
                border: "border-sky-400/20",
              },
              {
                title: "JAMB CAPS Portal",
                desc: "Accept your FUOYE admission offer here",
                url: "https://caps.jamb.gov.ng",
                color: "text-teal-400",
                border: "border-teal-400/20",
              },
            ].map((link) => (
              <a
                key={link.title}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className={`group bg-[#0f1929] border ${link.border} hover:scale-[1.02] transition-all rounded-2xl p-5 space-y-2 block`}
              >
                <div className={`font-semibold text-white text-sm group-hover:${link.color} transition-colors flex items-center gap-2`}>
                  {link.title}
                  <ExternalLink className="h-3.5 w-3.5 text-gray-600" />
                </div>
                <div className="text-xs text-gray-400">{link.desc}</div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 px-4 md:px-12 lg:px-24 bg-[#080d17]">
        <div className="max-w-3xl mx-auto text-center space-y-5">
          <h3 className="text-2xl font-bold">Need Accommodation at FUOYE?</h3>
          <p className="text-gray-400 text-sm">
            Once you secure your admission, finding accommodation is the next priority. Use our AI-powered
            finder to locate verified rooms near campus and negotiate the best price.
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <Button
              asChild
              className="bg-cyan-400 hover:bg-cyan-300 text-[#080d17] font-bold rounded-xl"
            >
              <Link href="/accommodation">
                Find Accommodation <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="border-white/15 text-white hover:bg-white/5 rounded-xl bg-transparent"
            >
              <Link href="/community">Join Student Community</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}
