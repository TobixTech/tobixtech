"use client"

import { useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Search, GraduationCap, ExternalLink, BookOpen } from "lucide-react"

const faculties = [
  {
    name: "Faculty of Engineering",
    shortName: "Engineering",
    color: "from-cyan-500 to-teal-500",
    courses: [
      { name: "Computer Engineering", code: "CEG", cutoff: 200, duration: "5 years", jamb: "Mathematics, Physics, Chemistry" },
      { name: "Civil Engineering", code: "CVE", cutoff: 200, duration: "5 years", jamb: "Mathematics, Physics, Chemistry" },
      { name: "Electrical/Electronic Engineering", code: "EEE", cutoff: 200, duration: "5 years", jamb: "Mathematics, Physics, Chemistry" },
      { name: "Mechanical Engineering", code: "MEE", cutoff: 200, duration: "5 years", jamb: "Mathematics, Physics, Chemistry" },
    ],
  },
  {
    name: "Faculty of Science",
    shortName: "Science",
    color: "from-teal-500 to-emerald-500",
    courses: [
      { name: "Computer Science", code: "CSC", cutoff: 180, duration: "4 years", jamb: "Mathematics, Physics, Chemistry or Biology" },
      { name: "Mathematics", code: "MTH", cutoff: 160, duration: "4 years", jamb: "Mathematics, Physics, Chemistry" },
      { name: "Physics", code: "PHY", cutoff: 160, duration: "4 years", jamb: "Mathematics, Physics, Chemistry" },
      { name: "Chemistry", code: "CHM", cutoff: 160, duration: "4 years", jamb: "Mathematics, Physics, Chemistry" },
      { name: "Biochemistry", code: "BCH", cutoff: 180, duration: "4 years", jamb: "Biology, Chemistry, Mathematics or Physics" },
      { name: "Microbiology", code: "MCB", cutoff: 180, duration: "4 years", jamb: "Biology, Chemistry, Mathematics or Physics" },
    ],
  },
  {
    name: "Faculty of Social Sciences",
    shortName: "Social Sciences",
    color: "from-sky-500 to-cyan-500",
    courses: [
      { name: "Economics", code: "ECO", cutoff: 180, duration: "4 years", jamb: "Economics, Mathematics, any other subject" },
      { name: "Political Science", code: "POL", cutoff: 160, duration: "4 years", jamb: "Government/History, any other two subjects" },
      { name: "Sociology", code: "SOC", cutoff: 160, duration: "4 years", jamb: "Any three Arts or Social Science subjects" },
      { name: "Mass Communication", code: "MSC", cutoff: 180, duration: "4 years", jamb: "English, any two other subjects" },
    ],
  },
  {
    name: "Faculty of Arts",
    shortName: "Arts",
    color: "from-cyan-600 to-blue-500",
    courses: [
      { name: "English & Literary Studies", code: "ELS", cutoff: 160, duration: "4 years", jamb: "English, Literature, any other subject" },
      { name: "History & International Studies", code: "HIS", cutoff: 160, duration: "4 years", jamb: "History/Government, any two subjects" },
      { name: "Yoruba", code: "YOR", cutoff: 150, duration: "4 years", jamb: "Yoruba, any two Arts subjects" },
    ],
  },
  {
    name: "Faculty of Agriculture",
    shortName: "Agriculture",
    color: "from-teal-600 to-cyan-600",
    courses: [
      { name: "Agriculture", code: "AGR", cutoff: 160, duration: "4 years", jamb: "Biology/Agriculture, Chemistry, Mathematics or Physics" },
      { name: "Forestry & Wildlife", code: "FWM", cutoff: 150, duration: "4 years", jamb: "Biology, Chemistry, Mathematics or Physics" },
    ],
  },
  {
    name: "Faculty of Law",
    shortName: "Law",
    color: "from-slate-600 to-slate-500",
    courses: [
      { name: "Law (LLB)", code: "LAW", cutoff: 200, duration: "5 years", jamb: "English, Literature, any other two subjects" },
    ],
  },
  {
    name: "Faculty of Medicine",
    shortName: "Medicine",
    color: "from-teal-500 to-sky-500",
    courses: [
      { name: "Medicine & Surgery (MBBS)", code: "MED", cutoff: 200, duration: "6 years", jamb: "Biology, Chemistry, Physics or Mathematics" },
      { name: "Nursing Science", code: "NUR", cutoff: 180, duration: "5 years", jamb: "Biology, Chemistry, Physics or Mathematics" },
    ],
  },
  {
    name: "Faculty of Education",
    shortName: "Education",
    color: "from-cyan-500 to-sky-600",
    courses: [
      { name: "Educational Management", code: "EDM", cutoff: 150, duration: "4 years", jamb: "Any three Arts or Social Science subjects" },
      { name: "Guidance & Counselling", code: "GCE", cutoff: 150, duration: "4 years", jamb: "Any three Arts or Social Science subjects" },
    ],
  },
]

const generalCutoff = 140

function getCutoffColor(cutoff: number) {
  if (cutoff >= 200) return "text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20"
  if (cutoff >= 180) return "text-cyan-700 dark:text-cyan-400 bg-cyan-50 dark:bg-cyan-900/20"
  return "text-teal-700 dark:text-teal-400 bg-teal-50 dark:bg-teal-900/20"
}

export default function AdmissionPage() {
  const [search, setSearch] = useState("")
  const [activeTab, setActiveTab] = useState("all")

  const facultyNames = faculties.map((f) => f.shortName)

  const filteredFaculties = faculties
    .filter((f) => activeTab === "all" || f.shortName === activeTab)
    .map((f) => ({
      ...f,
      courses: f.courses.filter(
        (c) =>
          c.name.toLowerCase().includes(search.toLowerCase()) ||
          c.code.toLowerCase().includes(search.toLowerCase())
      ),
    }))
    .filter((f) => f.courses.length > 0)

  return (
    <main className="min-h-screen bg-white dark:bg-slate-950">
      {/* Hero */}
      <section className="relative py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-br from-cyan-950 via-slate-900 to-teal-950">
        <div className="relative max-w-4xl mx-auto text-center space-y-6">
          <Badge className="bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">FUOYE Admission 2025</Badge>
          <h1 className="text-4xl sm:text-5xl font-bold text-white text-balance">
            Cut-off Marks &{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-teal-400">
              Courses Guide
            </span>
          </h1>
          <p className="text-slate-400 max-w-xl mx-auto">
            Complete list of FUOYE courses, JAMB cut-off marks, subject requirements, and programme duration. Updated
            for 2025/2026 session.
          </p>
          <div className="max-w-md mx-auto">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Search course or code..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 bg-slate-800/60 border-slate-600 text-white placeholder:text-slate-400 focus-visible:ring-cyan-500"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Info bar */}
      <div className="bg-cyan-600 dark:bg-cyan-700 px-4 py-3 text-center text-white text-sm">
        FUOYE general JAMB cut-off mark is{" "}
        <strong>{generalCutoff}</strong>. Individual courses may require higher scores. Always check the{" "}
        <a href="https://fuoye.edu.ng" target="_blank" rel="noopener noreferrer" className="underline font-semibold">
          official FUOYE website
        </a>{" "}
        for confirmed requirements.
      </div>

      {/* Faculty tabs */}
      <section className="py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <div className="flex flex-wrap gap-2 mb-8">
            <Button
              size="sm"
              onClick={() => setActiveTab("all")}
              className={activeTab === "all" ? "bg-cyan-500 hover:bg-cyan-600 text-white border-0" : "border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 bg-transparent"}
              variant={activeTab === "all" ? "default" : "outline"}
            >
              All Faculties
            </Button>
            {facultyNames.map((name) => (
              <Button
                key={name}
                size="sm"
                onClick={() => setActiveTab(name)}
                variant={activeTab === name ? "default" : "outline"}
                className={activeTab === name ? "bg-cyan-500 hover:bg-cyan-600 text-white border-0" : "border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 bg-transparent"}
              >
                {name}
              </Button>
            ))}
          </div>

          <div className="space-y-10">
            {filteredFaculties.map((faculty) => (
              <div key={faculty.name}>
                <div className="flex items-center gap-3 mb-5">
                  <div
                    className={`w-10 h-10 rounded-xl bg-gradient-to-br ${faculty.color} flex items-center justify-center`}
                  >
                    <GraduationCap className="h-5 w-5 text-white" />
                  </div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">{faculty.name}</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {faculty.courses.map((course) => (
                    <Card
                      key={course.code}
                      className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-cyan-400 dark:hover:border-cyan-500 transition-all duration-200"
                    >
                      <CardContent className="p-5 space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-slate-900 dark:text-white font-bold text-sm">{course.name}</h3>
                            <span className="text-slate-400 text-xs">{course.code}</span>
                          </div>
                          <span className={`text-xs font-bold px-2 py-1 rounded-lg ${getCutoffColor(course.cutoff)}`}>
                            {course.cutoff}
                          </span>
                        </div>
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                            <BookOpen className="h-3.5 w-3.5 text-cyan-500" />
                            <span>{course.duration}</span>
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                            <span className="text-slate-400 font-medium">JAMB Subjects: </span>
                            {course.jamb}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {filteredFaculties.length === 0 && (
            <div className="text-center py-20">
              <GraduationCap className="h-12 w-12 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
              <h3 className="text-slate-900 dark:text-white font-semibold mb-2">No courses found</h3>
              <p className="text-slate-500 text-sm">Try a different search term</p>
            </div>
          )}

          {/* Official link */}
          <div className="mt-12 text-center">
            <a
              href="https://fuoye.edu.ng"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-cyan-600 dark:text-cyan-400 hover:underline font-medium"
            >
              Visit the official FUOYE admission portal
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        </div>
      </section>
    </main>
  )
}
