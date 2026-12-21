"use client"

import { fuoyeCourseSlug, isFuoyeSchool } from "@/lib/cbt/fuoye-code"
import { examReading } from "@/lib/cbt/exam-reading"
import { Fragment, useEffect, useMemo, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import {
  ArrowUpRight,
  BookOpen,
  BookOpenCheck,
  Brain,
  ClipboardCheck,
  ChartNoAxesColumn,
  Check,
  ChevronDown,
  FileQuestion,
  FileText,
  GraduationCap,
  LibraryBig,
  PlayCircle,
  RotateCcw,
  Search,
  SearchX,
} from "lucide-react"
import type { StudentResource } from "@/lib/student-resources"
import { getDeviceId, getLocalEmail } from "@/lib/user-profile"
import { StudentProfileControl } from "@/components/student-profile-control"
import { StudyResourceAd } from "@/components/ads/study-resource-ad"

function FilterDropdown({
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
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const id = `resource-filter-${label.toLowerCase().replace(/\s+/g, "-")}`
  const items = [{ value: allLabel, text: allLabel }, ...options.map(option => ({ value: option, text: option }))]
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
    if (event.key === "Escape" && open) {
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
    <div ref={rootRef} className="relative" onKeyDown={onKeyDown}>
      <span className="mb-2 block text-xs font-medium text-slate-600 dark:text-slate-400">{label}</span>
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
        className={`flex h-11 w-full items-center justify-between rounded-lg border bg-white px-3 text-left text-sm outline-none transition hover:border-cyan-400 focus-visible:ring-2 focus-visible:ring-cyan-400/20 dark:bg-slate-900 ${open ? "border-cyan-500 ring-2 ring-cyan-500/15 dark:border-cyan-400" : "border-slate-200 dark:border-slate-700"}`}
      >
        <span className={`truncate ${value !== allLabel ? "font-medium text-slate-800 dark:text-slate-100" : "text-slate-500 dark:text-slate-400"}`}>{selected.text}</span>
        <ChevronDown size={16} className={`ml-2 shrink-0 transition-transform duration-300 ${open ? "rotate-180 text-cyan-500 dark:text-cyan-300" : "text-slate-400"}`} />
      </button>
      <div
        id={`${id}-listbox`}
        role="listbox"
        aria-label={label}
        aria-hidden={!open}
        className={`absolute left-0 top-full z-30 mt-3 w-full min-w-[220px] origin-top-left rounded-xl border border-cyan-400/25 bg-white p-1.5 shadow-[0_18px_40px_-14px_rgba(15,23,42,0.28),0_0_24px_-8px_rgba(34,211,238,0.3)] transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] dark:bg-slate-900 dark:shadow-[0_20px_42px_-14px_rgba(0,0,0,0.72),0_0_26px_-8px_rgba(34,211,238,0.3)] ${open ? "translate-y-0 scale-100 opacity-100" : "pointer-events-none -translate-y-3 scale-75 opacity-0"}`}
      >
        <span aria-hidden="true" className="absolute -top-[7px] left-5 h-3.5 w-3.5 rotate-45 rounded-sm border-l border-t border-cyan-400/25 bg-white dark:bg-slate-900" />
        {items.map((item, index) => {
          const isSelected = item.value === value
          return (
            <button
              key={item.value}
              id={`${id}-option-${index}`}
              type="button"
              role="option"
              aria-selected={isSelected}
              tabIndex={-1}
              onClick={() => choose(item.value)}
              onMouseEnter={() => setActive(index)}
              style={{ transitionDelay: open ? `${index * 35 + 60}ms` : "0ms" }}
              className={`relative flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm transition-[opacity,transform,background-color,color] duration-300 ${open ? "translate-y-0 opacity-100" : "-translate-y-2 opacity-0"} ${index === active ? "bg-cyan-50 text-cyan-800 dark:bg-cyan-400/10 dark:text-cyan-200" : "text-slate-600 dark:text-slate-300"} ${isSelected ? "font-semibold text-cyan-700 dark:text-cyan-300" : ""}`}
            >
              <span className="truncate">{item.text}</span>
              {isSelected && <Check size={15} className="ml-2 shrink-0 text-cyan-600 dark:text-cyan-300" />}
            </button>
          )
        })}
      </div>
    </div>
  )
}

function ResourceIcon({ fileType }: { fileType: string }) {
  if (fileType === "video") return <PlayCircle size={19} />
  if (fileType === "past_question") return <FileQuestion size={19} />
  if (fileType === "study_guide") return <BookOpenCheck size={19} />
  return <FileText size={19} />
}

function readerHref(url: string, examId: string) {
  const path = url.replace(/^https:\/\/tobixfuoye\.com\.ng(?=\/)/, "")
  const chapters = examReading[examId]
  if (!path.startsWith("/study-resources/guides/")) return url
  return Array.isArray(chapters) && chapters.includes(path) ? `${path}?exam=${encodeURIComponent(examId)}` : path
}

export default function StudyResourcesClient({
  resources,
  departmentOptions = [],
  practiceCourses = [],
  loadError,
}: {
  resources: StudentResource[]
  departmentOptions?: string[]
  practiceCourses?: { code: string; slug: string }[]
  loadError?: string
}) {
  const router = useRouter()
  const [examId, setExamId] = useState("")
  useEffect(() => { setExamId(new URLSearchParams(window.location.search).get("exam") ?? "") }, [])
  const [search, setSearch] = useState("")
  useEffect(() => { const course = new URLSearchParams(location.search).get("course"); if (course && /^[A-Z]{2,8}[0-9]{2,4}$/.test(course)) setSearch(course.replace(/([A-Z])([0-9])/, "$1 $2")) }, [])
  const [school, setSchool] = useState("All schools")
  const [category, setCategory] = useState("All resources")
  const [department, setDepartment] = useState("All departments")
  const [level, setLevel] = useState("All levels")

  const available = useMemo(() => new Set(practiceCourses.map(course => course.slug)), [practiceCourses])
  function practiceLink(resource: StudentResource) {
    if (!resource.course_code || !isFuoyeSchool(resource.school)) return null
    const slug = fuoyeCourseSlug(resource.course_code)
    if (!slug || !available.has(slug)) return null
    return <Link className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-cyan-800 hover:underline dark:text-cyan-200" prefetch={false} href={`/exam-practice/course/${slug}`}>
      <ClipboardCheck size={16}/>Practise {resource.course_code} CBT
    </Link>
  }

  const categories = useMemo(() => [...new Set(resources.map(resource => resource.category))].sort(), [resources])
  const schools = useMemo(() => [...new Set(resources.map(resource => resource.school).filter(Boolean))].sort(), [resources])
  const departments = useMemo(() => [...new Set([...departmentOptions, ...resources.map(resource => resource.department).filter(value => value !== "General")])].sort((a, b) => a.localeCompare(b)), [departmentOptions, resources])
  const levels = useMemo(() => [...new Set(resources.map(resource => resource.level).filter(value => value !== "All levels"))].sort(), [resources])
  const filteredResources = useMemo(() => {
    const query = search.trim().toLowerCase()
    return resources.filter(resource => {
      const matchesSchool = school === "All schools" || resource.school === school
      const matchesCategory = category === "All resources" || resource.category === category
      const matchesDepartment = department === "All departments" || resource.department === department || resource.department === "General"
      const matchesLevel = level === "All levels" || resource.level === level || resource.level === "All levels"
      const searchable = `${resource.title} ${resource.description ?? ""} ${resource.school} ${resource.course_code ?? ""} ${resource.category} ${resource.department} ${resource.level}`.toLowerCase()
      const chapters = examReading[examId]
      const matchesExam = !Array.isArray(chapters) || chapters.some(path => resource.resource_url === path || resource.resource_url === "https://tobixfuoye.com.ng" + path)
      return matchesExam && matchesSchool && matchesCategory && matchesDepartment && matchesLevel && (searchable.includes(query) || (/^[a-z]{2,8} ?[0-9]{2,4}$/.test(query) && searchable.replace(/[ -]/g,"").includes(query.replace(/ /g,""))))
    })
  }, [resources, search, school, category, department, level, examId])

  const hasFilters = Boolean(search.trim() || school !== "All schools" || category !== "All resources" || department !== "All departments" || level !== "All levels")
  const resetFilters = () => {
    setSearch("")
    setSchool("All schools")
    setCategory("All resources")
    setDepartment("All departments")
    setLevel("All levels")
  }
  const changeSchool = (value: string) => {
    setSchool(value)
    setDepartment("All departments")
    setLevel("All levels")
  }
  const trackResourceView = async (resourceId: string) => {
    const email = getLocalEmail()
    if (!email) return
    const response = await fetch(`/api/student-resources/${resourceId}/view`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ deviceId: getDeviceId(), email }),
    })
    if (!response.ok) {
      const result = await response.json().catch(() => null)
      console.error("[study-resources] failed to record resource activity", result?.error ?? response.statusText)
    }
  }

  return (
    <main className="min-h-screen bg-[#f5f7f4] px-4 pb-24 pt-28 text-slate-900 dark:bg-[#080e16] dark:text-slate-100 sm:px-6 sm:pt-32">
      <div className="mx-auto max-w-7xl">
        <div className="relative z-20 mb-4 flex justify-end">
          <StudentProfileControl />
        </div>
        <header className="mb-5"><h1 className="font-serif text-4xl font-semibold">Study library</h1><p className="mt-2">Find a course, choose a topic and read at your own pace.</p></header>
        <div className="grid gap-8 pt-8 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-12 lg:pt-10">
          <aside className="lg:sticky lg:top-28 lg:self-start">
            <div className="flex items-center justify-between lg:block">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">Find something</p>
                <h2 className="mt-1 text-lg font-semibold">Find reading material</h2>
              </div>
              {hasFilters && (
                <button type="button" onClick={resetFilters} className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-800 hover:text-cyan-600 dark:text-cyan-300 dark:hover:text-cyan-200 lg:mt-4">
                  <RotateCcw size={13} />
                  Reset
                </button>
              )}
            </div>

            <label className="mt-5 block">
              <span className="mb-2 block text-xs font-medium text-slate-600 dark:text-slate-400">Search by topic or course</span>
              <span className="relative block">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <input value={search} onChange={event => setSearch(event.target.value)} placeholder="e.g. CSC 201" className="h-11 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500" />
              </span>
            </label>

            <details className="mt-4"><summary className="cursor-pointer py-2 font-semibold">Filter materials</summary>
            <div className="mt-4">
              <FilterDropdown label="School" value={school} onChange={changeSchool} options={schools} allLabel="All schools" />
            </div>

            <div className="mt-4">
              <FilterDropdown label="Department" value={department} onChange={setDepartment} options={departments} allLabel="All departments" />
            </div>

            <div className="mt-4">
              <FilterDropdown label="Level" value={level} onChange={setLevel} options={levels} allLabel="All levels" />
            </div>

            <div className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-800">
              <p className="mb-3 text-xs font-medium text-slate-600 dark:text-slate-400">Resource type</p>
              <div className="flex flex-wrap gap-2 lg:flex-col lg:items-start">
                {["All resources", ...categories].map(value => (
                  <button key={value} type="button" onClick={() => setCategory(value)} aria-pressed={category === value} className={`rounded-md px-2.5 py-1.5 text-left text-xs transition ${category === value ? "bg-cyan-100 font-semibold text-cyan-900 dark:bg-cyan-400/15 dark:text-cyan-200" : "text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-900"}`}>
                    {value}
                  </button>
                ))}
              </div>
            </div>
            </details>
          </aside>

          <section aria-labelledby="resource-results-title" className="min-w-0">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">THE COLLECTION</p>
                <h2 id="resource-results-title" className="mt-1 text-xl font-semibold tracking-tight">{Array.isArray(examReading[examId]) ? "Reading for this exam" : "Study materials"}</h2>
              </div>
              <p aria-live="polite" className="text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {filteredResources.length} {filteredResources.length === 1 ? "item" : "items"}
              </p>
            </div>

            {loadError ? (
              <div role="alert" className="mt-6 border-l-2 border-rose-500 bg-rose-50 px-5 py-5 dark:bg-rose-950/25">
                <p className="text-sm font-semibold text-rose-800 dark:text-rose-200">The archive didn’t load</p>
                <p className="mt-1 text-sm text-rose-700 dark:text-rose-300">{loadError}</p>
                <button type="button" onClick={() => router.refresh()} className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-rose-800 underline underline-offset-4 dark:text-rose-200">
                  <RotateCcw size={14} />
                  Try again
                </button>
              </div>
            ) : filteredResources.length === 0 ? (
              <div className="mt-6 flex min-h-64 flex-col items-center justify-center border border-dashed border-slate-300 px-6 py-12 text-center dark:border-slate-700">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-cyan-50 text-cyan-700 dark:bg-cyan-400/10 dark:text-cyan-300">{hasFilters ? <SearchX size={21} /> : <BookOpen size={21} />}</span>
                <h3 className="mt-4 text-base font-semibold">{hasFilters ? "No matching materials" : "The archive is ready for its first resource"}</h3>
                <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500 dark:text-slate-400">
                  {hasFilters ? "Adjust your search or reset the filters to see more. Some departments may not have dedicated materials published yet." : "Published notes, guides, and past questions will appear here once added to the database."}
                </p>
                {hasFilters && <button type="button" onClick={resetFilters} className="mt-4 text-sm font-semibold text-cyan-800 underline underline-offset-4 dark:text-cyan-300">Clear all filters</button>}
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredResources.map((resource, index) => (
                  <Fragment key={resource.id}>
                  <article id={`study-resource-${resource.id}`} className="group grid gap-4 py-5 transition-colors sm:grid-cols-[44px_minmax(0,1fr)_auto] sm:items-center sm:gap-5">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-50 text-cyan-800 dark:bg-cyan-400/10 dark:text-cyan-300"><ResourceIcon fileType={resource.file_type} /></span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        {resource.course_code && <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-cyan-800 dark:text-cyan-300">{resource.course_code}</span>}
                        <span className="text-[11px] text-slate-400">{resource.category}</span>
                      </div>
                      <h3 className="mt-1.5 text-base font-semibold leading-snug text-slate-900 transition-colors group-hover:text-cyan-800 dark:text-slate-100 dark:group-hover:text-cyan-300">{resource.title}</h3>
                      {resource.description && <p className="mt-1 line-clamp-2 text-sm leading-6 text-slate-600 dark:text-slate-400">{resource.description}</p>}
                      <p className="mt-2 text-xs text-slate-500 dark:text-slate-500">{resource.school} <span className="mx-1.5 text-slate-300 dark:text-slate-700">/</span> {resource.department} <span className="mx-1.5 text-slate-300 dark:text-slate-700">/</span> {resource.level}</p>
                      {practiceLink(resource)}
                    </div>
                    <a href={readerHref(resource.resource_url, examId)} target={resource.resource_url.includes("/study-resources/guides/") ? undefined : "_blank"} rel="noopener noreferrer" aria-label={`Open ${resource.title}`} onClick={() => { void trackResourceView(resource.id).catch(error => console.error("[study-resources] failed to record resource activity", error)) }} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 transition hover:border-cyan-500 hover:bg-cyan-50 hover:text-cyan-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-500 dark:border-slate-700 dark:text-slate-300 dark:hover:border-cyan-500 dark:hover:bg-cyan-400/10 dark:hover:text-cyan-200">
                      {resource.file_type === "study_guide" ? "Read guide" : resource.file_type === "pdf" ? "Read PDF" : resource.file_type === "video" ? "Watch video" : "Open material"}
                      <ArrowUpRight size={14} />
                    </a>
                  </article>
                  {(index + 1) % 3 === 0 && <StudyResourceAd afterId={`study-resource-${resource.id}`} adIndex={Math.floor(index / 3)} dismissKey={`study-library-ad-${Math.floor(index / 3)}`} className="my-4" />}
                  </Fragment>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  )
}
