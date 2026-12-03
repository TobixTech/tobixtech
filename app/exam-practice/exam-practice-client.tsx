"use client"

import { examReading } from "@/lib/cbt/exam-reading"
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
  ChevronDown,
  FileQuestion,
  GraduationCap,
  ListChecks,
  RotateCcw,
  Search,
  SearchX,
  Snowflake,
  X,
} from "lucide-react"
import type { PracticeExam } from "@/lib/exam-practice"
import { StudentProfileControl } from "@/components/student-profile-control"
import { ExamShareButton } from "@/components/exam-share-button"
import { getSavedExams, toggleSavedExam } from "@/lib/cbt/legacy-library"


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
    document.addEventListener("pointerdown", onPointerDown)
    return () => {
      document.removeEventListener("pointerdown", onPointerDown)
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

const PAGE_SIZE = 12
const compactCode = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "")
 
export default function ExamPracticeClient({ initialExams, departmentOptions = [] }: { initialExams: PracticeExam[]; departmentOptions?: string[] }) {
  const [school, setSchool] = useState("")
  const [department, setDepartment] = useState("")
  const [level, setLevel] = useState("")
  const [semester, setSemester] = useState("")
  const [search, setSearch] = useState("")
  const [limit, setLimit] = useState(PAGE_SIZE)
  const schools = useMemo(() => [...new Set(initialExams.map(exam => exam.school).filter(Boolean))].sort(), [initialExams])
  const params = new URLSearchParams()
  if (school) params.set("school", school)
  if (department) params.set("department", department)
  if (level) params.set("level", level)
  const { data: exams = [], error, isLoading, mutate } = useSWR<PracticeExam[]>(`/api/exam-practice?${params}`, fetchExams, {
    fallbackData: school || department || level ? undefined : initialExams,
  })
  const loading = isLoading && exams.length === 0
  const departments = useMemo(() => [...new Set([...departmentOptions, ...exams.map(exam => exam.department).filter(Boolean)])].sort((a, b) => a.localeCompare(b)), [departmentOptions, exams])
  const levels = useMemo(() => [...new Set([...initialExams, ...exams].map(exam => exam.level).filter(Boolean))].sort(), [initialExams, exams])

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
    const words = search.toLowerCase().trim().split(/\s+/).filter(Boolean)
    const code = compactCode(search)
    return exams.filter(exam => {
      if (semester && exam.semester !== semester) return false
      const text = `${exam.course_code ?? ""} ${exam.subject} ${exam.title} ${exam.department} ${exam.school} ${exam.level}`.toLowerCase()
      return (code && [exam.course_code, exam.subject].some(value => value && compactCode(value) === code)) || words.every(word => text.includes(word))
    }).sort((a, b) => Number(a.is_frozen) - Number(b.is_frozen) || (a.course_code ?? a.subject).localeCompare(b.course_code ?? b.subject) || a.title.localeCompare(b.title))
  }, [exams, search, semester])
  const shownExams = filteredExams.slice(0, limit)
  const frozenCount = filteredExams.filter(exam => exam.is_frozen).length
  const hasFilters = Boolean(school || department || level || search || semester)
  const resetFilters = () => { setSchool(""); setDepartment(""); setLevel(""); setSearch(""); setSemester(""); setLimit(PAGE_SIZE) }
  const changeSchool = (value: string) => { setSchool(value); setDepartment(""); setLevel(""); setLimit(PAGE_SIZE) }
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#f5f7f4] px-4 pb-24 pt-28 text-slate-900 transition-colors dark:bg-[#080e16] dark:text-slate-100 sm:px-6 sm:pt-32">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[680px] bg-[radial-gradient(ellipse_65%_58%_at_4%_0%,rgba(6,182,212,0.12),transparent_70%)] dark:bg-[radial-gradient(ellipse_65%_58%_at_4%_0%,rgba(34,211,238,0.11),transparent_70%)]" />
      <section className="relative mx-auto max-w-7xl">
        <header id="cbt-pathways" className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-cyan-800 dark:text-cyan-300">CBT practice</p>
            <h1 className="mt-2 max-w-md text-3xl font-semibold tracking-tight sm:text-4xl">Exam practice</h1>
          </div>
          <StudentProfileControl />
        </header>
        <div id="exam-library" className="mt-5 scroll-mt-24">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_12px_40px_-28px_rgba(15,23,42,0.25)] dark:border-slate-800 dark:bg-slate-900/80 sm:p-5">
            <div className="grid gap-1">
              <div className="min-w-0">
                <label htmlFor="course-search" className="mb-2 block text-xs font-semibold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">Find a course</label>
                <span className="relative block">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <input
                    value={search}
                    onChange={event => { setSearch(event.target.value); setLimit(PAGE_SIZE) }}
                    id="course-search"
                    placeholder="Search MTH 101 or a title"
                    className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 pl-11 pr-10 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-cyan-400 focus:border-cyan-500 focus:bg-white focus:ring-4 focus:ring-cyan-500/10 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-950"
                  />
                  {search && (
                    <button type="button" onClick={() => { setSearch(""); setLimit(PAGE_SIZE); document.getElementById("course-search")?.focus() }} aria-label="Clear search" className="absolute right-2.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-200 dark:text-slate-400 dark:hover:bg-slate-800">
                      <X size={16} />
                    </button>
                  )}
                </span>
              </div>
              <details className="group min-w-0 sm:col-span-full">
                <summary className="mt-2 flex min-h-12 cursor-pointer list-none items-center gap-2 rounded-xl border border-cyan-500/25 bg-cyan-500/5 px-3 py-2 text-sm font-semibold text-cyan-900 hover:bg-cyan-500/10 focus-visible:outline-2 focus-visible:outline-cyan-500 dark:text-cyan-100 [&::-webkit-details-marker]:hidden">
                  <GraduationCap aria-hidden="true" size={18} className="shrink-0"/>
                  <span className="flex-1">Filter by course details{department ? ` · ${department}` : ""}</span>
                  <ChevronDown aria-hidden="true" size={16} className="shrink-0 motion-safe:transition-transform group-open:rotate-180"/>
                </summary>
                <div className="grid gap-4 py-3 sm:grid-cols-2 lg:grid-cols-4">
              <FilterSelect label="School" value={school} onChange={changeSchool} allLabel="All schools" options={schools} />
              <FilterSelect label="Department" value={department} onChange={value => { setDepartment(value); setLimit(PAGE_SIZE) }} allLabel="All departments" options={departments} />
              <FilterSelect label="Level" value={level} onChange={value => { setLevel(value); setLimit(PAGE_SIZE) }} allLabel="All levels" options={levels} />
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">Semester<select aria-label="Semester" value={semester} onChange={e => { setSemester(e.target.value); setLimit(PAGE_SIZE) }} className="mt-2 h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium normal-case text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"><option value="">All semesters</option><option value="first">First semester</option><option value="second">Second semester</option></select></label>
                </div>
              </details>
            </div>
            <div className="mt-4 flex min-h-8 flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
              <p aria-live="polite" className="text-sm text-slate-600 dark:text-slate-400">
                {loading ? "Loading practice exams…" : error ? "We couldn’t refresh the exam library." : (
                  <><span className="font-semibold tabular-nums text-slate-900 dark:text-white">{filteredExams.length - frozenCount}</span> ready to practice{frozenCount > 0 && <> · <span className="font-semibold tabular-nums">{frozenCount}</span> semester-frozen</>}</>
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

          <nav aria-label="Practice shortcuts" className="my-2 flex flex-wrap items-center gap-x-5 gap-y-1">
            <Link href="/exam-practice/attempts" className="inline-flex min-h-11 items-center gap-1.5 rounded-sm text-sm font-semibold text-blue-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 dark:text-sky-300"><Clock3 aria-hidden="true" size={16}/>Resume practice</Link>
            <Link href="/exam-practice/bookmarks" className="inline-flex min-h-11 items-center gap-1.5 rounded-sm text-sm font-semibold text-blue-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 dark:text-sky-300"><Bookmark aria-hidden="true" size={16}/>Saved questions</Link>
          </nav>
          <p className="my-3 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-sm leading-5 text-slate-700 dark:border-sky-900 dark:bg-sky-950/40 dark:text-slate-200">
            <strong className="font-semibold text-sky-900 dark:text-sky-200">Practice vs. past papers:</strong>{" "}
            Exam-style sets are for revision. Verified past papers identify the original paper and its source.
          </p>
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
            <div aria-busy="true" className="mt-6 grid gap-4 md:grid-cols-2">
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
            <>
              <h2 className="mt-4 text-sm font-semibold text-slate-800 dark:text-slate-200">Practice sets</h2>
              <div className="mt-3 grid items-start gap-3 md:grid-cols-2">
              {shownExams.map((exam, index) => {
                const saved = savedExamIds.includes(exam.id)
                const reading = examReading[exam.id]
                return (
                  <Fragment key={exam.id}>
                    <article className="flex min-w-0 flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
                      <div className="flex min-w-0 items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-xs font-bold tracking-wide text-blue-700 dark:text-sky-300">{exam.course_code || exam.subject}</p>
                          <h3 className="mt-1 break-words text-base font-semibold leading-snug text-slate-950 dark:text-slate-50 sm:text-lg">
                            <Link href={`/exam-practice/exams/${exam.id}`} prefetch={false} className="rounded-sm hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500">{exam.title}</Link>
                          </h3>
                        </div>
                        <button type="button" onClick={() => toggleExam(exam)} aria-pressed={saved}
                          aria-label={saved ? `Remove ${exam.title} from saved exams` : `Save ${exam.title} for later`}
                          title={saved ? "Saved on this device" : "Save exam for later"}
                          className={`flex size-11 shrink-0 items-center justify-center rounded-xl border transition hover:border-blue-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 ${saved ? "border-blue-500 bg-blue-50 text-blue-800 dark:bg-blue-950 dark:text-sky-200" : "border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300"}`}>
                          {saved ? <BookmarkCheck aria-hidden="true" size={18} /> : <Bookmark aria-hidden="true" size={18} />}
                        </button>
                      </div>
                      <p className="break-words text-xs leading-5 text-slate-600 dark:text-slate-300">
                        {exam.department} · {exam.level} · {exam.semester === "second" ? "Second semester" : "First semester"}
                      </p>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium text-slate-600 dark:text-slate-300">
                        <span className="inline-flex items-center gap-1.5"><ListChecks aria-hidden="true" size={14} />{exam.total_questions} questions</span>
                        <span className="inline-flex items-center gap-1.5"><Clock3 aria-hidden="true" size={14} />{exam.duration_minutes} min</span>
                        {exam.is_frozen && <span className="inline-flex items-center gap-1.5 font-semibold"><Snowflake aria-hidden="true" size={14} /> Frozen for semester</span>}
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-1 border-t border-slate-100 pt-2 dark:border-slate-800">
                        {reading?.length ? (
                          <Link href={reading.length === 1 ? `${reading[0]}?exam=${encodeURIComponent(exam.id)}` : `/study-resources?exam=${encodeURIComponent(exam.id)}`}
                            prefetch={false} className="inline-flex min-h-11 items-center gap-1.5 rounded-sm text-sm font-semibold text-blue-800 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 dark:text-sky-300">
                            <BookOpen aria-hidden="true" size={16} /> Study these topics
                          </Link>
                        ) : <span />}
                        <ExamShareButton examId={exam.id} title={exam.title} compact />
                      </div>
                      <Link href={exam.is_frozen ? `/exam-practice/exams/${exam.id}` : `/exam-practice/${exam.id}`} prefetch={false}
                        aria-label={`${exam.is_frozen ? "View exam details" : "Start practice"}: ${exam.title}`}
                        className={`flex min-h-12 w-full items-center justify-between gap-2 rounded-xl px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 ${exam.is_frozen ? "border border-slate-300 text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-800" : "bg-blue-700 text-white hover:bg-blue-800 dark:bg-sky-300 dark:text-slate-950 dark:hover:bg-sky-200"}`}>
                        {exam.is_frozen ? "View exam details" : "Start practice"}
                        <ArrowRight aria-hidden="true" size={17} />
                      </Link>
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
                    return <div className={`min-w-0 self-stretch ${wide ? "md:col-span-2" : ""}`} aria-label="Sponsored recommendation">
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
              {shownExams.length < filteredExams.length && (
                <div className="mt-5 flex flex-col items-center gap-2">
                  <button type="button" onClick={() => setLimit(current => current + PAGE_SIZE)}
                    className="min-h-12 rounded-xl border border-blue-300 bg-white px-5 text-sm font-semibold text-blue-900 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 dark:border-sky-800 dark:bg-slate-900 dark:text-sky-200 dark:hover:bg-sky-950">
                    Show more exams
                  </button>
                  <p aria-live="polite" className="text-xs text-slate-600 dark:text-slate-300">{shownExams.length} of {filteredExams.length} exams shown</p>
                </div>
              )}
            </>
          )}
        </div>
        <nav aria-label="More study tools" className="mt-8 flex flex-wrap gap-4 border-t pt-4">
          <Link className="study-action" href="/study-resources/revision">Smart revision</Link>
          <Link className="study-action" href="/review-support">Review &amp; support</Link>
        </nav>
      </section>
    </main>
  )
}
