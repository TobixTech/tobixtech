"use client"

import guides from "./guides/[slug]/guides.json"
import { useEffect, useMemo, useRef, useState } from "react"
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
import { AdSlot } from "@/components/ads/ad-slot"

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
  const [search, setSearch] = useState("")
  const [school, setSchool] = useState("All schools")
  const [category, setCategory] = useState("All resources")
  const [department, setDepartment] = useState("All departments")
  const [level, setLevel] = useState("All levels")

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
      return matchesSchool && matchesCategory && matchesDepartment && matchesLevel && searchable.includes(query)
    })
  }, [resources, search, school, category, department, level])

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
        <details className="mb-5 rounded-2xl border border-teal-500/30 bg-background p-4">
          <summary className="min-h-11 cursor-pointer py-2 font-semibold">Read or listen to a course guide</summary>
          <ul className="mt-2 divide-y divide-border">
            {guides.map(guide => <li key={guide.code}><Link className="flex min-h-12 flex-wrap items-center gap-x-3 py-2" href={`/study-resources/guides/${guide.code.toLowerCase().replace(" ", "-")}`}>
              <strong>{guide.code}</strong><span>{guide.title}</span>
            </Link></li>)}
          </ul>
        </details>
        <section aria-labelledby="study-hub-heading" className="mb-8 rounded-2xl border border-cyan-500/20 bg-white p-4 shadow-sm dark:bg-[#0e1b2a] sm:p-6">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div><p className="text-xs font-bold uppercase tracking-widest text-cyan-700 dark:text-cyan-300">Your learning hub</p>
              <h2 id="study-hub-heading" className="mt-1 text-xl font-bold sm:text-2xl">Learn, practise, improve</h2></div>
            <span className="text-xs text-slate-500 dark:text-slate-400">One connected study experience</span>
          </div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <a href="#resource-results-title" className="flex min-h-32 flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 transition hover:border-cyan-400 dark:border-slate-700 dark:bg-[#071522]">
              <BookOpen size={23} className="text-cyan-600 dark:text-cyan-300"/><span><strong className="block text-sm">Study Notes</strong><span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">Materials and guides</span></span>
            </a>
            <Link href="/study-resources/revision" className="flex min-h-32 flex-col justify-between rounded-xl border border-cyan-400/40 bg-cyan-500/10 p-4 transition hover:border-cyan-400">
              <Brain size={23} className="text-cyan-600 dark:text-cyan-300"/><span><strong className="block text-sm">Smart Revision</strong><span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">Revisit weak questions</span></span>
            </Link>
            <Link href="/exam-practice" className="flex min-h-32 flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 transition hover:border-cyan-400 dark:border-slate-700 dark:bg-[#071522]">
              <ClipboardCheck size={23} className="text-cyan-600 dark:text-cyan-300"/><span><strong className="block text-sm">Practice CBT</strong><span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">Timed mock exams</span></span>
            </Link>
            <Link href="/exam-practice/attempts" className="flex min-h-32 flex-col justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 transition hover:border-cyan-400 dark:border-slate-700 dark:bg-[#071522]">
              <ChartNoAxesColumn size={23} className="text-cyan-600 dark:text-cyan-300"/><span><strong className="block text-sm">My Progress</strong><span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">Scores and attempts</span></span>
            </Link>
          </div>
        </section>
        {practiceCourses.length > 0 && (
          <nav aria-label="FUOYE CBT practice by course" className="mb-8">
            <h2 className="mb-3 text-base font-bold">FUOYE CBT practice by course</h2>
            <ul className="flex flex-wrap gap-2">
              {practiceCourses.map(({ code, slug }) => (
                <li key={slug}>
                  <Link className="inline-flex min-h-11 items-center rounded-lg border border-cyan-500/30 px-3 text-sm font-semibold text-cyan-800 hover:underline dark:text-cyan-200" href={`/exam-practice/course/${slug}`}>{code} CBT practice</Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <header className="relative overflow-hidden border-b border-slate-200 pb-10 dark:border-slate-800 sm:pb-14">
          <div aria-hidden="true" className="pointer-events-none absolute -right-4 -top-12 hidden select-none font-serif text-[19rem] leading-none text-cyan-500/[0.045] dark:text-cyan-300/[0.055] lg:block">R</div>
          <div className="relative grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
            <div className="max-w-3xl">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-cyan-700 dark:text-cyan-300">
                <LibraryBig size={15} />
                STUDENT LEARNING ARCHIVE
              </div>
              <h1 className="mt-5 max-w-2xl text-4xl font-semibold leading-[1.08] tracking-tight sm:text-6xl">
                A good study day starts <span className="font-serif italic text-cyan-700 dark:text-cyan-300">right here.</span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-slate-600 dark:text-slate-400">
                Find free <strong className="text-slate-900 dark:text-white">FUOYE 100 level CBT past questions and answers</strong> alongside course notes and revision guides.
                Browse materials by course and level as you prepare for first- and second-semester exams at Federal University Oye-Ekiti.
              </p>
            </div>
            <div className="flex items-center gap-3 lg:mb-1 lg:justify-self-end">
              <span className="flex h-11 w-11 items-center justify-center rounded-full border border-cyan-500/25 text-cyan-700 dark:text-cyan-300"><GraduationCap size={21} /></span>
              <div>
                <p className="text-2xl font-semibold tabular-nums">{resources.length.toLocaleString()}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{resources.length === 1 ? "published resource" : "published resources"}</p>
              </div>
            </div>
          </div>
          <div className="relative mt-9 flex flex-wrap items-center gap-x-7 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-cyan-500" />Resources for students across schools</span>
            <span>Notes · Past questions · Study guides</span>
          </div>
        </header>

        <div className="grid gap-8 pt-8 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-12 lg:pt-10">
          <aside className="lg:sticky lg:top-28 lg:self-start">
            <div className="flex items-center justify-between lg:block">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">Find something</p>
                <h2 className="mt-1 text-lg font-semibold">Refine the archive</h2>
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
          </aside>

          <section aria-labelledby="resource-results-title" className="min-w-0">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">THE COLLECTION</p>
                <h2 id="resource-results-title" className="mt-1 text-xl font-semibold tracking-tight">Study materials</h2>
              </div>
              <p aria-live="polite" className="text-xs tabular-nums text-slate-500 dark:text-slate-400">
                {filteredResources.length} {filteredResources.length === 1 ? "item" : "items"}
              </p>
            </div>

            {!loadError && filteredResources.length > 0 && (
              <div className="my-5"><AdSlot slot="study_resources_inline" dismissKey="study-resource-sponsor-v3" /></div>
            )}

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
                {filteredResources.map(resource => (
                  <article key={resource.id} className="group grid gap-4 py-5 transition-colors sm:grid-cols-[44px_minmax(0,1fr)_auto] sm:items-center sm:gap-5">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-50 text-cyan-800 dark:bg-cyan-400/10 dark:text-cyan-300"><ResourceIcon fileType={resource.file_type} /></span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        {resource.course_code && <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-cyan-800 dark:text-cyan-300">{resource.course_code}</span>}
                        <span className="text-[11px] text-slate-400">{resource.category}</span>
                      </div>
                      <h3 className="mt-1.5 text-base font-semibold leading-snug text-slate-900 transition-colors group-hover:text-cyan-800 dark:text-slate-100 dark:group-hover:text-cyan-300">{resource.title}</h3>
                      {resource.description && <p className="mt-1 line-clamp-2 text-sm leading-6 text-slate-600 dark:text-slate-400">{resource.description}</p>}
                      <p className="mt-2 text-xs text-slate-500 dark:text-slate-500">{resource.school} <span className="mx-1.5 text-slate-300 dark:text-slate-700">/</span> {resource.department} <span className="mx-1.5 text-slate-300 dark:text-slate-700">/</span> {resource.level}</p>
                    </div>
                    <a href={resource.resource_url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${resource.title}`} onClick={() => { void trackResourceView(resource.id).catch(error => console.error("[study-resources] failed to record resource activity", error)) }} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 transition hover:border-cyan-500 hover:bg-cyan-50 hover:text-cyan-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-500 dark:border-slate-700 dark:text-slate-300 dark:hover:border-cyan-500 dark:hover:bg-cyan-400/10 dark:hover:text-cyan-200">
                      Open resource
                      <ArrowUpRight size={14} />
                    </a>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  )
}
