"use client"

import { useMemo, useState } from "react"
import useSWR from "swr"
import { BookOpen, Clock3, FileQuestion, GraduationCap, Loader2, Search } from "lucide-react"
import type { PracticeExam } from "@/lib/exam-practice"

export default function ExamPracticeClient() {
  const [department, setDepartment] = useState("")
  const [level, setLevel] = useState("")
  const [search, setSearch] = useState("")
  const params = new URLSearchParams()
  if (department) params.set("department", department)
  if (level) params.set("level", level)
  const fetcher = async (url: string) => {
    const response = await fetch(url)
    const body = await response.json()
    if (!response.ok) throw new Error(body.error || "Unable to load exams")
    return body.exams as PracticeExam[]
  }
  const { data: exams = [], error, isLoading: loading } = useSWR<PracticeExam[]>(`/api/exam-practice?${params}`, fetcher)

  const filteredExams = useMemo(() => exams.filter(exam =>
    `${exam.title} ${exam.subject} ${exam.department}`.toLowerCase().includes(search.toLowerCase())
  ), [exams, search])

  return <main className="min-h-screen bg-[#070d17] px-4 pb-20 pt-16 text-[#e6edf5] sm:px-6">
    <section className="mx-auto max-w-6xl">
      <div className="max-w-2xl">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-400/25 bg-cyan-400/10 text-cyan-300"><GraduationCap size={28} /></div>
        <p className="mt-6 text-sm font-semibold uppercase tracking-[.18em] text-cyan-300">Exam Practice</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">Practise like it&apos;s the real exam.</h1>
        <p className="mt-4 text-base leading-7 text-[#a9b8ca]">Build speed, find your weak areas, and review every answer with practice tests designed around your academic path.</p>
      </div>
      <div className="mt-10 grid gap-3 rounded-2xl border border-[#1b2738] bg-[#0c1626] p-4 md:grid-cols-[1.5fr_1fr_1fr]">
        <label className="relative block"><span className="sr-only">Search exams</span><Search className="absolute left-3 top-3 text-[#718198]" size={18} /><input value={search} onChange={event => setSearch(event.target.value)} placeholder="Search subject or exam" className="h-11 w-full rounded-xl border border-[#26374d] bg-[#070d17] pl-10 pr-3 text-sm outline-none focus:border-cyan-400" /></label>
        <label><span className="sr-only">Department</span><select value={department} onChange={event => setDepartment(event.target.value)} className="h-11 w-full rounded-xl border border-[#26374d] bg-[#070d17] px-3 text-sm outline-none focus:border-cyan-400"><option value="">All departments</option><option value="Computer Science">Computer Science</option><option value="Accounting">Accounting</option><option value="Mass Communication">Mass Communication</option></select></label>
        <label><span className="sr-only">Level</span><select value={level} onChange={event => setLevel(event.target.value)} className="h-11 w-full rounded-xl border border-[#26374d] bg-[#070d17] px-3 text-sm outline-none focus:border-cyan-400"><option value="">All levels</option><option value="100 Level">100 Level</option><option value="200 Level">200 Level</option><option value="300 Level">300 Level</option><option value="400 Level">400 Level</option></select></label>
      </div>
      {error && <p role="alert" className="mt-6 rounded-xl border border-rose-400/30 bg-rose-400/10 p-4 text-sm text-rose-200">{error.message}</p>}
      {loading ? <div className="flex items-center justify-center py-24 text-[#a9b8ca]"><Loader2 className="mr-2 animate-spin" size={20} />Loading practice exams...</div> : filteredExams.length === 0 ? <div className="mt-8 rounded-2xl border border-dashed border-[#26374d] bg-[#0c1626] px-6 py-16 text-center"><FileQuestion className="mx-auto text-cyan-300" size={32} /><h2 className="mt-4 text-xl font-semibold">No exams published yet</h2><p className="mt-2 text-sm text-[#a9b8ca]">We&apos;re preparing department-specific questions. Check back soon.</p></div> : <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">{filteredExams.map(exam => <article key={exam.id} className="rounded-2xl border border-[#1b2738] bg-[#0c1626] p-5 transition hover:-translate-y-0.5 hover:border-cyan-400/50"><div className="flex items-start justify-between gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-400/10 text-cyan-300"><BookOpen size={20} /></div><span className="rounded-full bg-[#17263a] px-2.5 py-1 text-xs text-[#a9b8ca]">{exam.level}</span></div><h2 className="mt-5 text-lg font-semibold">{exam.title}</h2><p className="mt-2 line-clamp-2 text-sm leading-6 text-[#a9b8ca]">{exam.description || `${exam.subject} practice questions for ${exam.department}.`}</p><div className="mt-5 flex items-center gap-4 border-t border-[#1b2738] pt-4 text-xs text-[#a9b8ca]"><span>{exam.total_questions} questions</span><span className="inline-flex items-center gap-1"><Clock3 size={14} />{exam.duration_minutes} mins</span></div></article>)}</div>}
    </section>
  </main>
}
