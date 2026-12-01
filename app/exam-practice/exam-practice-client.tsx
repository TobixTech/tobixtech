"use client"

import { Fragment, useEffect, useMemo, useRef, useState } from "react"
import { AdSlot } from "@/components/ads/ad-slot"
import Link from "next/link"
import useSWR from "swr"
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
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
  Snowflake,
  X,
} from "lucide-react"
import type { PracticeExam } from "@/lib/exam-practice"
import { StudentProfileControl } from "@/components/student-profile-control"
import { ExamShareButton } from "@/components/exam-share-button"
import { getSavedExams, toggleSavedExam } from "@/lib/cbt/legacy-library"
import { StudyHero } from "./study-hero"
import { CoursePathways } from "./course-pathways"
import type { CoursePathway } from "@/lib/cbt/course-directory"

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
  const [query, setQuery] = useState("")
  const id = `exam-filter-${label.toLowerCase().replace(/\s+/g, "-")}`
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const allItems = [{ value: "", text: allLabel }, ...options.map(option => ({ value: option, text: option }))]
  const selected = allItems.find(item => item.value === value) ?? allItems[0]
  const items = query.trim()
    ? allItems.filter(item => item.value && item.text.toLowerCase().includes(query.trim().toLowerCase()))
    : allItems

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false)
    }
    const onScroll = (event: Event) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener("pointerdown", onPointerDown)
    document.addEventListener("scroll", onScroll, true)
    return () => {
      document.removeEventListener("pointerdown", onPointerDown)
      document.removeEventListener("scroll", onScroll, true)
    }
  }, [open])

  const toggle = () => {
    setQuery("")
    setActive(Math.max(0, allItems.findIndex(item => item.value === value)))
    setOpen(current => !current)
  }
  const choose = (next: string) => {
    onChange(next)
    setOpen(false)
    setQuery("")
    buttonRef.current?.focus()
  }
  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      if (!open) return
      event.preventDefault()
      setOpen(false)
      buttonRef.current?.focus()
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault()
      if (!open) {
        setOpen(true)
        setQuery("")
        setActive(Math.max(0, allItems.findIndex(item => item.value === value)))
      } else if (items.length) {
        setActive(current => (current + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length)
      }
    } else if (event.key === "Enter" && open && items[active]) {
      event.preventDefault()
      choose(items[active].value)
    }
  }

  return (
    <div ref={rootRef} className={`relative min-w-0 ${open ? "z-40" : ""}`} onKeyDown={onKeyDown}>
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
        aria-activedescendant={open && items[active] ? `${id}-option-${active}` : undefined}
        onClick={toggle}
        className={`flex h-12 w-full items-center justify-between rounded-xl border bg-white pl-4 pr-3.5 text-left text-sm outline-none transition hover:border-cyan-400 focus-visible:ring-2 focus-visible:ring-cyan-400/20 dark:bg-slate-900 ${open ? "border-cyan-500 ring-2 ring-cyan-500/15 dark:border-cyan-400" : "border-slate-200 dark:border-slate-700"}`}
      >
        <span className={`truncate ${value ? "font-medium text-slate-800 dark:text-slate-100" : "text-slate-500 dark:text-slate-400"}`}>{selected.text}</span>
        <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className={`ml-2 h-4 w-4 shrink-0 transition-transform duration-200 ${open ? "rotate-180 text-cyan-500 dark:text-cyan-300" : "text-slate-400"}`}>
          <path d="m5 7.5 5 5 5-5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <div className="absolute left-0 top-full z-40 mt-2 w-full min-w-[220px] max-w-[min(24rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-cyan-300/50 bg-white p-2 shadow-[0_20px_50px_-18px_rgba(15,23,42,0.35)] dark:border-slate-700 dark:bg-slate-900">
          {options.length > 8 && (
            <div className="mb-2 px-1">
              <input
                type="search"
                value={query}
                onChange={event => { setQuery(event.target.value); setActive(0) }}
                placeholder={`Search ${label.toLowerCase()}...`}
                aria-label={`Search ${label.toLowerCase()}`}
                className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-cyan-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          )}
          <div role="listbox" id={`${id}-listbox`} aria-label={label}
            className="max-h-[min(17rem,43dvh)] space-y-0.5 overflow-y-auto overscroll-contain rounded-lg">
            {items.length ? items.map((item, index) => {
              const isSelected = item.value === value
              return <button
                key={item.value || "all"}
                id={`${id}-option-${index}`}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => choose(item.value)}
                onMouseEnter={() => setActive(index)}
                className={`flex min-h-10 w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors ${index === active ? "bg-cyan-50 text-cyan-900 dark:bg-cyan-400/10 dark:text-cyan-200" : "text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"} ${isSelected ? "font-semibold" : ""}`}
              >
                <span className="min-w-0 truncate">{item.text}</span>
                {isSelected && <Check size={15} className="shrink-0 text-cyan-700 dark:text-cyan-300" />}
              </button>
            }) : <p className="px-3 py-4 text-sm text-slate-500 dark:text-slate-400">No matching options</p>}
          </div>
          {options.length > 8 && <p className="px-2 pt-2 text-[11px] text-slate-500 dark:text-slate-400">{items.length} matching options · scroll to see more</p>}
        </div>
      )}
    </div>
  )
}

const cardAccents = [
  { border: "group-hover:border-cyan-300 dark:group-hover:border-cyan-500/60", icon: "bg-cyan-50 text-cyan-700 dark:bg-cyan-400/10 dark:text-cyan-300", bar: "from-cyan-400 to-sky-300" },
  { border: "group-hover:border-sky-300 dark:group-hover:border-sky-500/60", icon: "bg-sky-50 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300", bar: "from-sky-400 to-cyan-300" },
  { border: "group-hover:border-cyan-300 dark:group-hover:border-cyan-500/60", icon: "bg-cyan-50 text-cyan-700 dark:bg-cyan-400/10 dark:text-cyan-300", bar: "from-cyan-300 to-blue-300" },
  { border: "group-hover:border-sky-300 dark:group-hover:border-sky-500/60", icon: "bg-sky-50 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300", bar: "from-sky-400 to-cyan-300" },
]

export default function ExamPracticeClient({ initialExams, departmentOptions = [], courses = [] }: { initialExams: PracticeExam[]; departmentOptions?: string[]; courses?: CoursePathway[] }) {
  const [school, setSchool] = useState("")
  const [department, setDepartment] = useState("")
  const [level, setLevel] = useState("")
  const [semester, setSemester] = useState("")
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

  const [savedExamIds, setSavedExamIds] = useState<string[]>([])
  useEffect(() => {
    const sync=()=>setSavedExamIds(getSavedExams().map(exam=>exam.id))
    sync()
    window.addEventListener("storage",sync)
    window.addEventListener("tobix-study-saved",sync)
    return ()=>{window.removeEventListener("storage",sync);window.removeEventListener("tobix-study-saved",sync)}
  }, [])
  const toggleExam=(exam:PracticeExam)=>{
    toggleSavedExam({
      id:exam.id,title:exam.title,subject:exam.subject,department:exam.department,
      level:exam.level,questionCount:exam.total_questions,durationMinutes:exam.duration_minutes,
    })
    setSavedExamIds(getSavedExams().map(item=>item.id))
  }

  const filteredExams = useMemo(() => {
    const query = search.trim().toLowerCase()
    return exams.filter(exam =>
      (!semester || exam.semester === semester) &&
      `${exam.title} ${exam.school} ${exam.subject} ${exam.department} ${exam.level}`.toLowerCase().includes(query)
    ).sort((a,b)=>Number(a.is_frozen)-Number(b.is_frozen)||a.subject.localeCompare(b.subject)||a.title.localeCompare(b.title))
  }, [exams, search, semester])

  const hasFilters = Boolean(school || department || level || search || semester)
  const resetFilters = () => { setSchool(""); setDepartment(""); setLevel(""); setSearch(""); setSemester("") }
  const changeSchool = (value: string) => { setSchool(value); setDepartment(""); setLevel("") }
  const subjectCount = new Set(exams.map(exam => exam.subject)).size
  const departmentCount = new Set(exams.map(exam => exam.department)).size
  const totalQuestions = exams.reduce((total, exam) => total + exam.total_questions, 0)

  return (
    <main className="relative min-h-screen overflow-hidden bg-[#f5f7f4] px-4 pb-24 pt-28 text-slate-900 transition-colors dark:bg-[#080e16] dark:text-slate-100 sm:px-6 sm:pt-32">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[680px] bg-[radial-gradient(ellipse_65%_58%_at_4%_0%,rgba(6,182,212,0.12),transparent_70%)] dark:bg-[radial-gradient(ellipse_65%_58%_at_4%_0%,rgba(34,211,238,0.11),transparent_70%)]" />
      <section className="relative mx-auto max-w-7xl">
        <div className="relative z-20 mb-4 flex justify-end">
          <StudentProfileControl />
        </div>
        <StudyHero
          examCount={exams.length}
          questionCount={totalQuestions}
          subjectCount={subjectCount}
          departmentCount={departmentCount}
          featured={exams.find(exam => !exam.is_frozen && exam.total_questions > 0) ?? null}
          loading={loading}
        />
        <Link href="/study-resources/revision" className="mt-5 flex min-h-20 items-center justify-between gap-3 rounded-2xl border border-cyan-500/30 bg-cyan-500/10 p-4 transition hover:border-cyan-400">
          <span><span className="block text-base font-bold">Smart Revision in Study Resources</span><span className="mt-1 block text-xs text-slate-600 dark:text-slate-300">Review missed questions and return to learning materials.</span></span>
          <ArrowRight size={20} className="shrink-0 text-cyan-500"/>
        </Link>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <Link href="/exam-practice/attempts" className="study-entrance group flex min-h-16 items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_10px_30px_-22px_rgba(8,48,64,.4)] transition hover:-translate-y-1 hover:border-cyan-300 dark:border-slate-800 dark:bg-slate-900">
            <span className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700 dark:bg-cyan-400/10 dark:text-cyan-300"><Clock3 size={20}/></span><span><strong className="block text-sm">Continue studying</strong><span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">Resume your recent CBT attempts</span></span></span>
            <ArrowRight size={18} className="text-cyan-700 transition-transform group-hover:translate-x-1 dark:text-cyan-300"/>
          </Link>
          <Link href="/exam-practice/bookmarks" className="study-entrance group flex min-h-16 items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-[0_10px_30px_-22px_rgba(8,48,64,.4)] transition hover:-translate-y-1 hover:border-cyan-300 dark:border-slate-800 dark:bg-slate-900">
            <span className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300"><BookOpen size={20}/></span><span><strong className="block text-sm">Your saved questions</strong><span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">Revisit questions worth practising</span></span></span>
            <ArrowRight size={18} className="text-cyan-700 transition-transform group-hover:translate-x-1 dark:text-cyan-300"/>
          </Link>
        </div>

        <div className="mt-5 rounded-2xl border border-cyan-300/20 bg-[#082b3e] px-3.5 py-4 sm:px-5 sm:py-5 text-white sm:flex sm:items-center sm:justify-between sm:gap-5"><div><p className="text-sm font-bold">Help us improve Exam Practice</p><p className="mt-1 text-xs leading-6 text-slate-300">Rate the CBT system, report a wrong answer, share ideas or contribute study materials.</p></div><Link href="/review-support" className="mt-4 inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-cyan-400 px-4 text-sm font-bold text-slate-950 transition hover:bg-cyan-300 sm:mt-0 sm:w-auto">Review & Support <ArrowRight size={16}/></Link></div>
        <CoursePathways courses={courses} />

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

          <div className="mb-5 flex flex-wrap items-center gap-2" aria-label="Quick subject filters">
            <span className="mr-1 text-xs font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">Quick picks</span>
            {[...new Set(initialExams.map(exam => exam.subject).filter(Boolean))].slice(0, 5).map(subject => (
              <button key={subject} type="button" onClick={() => {setSearch(subject);document.getElementById("exam-library")?.scrollIntoView({behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"})}}
                className={`min-h-10 rounded-full border px-3.5 text-xs font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-500 ${search===subject?"border-cyan-700 bg-cyan-700 text-white dark:border-cyan-400 dark:bg-cyan-400 dark:text-slate-950":"border-slate-200 bg-white text-slate-600 hover:border-cyan-400 hover:text-cyan-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"}`}>
                {subject}
              </button>
            ))}
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_12px_40px_-28px_rgba(15,23,42,0.25)] dark:border-slate-800 dark:bg-slate-900/80 sm:p-5">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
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
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Semester<select aria-label="Semester" value={semester} onChange={e => setSemester(e.target.value)} className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium normal-case text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"><option value="">All semesters</option><option value="first">First semester</option><option value="second">Second semester</option></select></label>
            </div>
            <div className="mt-4 flex min-h-8 flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
              <p aria-live="polite" className="text-sm text-slate-600 dark:text-slate-400">
                {loading ? "Loading practice exams…" : error ? "We couldn’t refresh the exam library." : (
                  <><span className="font-semibold tabular-nums text-slate-900 dark:text-white">{filteredExams.filter(exam=>!exam.is_frozen).length}</span> ready to practice · <span className="font-semibold tabular-nums">{filteredExams.filter(exam=>exam.is_frozen).length}</span> semester-frozen</>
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
                <div key={index} className="h-[245px] animate-pulse sm:h-[310px] rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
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
                  <Fragment key={exam.id}>
                  <article className={`study-course-card group relative flex min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-3.5 sm:min-h-[310px] sm:p-5 shadow-[0_10px_32px_-24px_rgba(15,23,42,0.3)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_22px_44px_-24px_rgba(15,23,42,0.25)] dark:border-slate-800 dark:bg-slate-900 ${exam.is_frozen ? "opacity-75 grayscale-[.2] dark:border-cyan-900/50" : accent.border}`}>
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
                    <h3 className="mt-2 line-clamp-2 text-lg font-semibold leading-snug tracking-tight text-slate-900 dark:text-white"><Link href={`/exam-practice/exams/${exam.id}`} className="hover:underline">{exam.title}</Link></h3>
                    <span className="mt-2 flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">{exam.semester === "second" ? "Second" : "First"} semester {exam.is_frozen && <span className="inline-flex items-center gap-1 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2 py-1 font-bold text-cyan-700 dark:text-cyan-300"><Snowflake size={12} /> Archived until reopened</span>}</span>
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
                      <div className="mb-3 flex items-center justify-between"><span className="text-xs font-medium text-slate-500 dark:text-slate-400">Share this test with friends</span><ExamShareButton examId={exam.id} title={exam.title} compact /></div>
                      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                        <Link
                          href={exam.is_frozen ? `/exam-practice/exams/${exam.id}` : `/exam-practice/${exam.id}`}
                          className="flex min-h-12 items-center justify-between rounded-xl bg-[#071b2b] px-4 text-sm font-semibold text-white transition duration-200 hover:bg-cyan-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-600 dark:bg-cyan-400 dark:text-slate-950 dark:hover:bg-cyan-300"
                        >
                          {exam.is_frozen ? <><Snowflake size={17} className="text-cyan-200" /> Frozen for semester</> : "Start practice"}
                          <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
                        </Link>
                        <button type="button" onClick={()=>toggleExam(exam)}
                          aria-pressed={savedExamIds.includes(exam.id)}
                          aria-label={savedExamIds.includes(exam.id)?`Remove ${exam.title} from saved exams`:`Save ${exam.title} for later`}
                          title={savedExamIds.includes(exam.id)?"Saved on this device":"Save exam for later"}
                          className={`flex min-h-12 min-w-12 items-center justify-center gap-2 rounded-xl border px-3 text-xs font-bold transition ${savedExamIds.includes(exam.id)?"border-cyan-500 bg-cyan-50 text-cyan-800 dark:bg-cyan-400/10 dark:text-cyan-200":"border-slate-200 text-slate-600 hover:border-cyan-400 hover:text-cyan-700 dark:border-slate-700 dark:text-slate-300"}`}>
                          {savedExamIds.includes(exam.id)?<BookmarkCheck size={19}/>:<Bookmark size={19}/>}
                          <span className="hidden sm:inline">{savedExamIds.includes(exam.id)?"Saved":"Save"}</span>
                        </button>
                      </div>
                    </div>
                  </article>
                  {((index + 1) % 3 === 0 || index === filteredExams.length - 1) && (() => {
                    // Insert a sponsored card after roughly three exam cards.
                    // Use each approved external publisher unit once per page,
                    // then alternate in our own/direct-sponsored campaigns.
                    const block = Math.floor(index / 3)
                    // 3 external sponsored positions then 1 house/direct promotion.
                    // Never replay the same publisher code on one catalogue page.
                    // Four independently approved network units are available here;
                    // remaining breaks are eligible for house/direct promotions.
                    const externalSlot = block === 0 ? "exam_catalog" :
                      block === 1 ? "exam_catalog_secondary" :
                      block === 2 ? "exam_catalog_vertical" :
                      block === 4 ? "exam_catalog_wide" : null
                    const wide = externalSlot === "exam_catalog_wide"
                    return <div className={`min-w-0 self-stretch ${wide ? "md:col-span-2 lg:col-span-3" : ""}`} aria-label="Sponsored recommendation">
                      {wide ? <>
                        <div className="hidden min-w-0 md:block"><AdSlot slot="exam_catalog_wide" adIndex={block}
                          dismissKey={`exam-catalog-wide-v5-${index}`} /></div>
                        <div className="md:hidden"><AdSlot slot="exam_catalog_secondary" adIndex={block}
                          source="internal" dismissKey={`exam-catalog-house-mobile-v5-${index}`} /></div>
                      </> : <AdSlot slot={externalSlot ?? "exam_catalog_secondary"} adIndex={block}
                        source={externalSlot ? "auto" : "internal"}
                        dismissKey={`exam-catalog-sponsored-v5-${index}`} />}
                    </div>
                  })()}
                  </Fragment>
                )
              })}
            </div>
          )}
        </div>
      </section>
    </main>
  )
}
