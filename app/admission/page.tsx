"use client"

import { useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Search, ExternalLink, GraduationCap, ChevronDown, ChevronUp } from "lucide-react"
import Link from "next/link"

const faculties = [
  {
    name: "Faculty of Engineering & Technology",
    color: "text-cyan-400",
    border: "border-cyan-400/20",
    bg: "bg-cyan-400/5",
    departments: [
      { name: "Civil Engineering", jambCutoff: 200, postUtme: 50, duration: "5 years", careers: "Structural Engineer, Site Engineer, Urban Planner" },
      { name: "Electrical/Electronics Engineering", jambCutoff: 200, postUtme: 50, duration: "5 years", careers: "Electrical Engineer, Power Systems, Telecoms" },
      { name: "Mechanical Engineering", jambCutoff: 200, postUtme: 50, duration: "5 years", careers: "Mechanical Design, Manufacturing, Automotive" },
      { name: "Computer Engineering", jambCutoff: 200, postUtme: 50, duration: "5 years", careers: "Hardware Dev, Embedded Systems, Software Dev" },
    ],
  },
  {
    name: "Faculty of Science",
    color: "text-sky-400",
    border: "border-sky-400/20",
    bg: "bg-sky-400/5",
    departments: [
      { name: "Computer Science", jambCutoff: 180, postUtme: 45, duration: "4 years", careers: "Software Developer, Data Scientist, AI Engineer" },
      { name: "Mathematics", jambCutoff: 160, postUtme: 40, duration: "4 years", careers: "Data Analyst, Actuary, Finance, Teaching" },
      { name: "Physics", jambCutoff: 160, postUtme: 40, duration: "4 years", careers: "Research, Telecommunications, Teaching" },
      { name: "Chemistry", jambCutoff: 160, postUtme: 40, duration: "4 years", careers: "Pharmaceutical, Oil & Gas, Research" },
      { name: "Biology", jambCutoff: 160, postUtme: 40, duration: "4 years", careers: "Research, Environmental Science, Health" },
    ],
  },
  {
    name: "Faculty of Arts & Humanities",
    color: "text-teal-400",
    border: "border-teal-400/20",
    bg: "bg-teal-400/5",
    departments: [
      { name: "English & Literary Studies", jambCutoff: 160, postUtme: 40, duration: "4 years", careers: "Journalism, Teaching, Content Writing, PR" },
      { name: "History & International Studies", jambCutoff: 160, postUtme: 40, duration: "4 years", careers: "Diplomat, Researcher, Policy Analyst" },
      { name: "Linguistics & Nigerian Languages", jambCutoff: 160, postUtme: 40, duration: "4 years", careers: "Translator, Linguist, Teacher" },
      { name: "Religious Studies", jambCutoff: 160, postUtme: 40, duration: "4 years", careers: "Counselor, NGO Work, Teaching" },
    ],
  },
  {
    name: "Faculty of Agriculture",
    color: "text-green-400",
    border: "border-green-400/20",
    bg: "bg-green-400/5",
    departments: [
      { name: "Agronomy", jambCutoff: 160, postUtme: 40, duration: "4 years", careers: "Farmer, Agro-business, Research" },
      { name: "Animal Science", jambCutoff: 160, postUtme: 40, duration: "4 years", careers: "Livestock Farming, Veterinary support, Research" },
      { name: "Agricultural Economics", jambCutoff: 160, postUtme: 40, duration: "4 years", careers: "Agricultural Bank, Policy Analyst, NGO" },
      { name: "Food Science & Technology", jambCutoff: 160, postUtme: 40, duration: "4 years", careers: "Food Industry, Quality Control, Research" },
    ],
  },
  {
    name: "Faculty of Education",
    color: "text-amber-400",
    border: "border-amber-400/20",
    bg: "bg-amber-400/5",
    departments: [
      { name: "Education & Biology", jambCutoff: 160, postUtme: 40, duration: "4 years", careers: "Biology Teacher, Curriculum Dev, Education Admin" },
      { name: "Education & Mathematics", jambCutoff: 160, postUtme: 40, duration: "4 years", careers: "Math Teacher, Curriculum Dev, Tutoring" },
      { name: "Education & English", jambCutoff: 160, postUtme: 40, duration: "4 years", careers: "English Teacher, Education Policy, Writing" },
      { name: "Educational Management", jambCutoff: 160, postUtme: 40, duration: "4 years", careers: "School Admin, Education Officer, Policy" },
    ],
  },
  {
    name: "Faculty of Law",
    color: "text-orange-400",
    border: "border-orange-400/20",
    bg: "bg-orange-400/5",
    departments: [
      { name: "Law (LLB)", jambCutoff: 200, postUtme: 50, duration: "5 years", careers: "Lawyer, Judge, Legal Consultant, Corporate Law" },
    ],
  },
  {
    name: "Faculty of Social Sciences",
    color: "text-sky-300",
    border: "border-sky-300/20",
    bg: "bg-sky-300/5",
    departments: [
      { name: "Economics", jambCutoff: 180, postUtme: 45, duration: "4 years", careers: "Economist, Finance, Banking, Policy" },
      { name: "Political Science", jambCutoff: 160, postUtme: 40, duration: "4 years", careers: "Politician, Public Admin, Diplomat, Analyst" },
      { name: "Sociology", jambCutoff: 160, postUtme: 40, duration: "4 years", careers: "Social Worker, NGO, HR, Researcher" },
      { name: "Mass Communication", jambCutoff: 180, postUtme: 45, duration: "4 years", careers: "Journalist, Media Producer, PR, Broadcaster" },
    ],
  },
]

export default function AdmissionPage() {
  const [search, setSearch] = useState("")
  const [expandedFaculty, setExpandedFaculty] = useState<string | null>(null)

  const allDepts = faculties.flatMap((f) =>
    f.departments.map((d) => ({ ...d, faculty: f.name, color: f.color, border: f.border }))
  )

  const filtered = search
    ? allDepts.filter(
        (d) =>
          d.name.toLowerCase().includes(search.toLowerCase()) ||
          d.faculty.toLowerCase().includes(search.toLowerCase())
      )
    : null

  return (
    <div className="min-h-screen bg-[#080d17] text-white pt-20">
      {/* Header */}
      <section className="py-16 px-4 md:px-12 lg:px-24 bg-[#0c1220]">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="flex items-center gap-3">
            <div className="h-px w-8 bg-cyan-400" />
            <span className="text-cyan-400 text-xs font-semibold tracking-widest uppercase">FUOYE Admission</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-bold">
            Cut-off Marks &{" "}
            <span className="text-cyan-400">FUOYE Courses</span>
          </h1>
          <p className="text-gray-400 text-sm max-w-2xl leading-relaxed">
            Browse JAMB and post-UTME cut-off marks for all departments at Federal University Oye-Ekiti.
            All information is based on recent admission cycles — always verify on the official FUOYE portal.
          </p>
          <div className="flex flex-wrap gap-3 text-xs">
            <div className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-gray-300">
              General FUOYE Cut-off:{" "}
              <span className="text-cyan-400 font-semibold">160 (JAMB)</span>
            </div>
            <div className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-gray-300">
              Engineering/Law/Competitive:{" "}
              <span className="text-cyan-400 font-semibold">200+ (JAMB)</span>
            </div>
            <a
              href="https://fuoye.edu.ng"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-cyan-400/10 border border-cyan-400/20 rounded-xl px-3 py-2 text-cyan-400 flex items-center gap-1 hover:bg-cyan-400/20 transition-colors"
            >
              Official FUOYE Portal <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search course or faculty..."
              className="pl-10 bg-[#0f1929] border-white/10 text-white placeholder:text-gray-600 focus:border-cyan-400/50 rounded-xl"
            />
          </div>
        </div>
      </section>

      {/* Content */}
      <section className="py-12 px-4 md:px-12 lg:px-24">
        <div className="max-w-7xl mx-auto space-y-4">
          {/* Search results */}
          {filtered ? (
            <div className="space-y-3">
              <div className="text-sm text-gray-400">
                Found <span className="text-cyan-400 font-semibold">{filtered.length}</span> result{filtered.length !== 1 ? "s" : ""} for &quot;{search}&quot;
              </div>
              {filtered.map((dept, i) => (
                <Card key={i} className={`bg-[#0f1929] border ${dept.border} transition-all`}>
                  <CardContent className="p-5">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className={`font-semibold text-white text-sm`}>{dept.name}</div>
                        <div className="text-xs text-gray-500">{dept.faculty}</div>
                        <div className="text-xs text-gray-400 mt-2">{dept.careers}</div>
                      </div>
                      <div className="flex gap-3 text-center shrink-0">
                        <div className="bg-white/5 rounded-xl px-4 py-2">
                          <div className={`text-base font-bold ${dept.color}`}>{dept.jambCutoff}</div>
                          <div className="text-xs text-gray-500">JAMB</div>
                        </div>
                        <div className="bg-white/5 rounded-xl px-4 py-2">
                          <div className={`text-base font-bold ${dept.color}`}>{dept.postUtme}</div>
                          <div className="text-xs text-gray-500">Post-UTME</div>
                        </div>
                        <div className="bg-white/5 rounded-xl px-4 py-2">
                          <div className="text-base font-bold text-gray-300">{dept.duration}</div>
                          <div className="text-xs text-gray-500">Duration</div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            /* Faculty accordion */
            faculties.map((faculty) => (
              <div
                key={faculty.name}
                className={`bg-[#0f1929] border ${faculty.border} rounded-2xl overflow-hidden`}
              >
                <button
                  onClick={() =>
                    setExpandedFaculty(expandedFaculty === faculty.name ? null : faculty.name)
                  }
                  className="w-full flex items-center justify-between p-5 text-left hover:bg-white/2 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-xl ${faculty.bg} flex items-center justify-center`}>
                      <GraduationCap className={`h-4 w-4 ${faculty.color}`} />
                    </div>
                    <div>
                      <div className="font-semibold text-white text-sm">{faculty.name}</div>
                      <div className="text-xs text-gray-500 mt-0.5">
                        {faculty.departments.length} department{faculty.departments.length !== 1 ? "s" : ""}
                      </div>
                    </div>
                  </div>
                  {expandedFaculty === faculty.name ? (
                    <ChevronUp className={`h-4 w-4 ${faculty.color}`} />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-gray-500" />
                  )}
                </button>

                {expandedFaculty === faculty.name && (
                  <div className="border-t border-white/8 divide-y divide-white/5">
                    {faculty.departments.map((dept) => (
                      <div key={dept.name} className="p-5 hover:bg-white/2 transition-colors">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div className="space-y-1 flex-1 min-w-0">
                            <div className="font-medium text-white text-sm">{dept.name}</div>
                            <div className="text-xs text-gray-400 leading-relaxed">{dept.careers}</div>
                          </div>
                          <div className="flex gap-2 text-center shrink-0">
                            <div className="bg-white/5 border border-white/8 rounded-xl px-3 py-1.5">
                              <div className={`text-sm font-bold ${faculty.color}`}>{dept.jambCutoff}</div>
                              <div className="text-xs text-gray-600">JAMB</div>
                            </div>
                            <div className="bg-white/5 border border-white/8 rounded-xl px-3 py-1.5">
                              <div className={`text-sm font-bold ${faculty.color}`}>{dept.postUtme}</div>
                              <div className="text-xs text-gray-600">Post-UTME</div>
                            </div>
                            <div className="bg-white/5 border border-white/8 rounded-xl px-3 py-1.5">
                              <div className="text-sm font-bold text-gray-300">{dept.duration}</div>
                              <div className="text-xs text-gray-600">Yrs</div>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </section>

      {/* CTA */}
      <section className="py-12 px-4 md:px-12 lg:px-24 bg-[#0c1220]">
        <div className="max-w-3xl mx-auto text-center space-y-4">
          <h3 className="text-xl font-bold">Ready for the Next Step?</h3>
          <p className="text-gray-400 text-sm">
            Check our complete JAMB guide for step-by-step admission instructions and find accommodation near campus.
          </p>
          <div className="flex flex-wrap gap-3 justify-center">
            <Button
              asChild
              className="bg-cyan-400 hover:bg-cyan-300 text-[#080d17] font-bold rounded-xl"
            >
              <Link href="/jamb-guide">Read JAMB Guide</Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="border-white/15 text-white hover:bg-white/5 rounded-xl bg-transparent"
            >
              <Link href="/accommodation">Find Accommodation</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}
