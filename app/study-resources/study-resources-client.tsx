"use client"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import {
  ArrowUpRight,
  BookOpen,
  BookOpenCheck,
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

function ResourceIcon({ fileType }: { fileType: string }) {
  if (fileType === "video") return <PlayCircle size={19} />
  if (fileType === "past_question") return <FileQuestion size={19} />
  if (fileType === "study_guide") return <BookOpenCheck size={19} />
  return <FileText size={19} />
}

export default function StudyResourcesClient({
  resources,
  loadError,
}: {
  resources: StudentResource[]
  loadError?: string
}) {
  const router = useRouter()
  const [search, setSearch] = useState("")
  const [category, setCategory] = useState("All resources")
  const [department, setDepartment] = useState("All departments")
  const [level, setLevel] = useState("All levels")

  const categories = useMemo(() => [...new Set(resources.map(resource => resource.category))].sort(), [resources])
  const departments = useMemo(() => [...new Set(resources.map(resource => resource.department).filter(value => value !== "General"))].sort(), [resources])
  const levels = useMemo(() => [...new Set(resources.map(resource => resource.level).filter(value => value !== "All levels"))].sort(), [resources])
  const filteredResources = useMemo(() => {
    const query = search.trim().toLowerCase()
    return resources.filter(resource => {
      const matchesCategory = category === "All resources" || resource.category === category
      const matchesDepartment = department === "All departments" || resource.department === department || resource.department === "General"
      const matchesLevel = level === "All levels" || resource.level === level || resource.level === "All levels"
      const searchable = `${resource.title} ${resource.description ?? ""} ${resource.course_code ?? ""} ${resource.category} ${resource.department} ${resource.level}`.toLowerCase()
      return matchesCategory && matchesDepartment && matchesLevel && searchable.includes(query)
    })
  }, [resources, search, category, department, level])

  const hasFilters = Boolean(search.trim() || category !== "All resources" || department !== "All departments" || level !== "All levels")
  const resetFilters = () => {
    setSearch("")
    setCategory("All resources")
    setDepartment("All departments")
    setLevel("All levels")
  }

  return (
    <main className="min-h-screen bg-[#f5f7f4] px-4 pb-24 pt-28 text-slate-900 dark:bg-[#080e16] dark:text-slate-100 sm:px-6 sm:pt-32">
      <div className="mx-auto max-w-7xl">
        <header className="relative overflow-hidden border-b border-slate-200 pb-10 dark:border-slate-800 sm:pb-14">
          <div aria-hidden="true" className="pointer-events-none absolute -right-4 -top-12 hidden select-none font-serif text-[19rem] leading-none text-cyan-500/[0.045] dark:text-cyan-300/[0.055] lg:block">R</div>
          <div className="relative grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
            <div className="max-w-3xl">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-cyan-700 dark:text-cyan-300">
                <LibraryBig size={15} />
                FUOYE · LEARNING ARCHIVE
              </div>
              <h1 className="mt-5 max-w-2xl text-4xl font-semibold leading-[1.08] tracking-tight sm:text-6xl">
                A good study day starts <span className="font-serif italic text-cyan-700 dark:text-cyan-300">right here.</span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-slate-600 dark:text-slate-400">
                Find the notes, past questions, and guides you need—sorted by course, department, and level.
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
            <span className="inline-flex items-center gap-2"><span className="h-1.5 w-1.5 rounded-full bg-cyan-500" />Made for FUOYE students</span>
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

            <label className="mt-4 block">
              <span className="mb-2 block text-xs font-medium text-slate-600 dark:text-slate-400">Department</span>
              <select value={department} onChange={event => setDepartment(event.target.value)} className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
                <option>All departments</option>
                {departments.map(value => <option key={value}>{value}</option>)}
              </select>
            </label>

            <label className="mt-4 block">
              <span className="mb-2 block text-xs font-medium text-slate-600 dark:text-slate-400">Level</span>
              <select value={level} onChange={event => setLevel(event.target.value)} className="h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none transition focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
                <option>All levels</option>
                {levels.map(value => <option key={value}>{value}</option>)}
              </select>
            </label>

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
                  {hasFilters ? "Adjust your search or reset the filters to see more." : "Published notes, guides, and past questions will appear here once added to the database."}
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
                      <p className="mt-2 text-xs text-slate-500 dark:text-slate-500">{resource.department} <span className="mx-1.5 text-slate-300 dark:text-slate-700">/</span> {resource.level}</p>
                    </div>
                    <a href={resource.resource_url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${resource.title}`} className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 transition hover:border-cyan-500 hover:bg-cyan-50 hover:text-cyan-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-500 dark:border-slate-700 dark:text-slate-300 dark:hover:border-cyan-500 dark:hover:bg-cyan-400/10 dark:hover:text-cyan-200">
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
