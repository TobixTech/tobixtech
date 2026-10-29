"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import useSWR from "swr"
import {
  ArrowRight,
  BookOpen,
  Check,
  Clock3,
  FileQuestion,
  GraduationCap,
  Layers3,
  ListChecks,
  RotateCcw,
  Search,
  SearchX,
  Sparkles,
  X,
} from "lucide-react"
import type { PracticeExam } from "@/lib/exam-practice"
import { StudentProfileControl } from "@/components/student-profile-control"

async function fetchExams(url: string): Promise<PracticeExam[]> {
  const response = await fetch(url)
  const body = await response.json()
  if (!response.ok) throw new Error(body.error || "Unable to load exams")
  return body.exams as PracticeExam[]
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
  allLabel,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  options: string[]
  allLabel: string
}) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const id = `exam-filter-${label.toLowerCase().replace(/\s+/g, "-")}`
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const items = [{ value: "", text: allLabel }, ...options.map(option => ({ value: option, text: option }))]
  const selected = items.find(item => item.value === value) ?? items[0]

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener("pointerdown", onPointerDown)
    return () => document.removeEventListener("pointerdown", onPointerDown)
  }, [open])

  const toggle = () => {
    setActive(Math.max(0, items.findIndex(item => item.value === value)))
    setOpen(current => !current)
  }
  const choose = (next: string) => {
    onChange(next)
    setOpen(false)
    buttonRef.current?.focus()
  }
  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault()
      setOpen(false)
      buttonRef.current?.focus()
      return
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault()
      if (!open) {
        setActive(Math.max(0, items.findIndex(item => item.value === value)))
        setOpen(true)
        return
      }
      setActive(current => (current + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length)
    }
    if (event.key === "Enter" && open) {
      event.preventDefault()
      choose(items[active].value)
    }
  }

  return (
    <div ref={rootRef} className={`relative min-w-0 ${open ? "z-[100]" : "z-0"}`} onKeyDown={onKeyDown}>
      <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">{label}</span>
      <button
        ref={buttonRef}
        id={`${id}-button`}
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-listbox`}
        aria-activedescendant={open ? `${id}-option-${active}` : undefined}
        onClick={toggle}
        className={`flex h-12 w-full items-center justify-between rounded-xl border bg-white pl-4 pr-3.5 text-left text-sm outline-none transition hover:border-cyan-400 focus-visible:ring-2 focus-visible:ring-cyan-400/20 dark:bg-slate-900 ${open ? "border-cyan-500 ring-2 ring-cyan-500/15 dark:border-cyan-400" : "border-slate-200 dark:border-slate-700"}`}
      >
        <span className={`truncate ${value ? "font-medium text-slate-800 dark:text-slate-100" : "text-slate-500 dark:text-slate-400"}`}>{selected.text}</span>
        <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className={`ml-2 h-4 w-4 shrink-0 transition-transform duration-300 ${open ? "rotate-180 text-cyan-500 dark:text-cyan-300" : "text-slate-400"}`}>
          <path d="m5 7.5 5 5 5-5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <div
        role="listbox"
        id={`${id}-listbox`}
        aria-label={label}
        aria-hidden={!open}
        className={`absolute left-0 top-full z-[100] mt-3 max-h-[min(60vh,420px)] w-full min-w-[220px] overflow-y-auto overscroll-contain origin-top-left rounded-2xl border border-cyan-400/25 bg-white p-1.5 shadow-[0_24px_48px_-12px_rgba(15,23,42,0.25),0_0_28px_-8px_rgba(34,211,238,0.35)] transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] dark:bg-slate-900 dark:shadow-[0_24px_48px_-12px_rgba(0,0,0,0.7),0_0_32px_-8px_rgba(34,211,238,0.3)] ${open ? "translate-y-0 scale-100 opacity-100" : "pointer-events-none -translate-y-3 scale-75 opacity-0"}`}
      >
        <span aria-hidden="true" className="absolute -top-[7px] left-6 h-3.5 w-3.5 rotate-45 rounded-sm border-l border-t border-cyan-400/25 bg-white dark:bg-slate-900" />
        {items.map((item, index) => {
          const isSelected = item.value === value
          return (
            <button
              key={item.value || "all"}
              id={`${id}-option-${index}`}
              type="button"
              role="option"
              aria-selected={isSelected}
              tabIndex={-1}
              onClick={() => choose(item.value)}
              onMouseEnter={() => setActive(index)}
              style={{ transitionDelay: open ? `${index * 35 + 60}ms` : "0ms" }}
              className={`relative flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm transition-[opacity,transform,background-color,color] duration-300 ${open ? "translate-y-0 opacity-100" : "-translate-y-2 opacity-0"} ${index === active ? "bg-cyan-50 text-cyan-800 dark:bg-cyan-400/10 dark:text-cyan-200" : "text-slate-600 dark:text-slate-300"} ${isSelected ? "font-semibold text-cyan-700 dark:text-cyan-300" : ""}`}
            >
              <span className="truncate">{item.text}</span>
              {isSelected && <Check size={16} className="ml-2 shrink-0 text-cyan-600 dark:text-cyan-300" />}
            </button>
          )
        })}
      </div>
    </div>
  )
}

const cardAccents = [
  { border: "group-hover:border-cyan-300 dark:group-hover:border-cyan-500/60", icon: "bg-cyan-50 text-cyan-700 dark:bg-cyan-400/10 dark:text-cyan-300", bar: "from-cyan-400 to-sky-300" },
  { border: "group-hover:border-sky-300 dark:group-hover:border-sky-500/60", icon: "bg-sky-50 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300", bar: "from-sky-400 to-cyan-300" },
  { border: "group-hover:border-cyan-300 dark:group-hover:border-cyan-500/60", icon: "bg-cyan-50 text-cyan-700 dark:bg-cyan-400/10 dark:text-cyan-300", bar: "from-cyan-300 to-blue-300" },
  { border: "group-hover:border-sky-300 dark:group-hover:border-sky-500/60", icon: "bg-sky-50 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300", bar: "from-sky-400 to-cyan-300" },
]

export default function ExamPracticeClient({ initialExams, departmentOptions = [] }: { initialExams: PracticeExam[]; departmentOptions?: string[] }) {
  const [school, setSchool] = useState("")
  const [department, setDepartment] = useState("")
  const [level, setLevel] = useState("")
  const [search, setSearch] = useState("")
  const schools = useMemo(() => [...new Set(initialExams.map(exam => exam.school).filter(Boolean))].sort(), [initialExams])
  const params = new URLSearchParams()
  if (school) params.set("school", school)
  if (department) params.set("department", department)
  if (level) params.set("level", level)
  const { data: exams = [], error, isLoading: loading, mutate } = useSWR<PracticeExam[]>(`/api/exam-practice?${params}`, fetchExams, {
    fallbackData: school || department || level ? undefined : initialExams,
  })
  const departments = useMemo(() => [...new Set([...departmentOptions, ...exams.map(exam => exam.department).filter(Boolean)])].sort((a, b) => a.localeCompare(b)), [departmentOptions, exams])
  const levels = useMemo(() => [...new Set(exams.map(exam => exam.level).filter(Boolean))].sort(), [exams])

  const filteredExams = useMemo(() => {
    const query = search.trim().toLowerCase()
    return exams.filter(exam =>
      `${exam.title} ${exam.school} ${exam.subject} ${exam.department}`.toLowerCase().includes(query)
    )
  }, [exams, search])

  const hasFilters = Boolean(school || department || level || search)
  const resetFilters = () => { setSchool(""); setDepartment(""); setLevel(""); setSearch("") }
  const changeSchool = (value: string) => { setSchool(value); setDepartment(""); setLevel("") }
  const subjectCount = new Set(exams.map(exam => exam.subject)).size
  const departmentCount = new Set(exams.map(exam => exam.department)).size
  const totalQuestions = exams.reduce((total, exam) => total + exam.total_questions, 0)

  return (
    <main className="relative min-h-screen bg-[#f5f7f4] px-4 pb-24 pt-28 text-slate-900 transition-colors dark:bg-[#080e16] dark:text-slate-100 sm:px-6 sm:pt-32">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[680px] bg-[radial-gradient(ellipse_65%_58%_at_4%_0%,rgba(6,182,212,0.12),transparent_70%)] dark:bg-[radial-gradient(ellipse_65%_58%_at_4%_0%,rgba(34,211,238,0.11),transparent_70%)]" />
      <section className="relative mx-auto max-w-7xl">
        <div className="relative z-20 mb-4 flex justify-end">
          <StudentProfileControl />
        </div>
        <div className="relative isolate overflow-hidden rounded-[2rem] bg-[#071b2b] px-6 py-9 text-white shadow-[0_28px_80px_-38px_rgba(6,45,65,0.7)] sm:px-10 sm:py-12 lg:px-14 lg:py-14">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(circle_at_82%_15%,rgba(34,211,238,0.24),transparent_31%),radial-gradient(circle_at_100%_100%,rgba(56,189,248,0.12),transparent_35%)]" />
          <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-28 -z-10 h-80 w-80 rounded-full border border-white/10 sm:right-[22%] sm:top-[-16rem] sm:h-[34rem] sm:w-[34rem]" />
          <div className="grid items-center gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:gap-14">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-cyan-200/20 bg-cyan-100/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-cyan-100">
                <Sparkles size={14} />
                STUDENT STUDY TOOLKIT
              </div>
              <h1 className="mt-6 max-w-xl text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.6rem]">
                Make every study session <span className="text-cyan-300">count.</span>
              </h1>
              <p className="mt-5 max-w-lg text-base leading-7 text-cyan-50/75 sm:text-lg">
                Prepare for exams across your institution with CBT-style practice, realistic timing, and a chance to learn from every question.
              </p>
              <a
                href="#exam-library"
                className="mt-8 inline-flex h-12 items-center gap-3 rounded-xl bg-cyan-300 px-5 text-sm font-bold text-[#06202d] transition hover:-translate-y-0.5 hover:bg-cyan-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300"
              >
                Explore practice exams
                <ArrowRight size={17} />
              </a>
            </div>

            <div className="relative mx-auto w-full max-w-sm">
              <div aria-hidden="true" className="absolute -inset-4 rounded-[2rem] border border-white/[0.08]" />
              <div className="relative rounded-[1.6rem] border border-white/10 bg-white/[0.07] p-5 shadow-2xl backdrop-blur-sm sm:p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-300 text-[#06202d]"><GraduationCap size={21} /></span>
                    <div>
                      <p className="text-sm font-semibold">Your next best score</p>
                      <p className="mt-0.5 text-xs text-cyan-50/55">starts with one question</p>
                    </div>
                  </div>
                  <span aria-hidden="true" className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-cyan-200"><ArrowRight size={15} /></span>
                </div>
                <div className="my-6 h-px bg-white/10" />
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { value: exams.length, label: "PRACTICE SETS" },
                    { value: departmentCount, label: "DEPARTMENTS" },
                    { value: subjectCount, label: "SUBJECTS" },
                  ].map(item => (
                    <div key={item.label} className="rounded-xl bg-black/15 px-3 py-4">
                      <p className="text-2xl font-semibold tracking-tight tabular-nums">{loading ? "—" : item.value}</p>
                      <p className="mt-1 text-[9px] font-semibold tracking-[0.12em] text-cyan-50/55 sm:text-[10px]">{item.label}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex items-center justify-between rounded-xl border border-white/10 px-3.5 py-3">
                  <span className="inline-flex items-center gap-2 text-xs text-cyan-50/70"><ListChecks size={15} className="text-cyan-300" />Questions to explore</span>
                  <span className="text-sm font-semibold tabular-nums">{loading ? "—" : totalQuestions.toLocaleString()}</span>
                </div>
              </div>
              <div aria-hidden="true" className="absolute -bottom-5 -right-3 flex h-12 w-12 rotate-6 items-center justify-center rounded-2xl bg-cyan-300 text-[#06202d] shadow-lg sm:-right-5"><BookOpen size={21} /></div>
            </div>
          </div>
        </div>

        <div id="exam-library" className="scroll-mt-28 pt-12 sm:pt-16">
          <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-cyan-700 dark:text-cyan-300">Choose your challenge</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Practice exam library</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-400">Browse practice exams by school, subject, department, and level.</p>
            </div>
            <div className="inline-flex w-fit items-center gap-2 rounded-full border border-slate-200 bg-white/80 px-3 py-2 text-xs font-medium text-slate-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Published exams
            </div>
          </div>

          <div className="relative z-10 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_12px_40px_-28px_rgba(15,23,42,0.25)] dark:border-slate-800 dark:bg-slate-900/80 sm:p-5">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <label className="block min-w-0">
                <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">Search the library</span>
                <span className="relative block">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <input
                    value={search}
                    onChange={event => setSearch(event.target.value)}
                    placeholder="Try a subject, course or exam"
                    className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 pl-11 pr-10 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-cyan-400 focus:border-cyan-500 focus:bg-white focus:ring-4 focus:ring-cyan-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-950"
                  />
                  {search && (
                    <button type="button" onClick={() => setSearch("")} aria-label="Clear search" className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-200 dark:text-slate-400 dark:hover:bg-slate-800">
                      <X size={16} />
                    </button>
                  )}
                </span>
              </label>
              <FilterSelect label="School" value={school} onChange={changeSchool} allLabel="All schools" options={schools} />
              <FilterSelect label="Department" value={department} onChange={setDepartment} allLabel="All departments" options={departments} />
              <FilterSelect label="Level" value={level} onChange={setLevel} allLabel="All levels" options={levels} />
            </div>
            <div className="mt-4 flex min-h-8 flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
              <p aria-live="polite" className="text-sm text-slate-600 dark:text-slate-400">
                {loading ? "Loading practice exams…" : error ? "We couldn’t refresh the exam library." : (
                  <><span className="font-semibold tabular-nums text-slate-900 dark:text-white">{filteredExams.length}</span> {filteredExams.length === 1 ? "exam" : "exams"} available</>
                )}
              </p>
              {hasFilters && (
                <button type="button" onClick={resetFilters} className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-cyan-800 transition hover:bg-cyan-50 dark:text-cyan-300 dark:hover:bg-cyan-400/10">
                  <RotateCcw size={14} />
                  Clear filters
                </button>
              )}
            </div>
          </div>

          {error && (
            <div role="alert" className="mt-5 flex flex-col justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-200 sm:flex-row sm:items-center">
              <p>{error.message || "Unable to load practice exams. Please try again."}</p>
              <button type="button" onClick={() => void mutate()} className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-lg border border-rose-300 px-3 font-semibold transition hover:bg-rose-100 dark:border-rose-800 dark:hover:bg-rose-900/50">
                <RotateCcw size={14} />
                Try again
              </button>
            </div>
          )}

          {loading ? (
            <div aria-busy="true" className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="h-[310px] animate-pulse rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                  <div className="h-10 w-10 rounded-xl bg-slate-100 dark:bg-slate-800" />
                  <div className="mt-6 h-3 w-24 rounded bg-slate-100 dark:bg-slate-800" />
                  <div className="mt-3 h-5 w-3/4 rounded bg-slate-200 dark:bg-slate-700" />
                  <div className="mt-3 h-3 w-full rounded bg-slate-100 dark:bg-slate-800" />
                  <div className="mt-2 h-3 w-2/3 rounded bg-slate-100 dark:bg-slate-800" />
                  <div className="mt-8 h-11 rounded-xl bg-slate-100 dark:bg-slate-800" />
                </div>
              ))}
            </div>
          ) : error && exams.length === 0 ? null : filteredExams.length === 0 ? (
            <div className="mt-6 rounded-3xl border border-dashed border-slate-300 bg-white/70 px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-900/50">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-700 dark:bg-cyan-400/10 dark:text-cyan-300">
                {hasFilters ? <SearchX size={26} /> : <FileQuestion size={26} />}
              </div>
              <h3 className="mt-5 text-lg font-semibold">{hasFilters ? "No exams match those filters" : "No exams published just yet"}</h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-600 dark:text-slate-400">
                {hasFilters ? "Try another search or clear your filters to browse all available practice exams." : "New practice sets will be published here as they become available. Check back soon."}
              </p>
              {hasFilters && <button type="button" onClick={resetFilters} className="mt-5 h-10 rounded-xl bg-cyan-700 px-4 text-sm font-semibold text-white transition hover:bg-cyan-800 dark:bg-cyan-400 dark:text-slate-950 dark:hover:bg-cyan-300">Clear filters</button>}
            </div>
          ) : (
            <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredExams.map((exam, index) => {
                const accent = cardAccents[index % cardAccents.length]
                return (
                  <article key={exam.id} className={`group relative flex min-h-[310px] flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_10px_32px_-24px_rgba(15,23,42,0.3)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_22px_44px_-24px_rgba(15,23,42,0.25)] dark:border-slate-800 dark:bg-slate-900 ${accent.border}`}>
                    <div aria-hidden="true" className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${accent.bar}`} />
                    <div className="flex items-start justify-between gap-3">
                      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${accent.icon}`}><BookOpen size={20} /></span>
                      <span className="inline-flex max-w-[68%] items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        <Layers3 size={13} className="shrink-0" />
                        <span className="truncate">{exam.level}</span>
                      </span>
                    </div>
                    <p className="mt-5 truncate text-xs font-bold uppercase tracking-[0.13em] text-cyan-700 dark:text-cyan-300">{exam.subject}</p>
                    <p className="mt-1 truncate text-xs font-medium text-slate-500 dark:text-slate-400">{exam.school}</p>
                    <h3 className="mt-2 line-clamp-2 text-lg font-semibold leading-snug tracking-tight text-slate-900 dark:text-white">{exam.title}</h3>
                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600 dark:text-slate-400">
                      {exam.description || `${exam.subject} practice questions for ${exam.department}.`}
                    </p>
                    <div className="mt-auto">
                      <div className="my-5 h-px bg-slate-100 dark:bg-slate-800" />
                      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1.5"><ListChecks size={14} className="text-cyan-600 dark:text-cyan-300" />{exam.total_questions} questions</span>
                        <span className="inline-flex items-center gap-1.5"><Clock3 size={14} className="text-cyan-600 dark:text-cyan-300" />{exam.duration_minutes} mins</span>
                      </div>
                      <p className="mb-3 flex items-center gap-1.5 truncate text-xs text-slate-500 dark:text-slate-400"><Check size={13} className="shrink-0 text-emerald-600 dark:text-emerald-400" />{exam.department}</p>
                      <Link
                        href={`/exam-practice/${exam.id}`}
                        className="flex h-11 items-center justify-between rounded-xl bg-[#071b2b] px-4 text-sm font-semibold text-white transition duration-200 hover:bg-cyan-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-600 dark:bg-cyan-400 dark:text-slate-950 dark:hover:bg-cyan-300"
                      >
                        Start practice
                        <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
                      </Link>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </div>
      </section>
    </main>
  )
}
