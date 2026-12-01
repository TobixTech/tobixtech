"use client"

import { useState } from "react"
import Image from "next/image"
import { GraduationCap, Search, ChevronDown, ChevronUp, Clock, Briefcase, ExternalLink, BookOpen, Star, Target, Banknote, Newspaper, ArrowRight } from "lucide-react"
import Link from "next/link"
import IkehAdBanner from "@/components/ikeh-ad-banner"
import { ScreeningCalculatorButton } from "@/components/screening-calculator"
import { AdmissionFaqAssistant } from "@/components/admission-faq-assistant"

const FUOYE_LOGO = "/fuoye-logo.png"

interface Faculty {
  id: string
  name: string
  color_class: string
  border_class: string
  bg_class: string
}

interface Department {
  id: string
  faculty_id: string
  name: string
  jamb_cutoff: number
  post_utme: number
  duration: string
  careers: string
  description: string
}

interface Props {
  faculties: Faculty[]
  departments: Department[]
  academicYear: string
}

export default function AdmissionClient({ faculties, departments, academicYear }: Props) {
  const [search, setSearch] = useState("")
  const [expandedFaculty, setExpandedFaculty] = useState<string | null>(null)

  const grouped = faculties.map((faculty) => ({
    ...faculty,
    departments: departments.filter((d) => d.faculty_id === faculty.id),
  }))

  // Search flattens all depts with faculty info
  const allDepts = faculties.flatMap((f) =>
    departments
      .filter((d) => d.faculty_id === f.id)
      .map((d) => ({ ...d, facultyName: f.name, color_class: f.color_class, border_class: f.border_class }))
  )

  const searchResults = search.trim()
    ? allDepts.filter(
        (d) =>
          d.name.toLowerCase().includes(search.toLowerCase()) ||
          d.facultyName.toLowerCase().includes(search.toLowerCase()) ||
          d.careers?.toLowerCase().includes(search.toLowerCase())
      )
    : null

  return (
    <div className="min-h-screen bg-[#080d17] text-white">
      {/* Hero */}
      <section className="relative pt-20 pb-12 px-4 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-sky-950/20 to-transparent pointer-events-none" />
        <div className="max-w-4xl mx-auto relative text-center">
          {/* FUOYE official logo */}
          <div className="flex justify-center mb-4">
            <div className="relative w-16 h-16 rounded-2xl overflow-hidden bg-white p-1 shadow-lg border border-sky-400/20">
              <Image
                src={FUOYE_LOGO}
                alt="Federal University Oye-Ekiti (FUOYE) official logo"
                fill
                className="object-contain p-1"
                crossOrigin="anonymous"
              />
            </div>
          </div>
          <div className="inline-flex items-center gap-2 bg-sky-400/10 border border-sky-400/20 text-sky-400 text-xs font-medium px-3 py-1.5 rounded-full mb-5">
            <GraduationCap size={12} />
            FUOYE Admission Guide
          </div>
          <h1 className="text-3xl md:text-4xl font-bold text-white mb-3 text-balance">
            FUOYE Cut-off Marks &amp; <span className="text-cyan-400">Departments</span>
          </h1>
          <p className="text-slate-400 max-w-xl mx-auto text-sm leading-relaxed">
            JAMB cut-off marks and screening requirements for all faculties at{" "}
            <strong className="text-white">Federal University Oye-Ekiti (FUOYE)</strong> — updated for {academicYear} by{" "}
            <span className="text-cyan-400">Ikeh Dominion</span>, Software Engineering student at FUOYE.
          </p>
          {/* Hero CTA — primary call to action on the page is the
              screening calculator. FUOYE doesn't run a Post-UTME exam;
              their screening formula is UTME + O'Level + sittings = 100,
              and aspirants almost always want to know their aggregate
              before they even look at the dept table. */}
          <div className="mt-5 flex justify-center">
            <ScreeningCalculatorButton
              size="lg"
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-bold rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-900 shadow-lg shadow-cyan-500/20 transition-colors"
              label="Calculate My Screening Points"
            />
          </div>
        </div>
      </section>

      <section className="mx-auto mb-8 max-w-4xl px-4" aria-labelledby="first-year-practice">
        <div className="flex flex-col gap-4 rounded-2xl border border-cyan-300/25 bg-cyan-400/10 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 id="first-year-practice" className="text-base font-bold text-white">Cleared your cut-off mark?</h2>
            <p className="mt-1 text-sm text-slate-300">Start preparing for your first-year exams with free FUOYE 100L CBT practice and study resources.</p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Link href="/exam-practice" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-cyan-300 px-4 text-sm font-bold text-slate-950 hover:bg-cyan-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">
              FUOYE 100L CBT practice <ArrowRight aria-hidden="true" size={16} />
            </Link>
            <Link href="/study-resources" className="inline-flex min-h-11 items-center rounded-xl border border-cyan-300/40 px-4 text-sm font-semibold text-cyan-100 hover:bg-cyan-300/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300">
              FUOYE study resources
            </Link>
          </div>
        </div>
      </section>

      {/* Quick stats */}
      <section className="max-w-4xl mx-auto px-4 mb-8">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: "General Cut-off", value: "160", sub: "JAMB minimum" },
            { label: "Eng / Law / Computing", value: "200+", sub: "JAMB minimum" },
            // FUOYE uses a screening formula (UTME + O'Level + sittings),
            // NOT a separate Post-UTME exam. Total max = 100.
            { label: "Screening", value: "/100", sub: "UTME + O'Level + sittings" },
            { label: "Faculties", value: `${faculties.length}`, sub: "All listed below" },
          ].map((s) => (
            <div key={s.label} className="bg-slate-900/60 border border-slate-700/50 rounded-2xl p-4 text-center">
              <p className="text-cyan-400 text-2xl font-bold">{s.value}</p>
              <p className="text-white text-xs font-semibold mt-0.5">{s.label}</p>
              <p className="text-slate-500 text-xs">{s.sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* In-App Ad */}
      <section className="max-w-4xl mx-auto px-4 mb-6">
        <IkehAdBanner variant="card" target="admission" adIndex={0} dismissKey="admission-card-ad" />
      </section>

      {/* Founder spotlight */}
      <section className="max-w-4xl mx-auto px-4 mb-8">
        <div className="bg-gradient-to-r from-cyan-950/40 to-slate-900/60 border border-cyan-400/20 rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="w-11 h-11 rounded-full bg-cyan-400/20 border border-cyan-400/30 flex items-center justify-center shrink-0">
            <Star size={18} className="text-cyan-400" />
          </div>
          <p className="text-slate-400 text-sm leading-relaxed">
            I&apos;m <span className="text-cyan-400 font-semibold">Ikeh Dominion</span>, studying{" "}
            <span className="text-white font-medium">Software Engineering</span> under the{" "}
            <span className="text-white font-medium">Faculty of Computing</span> at FUOYE — and founder of{" "}
            <Link href="https://tobixfuoye.com.ng" className="text-cyan-400 hover:underline">Tobix Tech</Link>.
            This guide is kept accurate and updated from real admission experience. Software Engineering is one of the
            most competitive and rewarding programmes at FUOYE.
          </p>
        </div>
      </section>

      {/* Admission tools */}
      <section className="max-w-4xl mx-auto px-4 mb-8">
        <div className="grid gap-3 sm:grid-cols-3">
          <Link
            href="/admission/eligibility"
            className="group bg-slate-900/60 border border-emerald-400/20 hover:border-emerald-400/50 rounded-2xl p-4 transition-all"
          >
            <div className="w-9 h-9 rounded-xl bg-emerald-400/10 border border-emerald-400/20 flex items-center justify-center mb-3">
              <Target size={16} className="text-emerald-400" />
            </div>
            <p className="text-white font-semibold text-sm flex items-center gap-1">
              Eligibility Checker
              <ArrowRight size={13} className="text-emerald-400 group-hover:translate-x-0.5 transition-transform" />
            </p>
            <p className="text-slate-500 text-xs mt-1 leading-snug">
              Enter your UTME score, see qualifying departments
            </p>
          </Link>

          <Link
            href="/admission/fees"
            className="group bg-slate-900/60 border border-cyan-400/20 hover:border-cyan-400/50 rounded-2xl p-4 transition-all"
          >
            <div className="w-9 h-9 rounded-xl bg-cyan-400/10 border border-cyan-400/20 flex items-center justify-center mb-3">
              <Banknote size={16} className="text-cyan-400" />
            </div>
            <p className="text-white font-semibold text-sm flex items-center gap-1">
              Fees Calculator
              <ArrowRight size={13} className="text-cyan-400 group-hover:translate-x-0.5 transition-transform" />
            </p>
            <p className="text-slate-500 text-xs mt-1 leading-snug">
              Estimate your full first-year cost
            </p>
          </Link>

          <Link
            href="/news"
            className="group bg-slate-900/60 border border-sky-400/20 hover:border-sky-400/50 rounded-2xl p-4 transition-all"
          >
            <div className="w-9 h-9 rounded-xl bg-sky-400/10 border border-sky-400/20 flex items-center justify-center mb-3">
              <Newspaper size={16} className="text-sky-400" />
            </div>
            <p className="text-white font-semibold text-sm flex items-center gap-1">
              News &amp; Deadlines
              <ArrowRight size={13} className="text-sky-400 group-hover:translate-x-0.5 transition-transform" />
            </p>
            <p className="text-slate-500 text-xs mt-1 leading-snug">
              Post-UTME deadline, CAPS dates, fees
            </p>
          </Link>
        </div>
      </section>

      {/* AI FAQ assistant */}
      <section className="max-w-4xl mx-auto px-4 mb-8">
        <AdmissionFaqAssistant />
      </section>

      {/* Search */}
      <section className="max-w-4xl mx-auto px-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search department, faculty, or career..."
              className="w-full bg-slate-900/60 border border-slate-700/60 text-white placeholder-slate-500 rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-cyan-400/50"
            />
          </div>
          <a
            href="https://fuoye.edu.ng"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 text-xs bg-cyan-400/10 border border-cyan-400/20 text-cyan-400 px-3 py-2.5 rounded-xl hover:bg-cyan-400/20 transition-colors shrink-0"
          >
            Official Portal <ExternalLink size={11} />
          </a>
        </div>
      </section>

      {/* Content */}
      <section className="max-w-4xl mx-auto px-4 pb-20 space-y-4">
        {searchResults ? (
          // Search results view
          <div className="space-y-3">
            <p className="text-slate-400 text-sm">
              <span className="text-cyan-400 font-semibold">{searchResults.length}</span> result{searchResults.length !== 1 ? "s" : ""} for &quot;{search}&quot;
            </p>
            {searchResults.map((dept) => (
              <div key={dept.id} className={`bg-slate-900/60 border ${dept.border_class} rounded-2xl p-5`}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-semibold text-white text-sm">{dept.name}</h3>
                      {dept.name === "Software Engineering" && (
                        <span className="text-xs bg-cyan-400/15 text-cyan-400 border border-cyan-400/20 px-2 py-0.5 rounded-full">
                          Ikeh&apos;s Course
                        </span>
                      )}
                    </div>
                    <p className={`text-xs mt-0.5 ${dept.color_class}`}>{dept.facultyName}</p>
                    {dept.careers && <p className="text-slate-400 text-xs mt-1">{dept.careers}</p>}
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <div className="text-center bg-slate-800/80 rounded-xl px-3 py-2">
                      <p className={`text-base font-bold ${dept.color_class}`}>{dept.jamb_cutoff}</p>
                      <p className="text-slate-500 text-xs">JAMB</p>
                    </div>
                    <div className="text-center bg-slate-800/80 rounded-xl px-3 py-2">
                      <p className="text-base font-bold text-sky-400">{dept.post_utme}</p>
                      <p className="text-slate-500 text-xs">Screening</p>
                    </div>
                  </div>
                </div>
                {/* Per-card actions */}
                <div className="mt-3 pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                  <Link
                    href={`/admission/department/${dept.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-+$/, "")}`}
                    className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-cyan-400 transition-colors"
                  >
                    View full details <ExternalLink size={11} />
                  </Link>
                  <ScreeningCalculatorButton
                    size="sm"
                    targetDeptId={dept.id}
                    label={`Calculate for ${dept.name.length > 22 ? "this dept" : dept.name}`}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-cyan-400/10 hover:bg-cyan-400/20 border border-cyan-400/20 text-cyan-300 transition-colors max-w-full truncate"
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          // Faculty accordion view
          grouped.map((faculty) => (
            <div key={faculty.id} className={`border ${faculty.border_class} rounded-2xl overflow-hidden`}>
              <button
                onClick={() => setExpandedFaculty(expandedFaculty === faculty.id ? null : faculty.id)}
                className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-white/[0.02] transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-xl ${faculty.bg_class} flex items-center justify-center shrink-0`}>
                    <GraduationCap size={15} className={faculty.color_class} />
                  </div>
                  <div>
                    <p className={`font-bold text-sm ${faculty.color_class}`}>{faculty.name}</p>
                    <p className="text-slate-500 text-xs">{faculty.departments.length} department{faculty.departments.length !== 1 ? "s" : ""}</p>
                  </div>
                </div>
                {expandedFaculty === faculty.id
                  ? <ChevronUp size={16} className={faculty.color_class} />
                  : <ChevronDown size={16} className="text-slate-500" />
                }
              </button>

              {expandedFaculty === faculty.id && (
                <div className={`border-t ${faculty.border_class} divide-y divide-slate-800/50`}>
                  {faculty.departments.length === 0 ? (
                    <p className="text-slate-500 text-xs px-5 py-4">No departments listed yet.</p>
                  ) : (
                    faculty.departments.map((dept) => (
                      <div key={dept.id} className="px-5 py-4 hover:bg-white/[0.015] transition-colors">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap mb-1">
                              <h4 className="font-semibold text-white text-sm">{dept.name}</h4>
                              {dept.name === "Software Engineering" && (
                                <span className="text-xs bg-cyan-400/15 text-cyan-400 border border-cyan-400/20 px-2 py-0.5 rounded-full font-medium">
                                  Ikeh&apos;s Course
                                </span>
                              )}
                            </div>
                            {dept.description && (
                              <p className="text-slate-400 text-xs leading-relaxed mb-2 max-w-md">{dept.description}</p>
                            )}
                            <div className="flex flex-wrap gap-3">
                              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                                <Clock size={11} /> {dept.duration}
                              </div>
                              {dept.careers && (
                                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                                  <Briefcase size={11} />
                                  <span className="line-clamp-1 max-w-xs">{dept.careers}</span>
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="flex gap-2 shrink-0">
                            <div className="text-center bg-slate-800/80 rounded-xl px-3.5 py-2.5">
                              <p className={`text-lg font-bold ${faculty.color_class}`}>{dept.jamb_cutoff}</p>
                              <p className="text-slate-500 text-xs">JAMB</p>
                            </div>
                            <div className="text-center bg-slate-800/80 rounded-xl px-3.5 py-2.5">
                              <p className="text-lg font-bold text-sky-400">{dept.post_utme}</p>
                              <p className="text-slate-500 text-xs">Screening</p>
                            </div>
                          </div>
                        </div>
                        {/* Per-card actions */}
                        <div className="mt-3 pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
                          <Link
                            href={`/admission/department/${dept.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-+$/, "")}`}
                            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-cyan-400 transition-colors"
                          >
                            View full details <ExternalLink size={11} />
                          </Link>
                          <ScreeningCalculatorButton
                            size="sm"
                            targetDeptId={dept.id}
                            label={`Calculate for ${dept.name.length > 22 ? "this dept" : dept.name}`}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-cyan-400/10 hover:bg-cyan-400/20 border border-cyan-400/20 text-cyan-300 transition-colors max-w-full truncate"
                          />
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          ))
        )}

        {/* CTA */}
        <div className="bg-slate-900/60 border border-slate-700/50 rounded-2xl p-6 text-center mt-6">
          <BookOpen size={28} className="text-cyan-400 mx-auto mb-3" />
          <h3 className="text-white font-bold mb-1">Preparing for JAMB?</h3>
          <p className="text-slate-400 text-sm mb-4">Step-by-step JAMB guide written for FUOYE applicants — from registration to screening.</p>
          <div className="flex flex-wrap gap-3 justify-center">
            <Link
              href="/jamb-guide"
              className="inline-flex items-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-slate-900 font-bold text-sm px-5 py-2.5 rounded-xl transition-colors"
            >
              Read JAMB Guide
            </Link>
            <Link
              href="/accommodation"
              className="inline-flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white text-sm px-5 py-2.5 rounded-xl transition-colors border border-slate-700"
            >
              Find Accommodation
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
