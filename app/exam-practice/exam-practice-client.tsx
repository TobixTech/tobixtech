"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import useSWR from "swr"
import { ArrowUpRight, BookOpen, Clock3, FileQuestion, GraduationCap, ListChecks, RotateCw, Search, X } from "lucide-react"
import type { PracticeExam } from "@/lib/exam-practice"

const DEPARTMENTS = ["Computer Science", "Accounting", "Mass Communication"]
const LEVELS = ["100 Level", "200 Level", "300 Level", "400 Level"]

const fetcher = async (url: string) => {
  const response = await fetch(url)
  const body = await response.json()
  if (!response.ok) throw new Error(body.error || "Unable to load exams")
  return body.exams as PracticeExam[]
}

export default function ExamPracticeClient() {
  const [department, setDepartment] = useState("")
  const [level, setLevel] = useState("")
  const [search, setSearch] = useState("")

  const params = new URLSearchParams()
  if (department) params.set("department", department)
  if (level) params.set("level", level)

  const { data: exams = [], error, isLoading: loading, mutate } = useSWR<PracticeExam[]>(`/api/exam-practice?${params}`, fetcher)

  const filteredExams = useMemo(
    () => exams.filter(exam => `${exam.title} ${exam.subject} ${exam.department}`.toLowerCase().includes(search.toLowerCase())),
    [exams, search]
  )

  const totalQuestions = filteredExams.reduce((sum, exam) => sum + (exam.total_questions || 0), 0)
  const hasFilters = Boolean(department || level || search)
  const clearFilters = () => { setDepartment(""); setLevel(""); setSearch("") }

  return (
    <main className="min-h-screen bg-[#070d17] px-4 pb-24 pt-14 text-[#e6edf5] sm:px-6 lg:pt-20">
      <section className="mx-auto max-w-6xl">
        {/* Header */}
        <header className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
          <div className="max-w-2xl">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-cyan-400 text-[#070d17]">
              <GraduationCap size={26} strokeWidth={2.25} />
            </div>
            <h1 className="mt-6 text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              Practise like it&apos;s the real exam.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-[#a9b8ca] sm:text-lg">
              Timed questions for your department and level. Finish a test, then go through every answer to see where you lost marks.
            </p>
          </div>

          {!loading && !error && (
            <dl className="grid grid-cols-2 divide-x divide-[#1b2738] self-end rounded-2xl border border-[#1b2738] bg-[#0c1626] text-left">
              <div className="px-6 py-4">
                <dd className="text-3xl font-semibold tabular-nums text-cyan-300">{filteredExams.length}</dd>
                <dt className="mt-1 text-xs text-[#a9b8ca]">{filteredExams.length === 1 ? "exam" : "exams"}</dt>
              </div>
              <div className="px-6 py-4">
                <dd className="text-3xl font-semibold tabular-nums text-cyan-300">{totalQuestions}</dd>
                <dt className="mt-1 text-xs text-[#a9b8ca]">questions</dt>
              </div>
            </dl>
          )}
        </header>

        {/* Filters */}
        <div className="sticky top-0 z-10 -mx-4 mt-10 border-y border-[#1b2738] bg-[#070d17]/90 px-4 py-4 backdrop-blur sm:-mx-6 sm:px-6">
          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_14rem]">
            <label className="relative block">
              <span className="sr-only">Search exams</span>
              <Search className="pointer-events-none absolute left-3.5 top-3.5 text-[#718198]" size={18} />
              <input
                value={search}
                onChange={event => setSearch(event.target.value)}
                placeholder="Search by subject or exam title"
                className="h-12 w-full rounded-xl border border-[#26374d] bg-[#0c1626] pl-11 pr-10 text-sm placeholder:text-[#718198] outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
              />
              {search && (
                <button type="button" onClick={() => setSearch("")} aria-label="Clear search" className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-lg text-[#a9b8ca] hover:bg-[#17263a] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400">
                  <X size={16} />
                </button>
              )}
            </label>
            <label>
              <span className="sr-only">Department</span>
              <select
                value={department}
                onChange={event => setDepartment(event.target.value)}
                className="h-12 w-full rounded-xl border border-[#26374d] bg-[#0c1626] px-3.5 text-sm outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
              >
                <option value="">All departments</option>
                {DEPARTMENTS.map(item => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
          </div>

          <div role="group" aria-label="Filter by level" className="-mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-1">
            {["", ...LEVELS].map(item => {
              const active = level === item
              return (
                <button
                  key={item || "all"}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setLevel(item)}
                  className={`h-9 shrink-0 rounded-full border px-4 text-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 ${
                    active
                      ? "border-cyan-400 bg-cyan-400 font-semibold text-[#070d17]"
                      : "border-[#26374d] bg-[#0c1626] text-[#a9b8ca] hover:border-cyan-400/50 hover:text-white"
                  }`}
                >
                  {item || "All levels"}
                </button>
              )
            })}
            {hasFilters && (
              <button type="button" onClick={clearFilters} className="ml-auto h-9 shrink-0 rounded-full px-3 text-sm text-cyan-300 hover:text-cyan-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-400">
                Clear filters
              </button>
            )}
          </div>
        </div>

        {/* Error */}
        {error && (
          <div role="alert" className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-400/30 bg-rose-400/10 p-4 text-sm text-rose-200">
            <span>{error.message}</span>
            <button type="button" onClick={() => mutate()} className="inline-flex items-center gap-2 rounded-lg border border-rose-300/30 px-3 py-1.5 font-medium hover:bg-rose-400/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-rose-300">
              <RotateCw size={14} /> Try again
            </button>
          </div>
        )}

        {/* Results */}
        <div aria-live="polite" className="mt-8">
          {loading ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3" aria-busy="true">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="h-60 rounded-2xl border border-[#1b2738] bg-[#0c1626] p-5 motion-safe:animate-pulse">
                  <div className="h-5 w-24 rounded-full bg-[#17263a]" />
                  <div className="mt-8 h-5 w-3/4 rounded bg-[#17263a]" />
                  <div className="mt-3 h-4 w-full rounded bg-[#122033]" />
                  <div className="mt-2 h-4 w-2/3 rounded bg-[#122033]" />
                </div>
              ))}
            </div>
          ) : !error && filteredExams.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#26374d] bg-[#0c1626] px-6 py-16 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-400/10 text-cyan-300"><FileQuestion size={28} /></div>
              <h2 className="mt-5 text-xl font-semibold">{hasFilters ? "No exams match your filters" : "No exams published yet"}</h2>
              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#a9b8ca]">
                {hasFilters ? "Try a different department or level, or search with fewer words." : "We're preparing questions for each department. Check back soon."}
              </p>
              {hasFilters && (
                <button type="button" onClick={clearFilters} className="mt-6 h-10 rounded-xl bg-cyan-400 px-5 text-sm font-semibold text-[#070d17] hover:bg-cyan-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400">
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredExams.map(exam => (
                <li key={exam.id}>
                  {/* Update this href to match your exam route */}
                  <Link
                    href={`/exam-practice/${exam.id}`}
                    className="group flex h-full flex-col rounded-2xl border border-[#1b2738] bg-[#0c1626] p-5 transition-colors hover:border-cyan-400/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-2 text-sm text-[#a9b8ca]">
                        <BookOpen size={16} className="text-cyan-300" />
                        <span className="line-clamp-1">{exam.subject}</span>
                      </span>
                      <span className="shrink-0 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-1 text-xs font-medium text-cyan-300">{exam.level}</span>
                    </div>

                    <h2 className="mt-5 text-xl font-semibold leading-snug tracking-tight">{exam.title}</h2>
                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-[#a9b8ca]">
                      {exam.description || `${exam.subject} practice questions for ${exam.department}.`}
                    </p>

                    <div className="mt-auto pt-6">
                      <div className="grid grid-cols-2 divide-x divide-[#1b2738] rounded-xl bg-[#070d17] text-sm">
                        <div className="flex items-center gap-2 px-4 py-3">
                          <ListChecks size={16} className="text-cyan-300" />
                          <span><b className="font-semibold tabular-nums">{exam.total_questions}</b> <span className="text-[#a9b8ca]">questions</span></span>
                        </div>
                        <div className="flex items-center gap-2 px-4 py-3">
                          <Clock3 size={16} className="text-cyan-300" />
                          <span><b className="font-semibold tabular-nums">{exam.duration_minutes}</b> <span className="text-[#a9b8ca]">mins</span></span>
                        </div>
                      </div>
                      <div className="mt-4 flex items-center justify-between text-sm font-semibold text-cyan-300">
                        <span>Start practice</span>
                        <ArrowUpRight size={18} className="motion-safe:transition-transform motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:translate-x-0.5" />
                      </div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </main>
  )
}
